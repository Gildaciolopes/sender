import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import { DrizzleModule } from "./drizzle/drizzle.module";
import { AuthModule } from "./auth/auth.module";
import { UsersController } from "./users/users-controller";
import { ServersController } from "./channels/servers-controller";
import { ServersService } from "./channels/servers.service";
import { MessagesController } from "./messages/messages-controller";
import { MessagesService } from "./messages/messages.service";
import { RoomsController } from "./rooms/rooms-controller";
import { RoomsService } from "./rooms/rooms.service";
import { ChatGateway } from "./gateway/chat-gateway";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({}),
    DrizzleModule,
    AuthModule,
  ],
  controllers: [
    UsersController,
    ServersController,
    MessagesController,
    RoomsController,
  ],
  providers: [ServersService, MessagesService, RoomsService, ChatGateway],
})
export class AppModule {}
