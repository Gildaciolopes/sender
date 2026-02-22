import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from "@nestjs/common";
import { eq, and } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";
import { randomBytes } from "crypto";

@Injectable()
export class ServersService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async createServer(userId: string, name: string, description?: string) {
    const inviteCode = randomBytes(6).toString("base64url");

    const [server] = await this.db
      .insert(schema.servers)
      .values({ name, description, ownerId: userId, inviteCode })
      .returning();

    // Cria canal de texto padrão
    await this.db.insert(schema.channels).values({
      serverId: server.id,
      name: "geral",
      type: "text",
      position: 0,
    });

    // Cria canal de voz padrão
    await this.db.insert(schema.channels).values({
      serverId: server.id,
      name: "Voz Geral",
      type: "voice",
      position: 1,
    });

    // Dono como membro
    await this.db.insert(schema.serverMembers).values({
      serverId: server.id,
      userId,
      role: "owner",
    });

    return server;
  }

  async joinByInvite(userId: string, inviteCode: string) {
    const server = await this.db.query.servers.findFirst({
      where: eq(schema.servers.inviteCode, inviteCode),
    });
    if (!server) throw new NotFoundException("Convite inválido");

    const existing = await this.db.query.serverMembers.findFirst({
      where: and(
        eq(schema.serverMembers.serverId, server.id),
        eq(schema.serverMembers.userId, userId),
      ),
    });
    if (existing)
      throw new ConflictException("Você já é membro deste servidor");

    await this.db.insert(schema.serverMembers).values({
      serverId: server.id,
      userId,
      role: "member",
    });

    return server;
  }

  async getUserServers(userId: string) {
    const memberships = await this.db.query.serverMembers.findMany({
      where: eq(schema.serverMembers.userId, userId),
      with: { server: true },
    });
    return memberships.map((m) => m.server);
  }

  async getServer(userId: string, serverId: string) {
    const member = await this.db.query.serverMembers.findFirst({
      where: and(
        eq(schema.serverMembers.serverId, serverId),
        eq(schema.serverMembers.userId, userId),
      ),
    });
    if (!member) throw new ForbiddenException("Acesso negado");

    const server = await this.db.query.servers.findFirst({
      where: eq(schema.servers.id, serverId),
      with: {
        channels: { orderBy: (c, { asc }) => [asc(c.position)] },
        members: { with: { user: true } },
      },
    });

    return server;
  }

  async getServerChannels(userId: string, serverId: string) {
    const member = await this.db.query.serverMembers.findFirst({
      where: and(
        eq(schema.serverMembers.serverId, serverId),
        eq(schema.serverMembers.userId, userId),
      ),
    });
    if (!member) throw new ForbiddenException("Acesso negado");

    return this.db.query.channels.findMany({
      where: eq(schema.channels.serverId, serverId),
      orderBy: (c, { asc }) => [asc(c.position)],
    });
  }
}
