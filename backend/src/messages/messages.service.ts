import {
  Injectable,
  Inject,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { eq, and, lt, desc } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";

@Injectable()
export class MessagesService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async getChannelMessages(
    userId: string,
    channelId: string,
    cursor?: string,
    limit = 50,
  ) {
    const channel = await this.db.query.channels.findFirst({
      where: eq(schema.channels.id, channelId),
    });
    if (!channel) throw new NotFoundException("Canal não encontrado");

    await this.assertChannelAccess(userId, channel.serverId);

    const where = cursor
      ? and(
          eq(schema.messages.channelId, channelId),
          lt(schema.messages.createdAt, new Date(cursor)),
        )
      : eq(schema.messages.channelId, channelId);

    const msgs = await this.db.query.messages.findMany({
      where,
      with: { author: { columns: { passwordHash: false } } },
      orderBy: (m, { desc }) => [desc(m.createdAt)],
      limit,
    });

    return msgs.reverse();
  }

  async createMessage(userId: string, channelId: string, content: string) {
    const channel = await this.db.query.channels.findFirst({
      where: eq(schema.channels.id, channelId),
    });
    if (!channel) throw new NotFoundException("Canal não encontrado");

    await this.assertChannelAccess(userId, channel.serverId);

    const [msg] = await this.db
      .insert(schema.messages)
      .values({ channelId, authorId: userId, content })
      .returning();

    const full = await this.db.query.messages.findFirst({
      where: eq(schema.messages.id, msg.id),
      with: { author: { columns: { passwordHash: false } } },
    });

    return full;
  }

  async deleteMessage(userId: string, messageId: string) {
    const msg = await this.db.query.messages.findFirst({
      where: eq(schema.messages.id, messageId),
    });
    if (!msg) throw new NotFoundException();
    if (msg.authorId !== userId) throw new ForbiddenException();

    await this.db
      .delete(schema.messages)
      .where(eq(schema.messages.id, messageId));

    return { deleted: messageId };
  }

  async editMessage(userId: string, messageId: string, content: string) {
    const msg = await this.db.query.messages.findFirst({
      where: eq(schema.messages.id, messageId),
    });
    if (!msg) throw new NotFoundException();
    if (msg.authorId !== userId) throw new ForbiddenException();

    const [updated] = await this.db
      .update(schema.messages)
      .set({ content, edited: true, updatedAt: new Date() })
      .where(eq(schema.messages.id, messageId))
      .returning();

    return updated;
  }

  // ─── DMs ────────────────────────────────────────────────
  async getOrCreateDm(userId: string, targetUserId: string) {
    const convos = await this.db.query.directConversationMembers.findMany({
      where: eq(schema.directConversationMembers.userId, userId),
    });

    for (const c of convos) {
      const other = await this.db.query.directConversationMembers.findFirst({
        where: and(
          eq(schema.directConversationMembers.conversationId, c.conversationId),
          eq(schema.directConversationMembers.userId, targetUserId),
        ),
      });
      if (other) {
        return { conversationId: c.conversationId };
      }
    }

    const [conv] = await this.db
      .insert(schema.directConversations)
      .values({})
      .returning();

    await this.db.insert(schema.directConversationMembers).values([
      { conversationId: conv.id, userId },
      { conversationId: conv.id, userId: targetUserId },
    ]);

    return { conversationId: conv.id };
  }

  async getDmMessages(
    userId: string,
    conversationId: string,
    cursor?: string,
    limit = 50,
  ) {
    const member = await this.db.query.directConversationMembers.findFirst({
      where: and(
        eq(schema.directConversationMembers.conversationId, conversationId),
        eq(schema.directConversationMembers.userId, userId),
      ),
    });
    if (!member) throw new ForbiddenException();

    const where = cursor
      ? and(
          eq(schema.directMessages.conversationId, conversationId),
          lt(schema.directMessages.createdAt, new Date(cursor)),
        )
      : eq(schema.directMessages.conversationId, conversationId);

    const msgs = await this.db.query.directMessages.findMany({
      where,
      with: { author: { columns: { passwordHash: false } } },
      orderBy: (m, { desc }) => [desc(m.createdAt)],
      limit,
    });

    return msgs.reverse();
  }

  async createDmMessage(
    userId: string,
    conversationId: string,
    content: string,
  ) {
    const member = await this.db.query.directConversationMembers.findFirst({
      where: and(
        eq(schema.directConversationMembers.conversationId, conversationId),
        eq(schema.directConversationMembers.userId, userId),
      ),
    });
    if (!member) throw new ForbiddenException();

    const [msg] = await this.db
      .insert(schema.directMessages)
      .values({ conversationId, authorId: userId, content })
      .returning();

    return this.db.query.directMessages.findFirst({
      where: eq(schema.directMessages.id, msg.id),
      with: { author: { columns: { passwordHash: false } } },
    });
  }

  private async assertChannelAccess(userId: string, serverId: string) {
    const member = await this.db.query.serverMembers.findFirst({
      where: and(
        eq(schema.serverMembers.serverId, serverId),
        eq(schema.serverMembers.userId, userId),
      ),
    });
    if (!member) throw new ForbiddenException("Sem acesso ao canal");
  }
}
