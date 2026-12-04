import { AuthModule } from "@crash/auth";
import { TelemetryModule } from "@crash/telemetry";
import { Module } from "@nestjs/common";
import { ApplicationModule } from "./application/application.module";
import { LifecycleModule } from "./infrastructure/lifecycle/lifecycle.module";
import { MessagingInfrastructureModule } from "./infrastructure/messaging/messaging.module";
import { PersistenceModule } from "./infrastructure/persistence/persistence.module";
import { RoomTelemetryModule } from "./infrastructure/telemetry/room-telemetry.module";
import { WebSocketInfrastructureModule } from "./infrastructure/websocket/websocket.module";
import { IdentityModule } from "./modules/identity/identity.module";
import { GamesController } from "./presentation/controllers/games.controller";

@Module({
  imports: [
    TelemetryModule.forRoot({ webTelemetry: true }),
    AuthModule.forRoot(),
    PersistenceModule,
    ApplicationModule,
    MessagingInfrastructureModule,
    WebSocketInfrastructureModule,
    LifecycleModule,
    RoomTelemetryModule,
    IdentityModule,
  ],
  controllers: [GamesController],
})
export class AppModule {}
