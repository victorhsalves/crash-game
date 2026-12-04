import { AuthModule } from "@crash/auth";
import { TelemetryModule } from "@crash/telemetry";
import { Module } from "@nestjs/common";
import { ApplicationModule } from "./application/application.module";
import { MessagingInfrastructureModule } from "./infrastructure/messaging/messaging.module";
import { PersistenceModule } from "./infrastructure/persistence/persistence.module";
import { WalletsController } from "./presentation/controllers/wallets.controller";

@Module({
  imports: [
    TelemetryModule.forRoot(),
    AuthModule.forRoot(),
    PersistenceModule,
    ApplicationModule,
    MessagingInfrastructureModule,
  ],
  controllers: [WalletsController],
})
export class AppModule {}
