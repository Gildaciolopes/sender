import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { MessagesService } from "./messages.service";

@UseGuards(JwtAuthGuard)
@Controller()
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  // ─── Canal de servidor ──────────────────────────────────
  @Get("channels/:channelId/messages")
  getMessages(
    @Request() req,
    @Param("channelId") channelId: string,
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string,
  ) {
    return this.messagesService.getChannelMessages(
      req.user.id,
      channelId,
      cursor,
      limit ? parseInt(limit) : 50,
    );
  }

  @Post("channels/:channelId/messages")
  sendMessage(
    @Request() req,
    @Param("channelId") channelId: string,
    @Body("content") content: string,
  ) {
    return this.messagesService.createMessage(req.user.id, channelId, content);
  }

  @Delete("messages/:messageId")
  deleteMessage(@Request() req, @Param("messageId") messageId: string) {
    return this.messagesService.deleteMessage(req.user.id, messageId);
  }

  @Patch("messages/:messageId")
  editMessage(
    @Request() req,
    @Param("messageId") messageId: string,
    @Body("content") content: string,
  ) {
    return this.messagesService.editMessage(req.user.id, messageId, content);
  }

  // ─── DMs ────────────────────────────────────────────────
  @Post("dm/:targetUserId")
  getOrCreateDm(@Request() req, @Param("targetUserId") targetId: string) {
    return this.messagesService.getOrCreateDm(req.user.id, targetId);
  }

  @Get("conversations/:conversationId/messages")
  getDmMessages(
    @Request() req,
    @Param("conversationId") convId: string,
    @Query("cursor") cursor?: string,
  ) {
    return this.messagesService.getDmMessages(req.user.id, convId, cursor);
  }

  @Post("conversations/:conversationId/messages")
  sendDmMessage(
    @Request() req,
    @Param("conversationId") convId: string,
    @Body("content") content: string,
  ) {
    return this.messagesService.createDmMessage(req.user.id, convId, content);
  }
}
