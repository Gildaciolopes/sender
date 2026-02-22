import {
  Controller,
  Post,
  Get,
  Param,
  UseGuards,
  Request,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RoomsService } from "./rooms.service";

@UseGuards(JwtAuthGuard)
@Controller()
export class RoomsController {
  constructor(private roomsService: RoomsService) {}

  @Post("channels/:channelId/token")
  getVoiceToken(@Request() req, @Param("channelId") channelId: string) {
    return this.roomsService.getToken(req.user.id, channelId);
  }

  @Post("conversations/:conversationId/call-token")
  getDmCallToken(
    @Request() req,
    @Param("conversationId") conversationId: string,
  ) {
    return this.roomsService.getDmToken(req.user.id, conversationId);
  }

  @Get("channels/:channelId/participants")
  getParticipants(@Param("channelId") channelId: string) {
    return this.roomsService.listParticipants(channelId);
  }
}
