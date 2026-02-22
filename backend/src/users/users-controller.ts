import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Inject } from "@nestjs/common";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";
import { eq, ilike } from "drizzle-orm";

@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  @Get("me")
  getMe(@Request() req) {
    return this.db.query.users.findFirst({
      where: eq(schema.users.id, req.user.id),
      columns: { passwordHash: false },
    });
  }

  @Patch("me")
  async updateMe(
    @Request() req,
    @Body() body: { displayName?: string; avatarUrl?: string },
  ) {
    const [updated] = await this.db
      .update(schema.users)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(schema.users.id, req.user.id))
      .returning({
        id: schema.users.id,
        username: schema.users.username,
        displayName: schema.users.displayName,
      });
    return updated;
  }

  @Get("search/:query")
  searchUsers(@Param("query") query: string) {
    return this.db.query.users.findMany({
      where: ilike(schema.users.username, `%${query}%`),
      columns: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        status: true,
      },
      limit: 20,
    });
  }

  @Get(":userId")
  getUser(@Param("userId") userId: string) {
    return this.db.query.users.findFirst({
      where: eq(schema.users.id, userId),
      columns: { passwordHash: false },
    });
  }
}
