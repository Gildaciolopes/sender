import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ServersService } from "./servers.service";

@UseGuards(JwtAuthGuard)
@Controller("servers")
export class ServersController {
  constructor(private serversService: ServersService) {}

  @Get()
  getMyServers(@Request() req) {
    return this.serversService.getUserServers(req.user.id);
  }

  @Post()
  createServer(
    @Request() req,
    @Body("name") name: string,
    @Body("description") description?: string,
  ) {
    return this.serversService.createServer(req.user.id, name, description);
  }

  @Post("join/:inviteCode")
  joinServer(@Request() req, @Param("inviteCode") inviteCode: string) {
    return this.serversService.joinByInvite(req.user.id, inviteCode);
  }

  @Get(":serverId")
  getServer(@Request() req, @Param("serverId") serverId: string) {
    return this.serversService.getServer(req.user.id, serverId);
  }

  @Get(":serverId/channels")
  getChannels(@Request() req, @Param("serverId") serverId: string) {
    return this.serversService.getServerChannels(req.user.id, serverId);
  }
}
