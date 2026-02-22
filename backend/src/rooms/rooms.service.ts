import { Injectable, Inject, ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { eq, and } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";

@Injectable()
export class RoomsService {
  private roomService: RoomServiceClient;

  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private config: ConfigService,
  ) {
    this.roomService = new RoomServiceClient(
      this.config
        .get("LIVEKIT_URL")
        .replace("ws://", "http://")
        .replace("wss://", "https://"),
      this.config.get("LIVEKIT_API_KEY"),
      this.config.get("LIVEKIT_API_SECRET"),
    );
  }

  /**
   * Gera um token LiveKit para o usuário entrar num canal de voz/vídeo.
   * O roomName = channelId para mapeamento direto.
   */
  async getToken(userId: string, channelId: string) {
    // Verifica se o canal existe e se o usuário tem acesso
    const channel = await this.db.query.channels.findFirst({
      where: eq(schema.channels.id, channelId),
    });

    if (!channel || channel.type === "text") {
      throw new ForbiddenException("Canal de voz inválido");
    }

    const member = await this.db.query.serverMembers.findFirst({
      where: and(
        eq(schema.serverMembers.serverId, channel.serverId),
        eq(schema.serverMembers.userId, userId),
      ),
    });

    if (!member) throw new ForbiddenException("Sem acesso ao servidor");

    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });

    const at = new AccessToken(
      this.config.get("LIVEKIT_API_KEY"),
      this.config.get("LIVEKIT_API_SECRET"),
      {
        identity: userId,
        name: user?.displayName ?? user?.username ?? userId,
        ttl: "4h",
      },
    );

    at.addGrant({
      roomJoin: true,
      room: channelId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return {
      token: await at.toJwt(),
      serverUrl:
        this.config.get("LIVEKIT_PUBLIC_URL") ?? this.config.get("LIVEKIT_URL"),
      roomName: channelId,
    };
  }

  /**
   * Token para DM call — sala = conversation:{conversationId}
   */
  async getDmToken(userId: string, conversationId: string) {
    const member = await this.db.query.directConversationMembers.findFirst({
      where: and(
        eq(schema.directConversationMembers.conversationId, conversationId),
        eq(schema.directConversationMembers.userId, userId),
      ),
    });

    if (!member) throw new ForbiddenException("Sem acesso a esta conversa");

    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });

    const at = new AccessToken(
      this.config.get("LIVEKIT_API_KEY"),
      this.config.get("LIVEKIT_API_SECRET"),
      {
        identity: userId,
        name: user?.displayName ?? user?.username ?? userId,
        ttl: "4h",
      },
    );

    const roomName = `dm:${conversationId}`;

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return {
      token: await at.toJwt(),
      serverUrl:
        this.config.get("LIVEKIT_PUBLIC_URL") ?? this.config.get("LIVEKIT_URL"),
      roomName,
    };
  }

  async listParticipants(roomName: string) {
    try {
      return await this.roomService.listParticipants(roomName);
    } catch {
      return [];
    }
  }
}
