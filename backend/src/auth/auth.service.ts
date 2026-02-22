import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  Inject,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";
import { RegisterDto, LoginDto } from "./auth-dto";
import { JwtPayload } from "./jwt-strategy";

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });
    if (existing) throw new ConflictException("Email já cadastrado");

    const existingUsername = await this.db.query.users.findFirst({
      where: eq(schema.users.username, dto.username),
    });
    if (existingUsername) throw new ConflictException("Username já em uso");

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const [user] = await this.db
      .insert(schema.users)
      .values({
        username: dto.username,
        email: dto.email,
        passwordHash,
        displayName: dto.username,
      })
      .returning();

    return this.generateTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });

    if (!user) throw new UnauthorizedException("Credenciais inválidas");

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Credenciais inválidas");

    return this.generateTokens(user);
  }

  async refreshTokens(refreshToken: string) {
    const stored = await this.db.query.refreshTokens.findFirst({
      where: eq(schema.refreshTokens.token, refreshToken),
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException("Refresh token inválido ou expirado");
    }

    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.id, stored.userId),
    });

    if (!user) throw new UnauthorizedException();

    // Rotaciona o refresh token
    await this.db
      .delete(schema.refreshTokens)
      .where(eq(schema.refreshTokens.token, refreshToken));

    return this.generateTokens(user);
  }

  async logout(refreshToken: string) {
    await this.db
      .delete(schema.refreshTokens)
      .where(eq(schema.refreshTokens.token, refreshToken));
    return { message: "Logout realizado" };
  }

  private async generateTokens(user: typeof schema.users.$inferSelect) {
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      email: user.email,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get("JWT_SECRET"),
      expiresIn: this.config.get("JWT_EXPIRES_IN") ?? "15m",
    });

    const rawRefresh = this.jwtService.sign(
      { sub: user.id },
      {
        secret: this.config.get("JWT_REFRESH_SECRET"),
        expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN") ?? "7d",
      },
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.db.insert(schema.refreshTokens).values({
      userId: user.id,
      token: rawRefresh,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        status: user.status,
      },
    };
  }
}
