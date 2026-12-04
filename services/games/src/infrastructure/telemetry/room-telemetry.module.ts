import { Module } from "@nestjs/common";
import { ApplicationModule } from "../../application/application.module";
import { RoomMetrics } from "./room-metrics";

@Module({
  imports: [ApplicationModule],
  providers: [RoomMetrics],
})
export class RoomTelemetryModule {}
