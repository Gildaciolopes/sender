import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  WsException,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { MessagesService } from "../messages/messages.service";
import { Inject } from "@nestjs/common";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DRIZZLE } from "../drizzle/drizzle.module";
import * as schema from "../drizzle/schema";
import { eq } from "drizzle-orm";

interface AuthSocket extends Socket {
  userId: string;
  username: string;
}

@WebSocketGateway({
  cors: {
    origin: "*",
    credentials: true,
  },
  namespace: "/",
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  // userId → Set<socketId>
  private onlineUsers = new Map<string, Set<string>>();

  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
    private messagesService: MessagesService,
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
  ) {}

  // ─── Conexão ─────────────────────────────────────────────
  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace("Bearer ", "");

      const payload = this.jwtService.verify(token, {
        secret: this.config.get("JWT_SECRET"),
      });

      client.userId = payload.sub;
      client.username = payload.username;

      // Presença
      if (!this.onlineUsers.has(client.userId)) {
        this.onlineUsers.set(client.userId, new Set());
      }
      this.onlineUsers.get(client.userId)!.add(client.id);

      // Atualiza status no banco
      await this.db
        .update(schema.users)
        .set({ status: "online" })
        .where(eq(schema.users.id, client.userId));

      // Junta nas salas dos servidores que o user participa
      const memberships = await this.db.query.serverMembers.findMany({
        where: eq(schema.serverMembers.userId, client.userId),
      });
      for (const m of memberships) {
        client.join(`server:${m.serverId}`);
      }

      // Emite presença
      this.server.emit("user:online", { userId: client.userId });
    } catch {
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthSocket) {
    if (!client.userId) return;

    const sockets = this.onlineUsers.get(client.userId);
    if (sockets) {
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.onlineUsers.delete(client.userId);
        await this.db
          .update(schema.users)
          .set({ status: "offline" })
          .where(eq(schema.users.id, client.userId));
        this.server.emit("user:offline", { userId: client.userId });
      }
    }
  }

  // ─── Join canal ───────────────────────────────────────────
  @SubscribeMessage("channel:join")
  handleJoinChannel(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.join(`channel:${data.channelId}`);
    return { event: "channel:joined", data: { channelId: data.channelId } };
  }

  @SubscribeMessage("channel:leave")
  handleLeaveChannel(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.leave(`channel:${data.channelId}`);
  }

  // ─── Mensagem de texto ────────────────────────────────────
  @SubscribeMessage("message:send")
  async handleMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string; content: string },
  ) {
    if (!data.content?.trim()) return;

    try {
      const msg = await this.messagesService.createMessage(
        client.userId,
        data.channelId,
        data.content.trim(),
      );
      // Broadcast para todos no canal
      this.server.to(`channel:${data.channelId}`).emit("message:new", msg);
    } catch (e: any) {
      throw new WsException(e.message);
    }
  }

  // ─── Editar mensagem ──────────────────────────────────────
  @SubscribeMessage("message:edit")
  async handleEditMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody()
    data: { messageId: string; content: string; channelId: string },
  ) {
    try {
      const updated = await this.messagesService.editMessage(
        client.userId,
        data.messageId,
        data.content,
      );
      this.server
        .to(`channel:${data.channelId}`)
        .emit("message:edited", updated);
    } catch (e: any) {
      throw new WsException(e.message);
    }
  }

  // ─── Deletar mensagem ─────────────────────────────────────
  @SubscribeMessage("message:delete")
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { messageId: string; channelId: string },
  ) {
    try {
      await this.messagesService.deleteMessage(client.userId, data.messageId);
      this.server
        .to(`channel:${data.channelId}`)
        .emit("message:deleted", { messageId: data.messageId });
    } catch (e: any) {
      throw new WsException(e.message);
    }
  }

  // ─── Typing indicator ─────────────────────────────────────
  @SubscribeMessage("typing:start")
  handleTypingStart(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.to(`channel:${data.channelId}`).emit("typing:start", {
      userId: client.userId,
      username: client.username,
      channelId: data.channelId,
    });
  }

  @SubscribeMessage("typing:stop")
  handleTypingStop(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.to(`channel:${data.channelId}`).emit("typing:stop", {
      userId: client.userId,
      channelId: data.channelId,
    });
  }

  // ─── DMs ─────────────────────────────────────────────────
  @SubscribeMessage("dm:join")
  handleJoinDm(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.join(`dm:${data.conversationId}`);
  }

  @SubscribeMessage("dm:send")
  async handleDmMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { conversationId: string; content: string },
  ) {
    if (!data.content?.trim()) return;
    try {
      const msg = await this.messagesService.createDmMessage(
        client.userId,
        data.conversationId,
        data.content.trim(),
      );
      this.server.to(`dm:${data.conversationId}`).emit("dm:new", msg);
    } catch (e: any) {
      throw new WsException(e.message);
    }
  }

  // ─── Voz: sinalização de quem está em qual canal ──────────
  @SubscribeMessage("voice:joined")
  handleVoiceJoined(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.join(`voice:${data.channelId}`);
    this.server.to(`server:${data.channelId}`).emit("voice:user_joined", {
      userId: client.userId,
      username: client.username,
      channelId: data.channelId,
    });
  }

  @SubscribeMessage("voice:left")
  handleVoiceLeft(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.leave(`voice:${data.channelId}`);
    this.server.to(`server:${data.channelId}`).emit("voice:user_left", {
      userId: client.userId,
      channelId: data.channelId,
    });
  }

  // Helper público para emitir para um servidor inteiro
  emitToServer(serverId: string, event: string, data: any) {
    this.server.to(`server:${serverId}`).emit(event, data);
  }
}
