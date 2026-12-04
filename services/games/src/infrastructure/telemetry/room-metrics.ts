import { Injectable, type OnModuleInit } from "@nestjs/common";
import { MetricsService } from "@crash/telemetry";
import { Gauge } from "prom-client";
import { RoomManager } from "../../application/services/room-manager";

/**
 * Room state read at scrape time. crash_room_idle is binary on purpose: the
 * dashboard only needs to tell an idle room from a running one.
 */
@Injectable()
export class RoomMetrics implements OnModuleInit {
  public constructor(
    private readonly metrics: MetricsService,
    private readonly roomManager: RoomManager,
  ) {}

  public onModuleInit(): void {
    const room = this.roomManager;

    new Gauge({
      name: "crash_room_idle",
      help: "1 quando a sala está em idle, 0 quando está em execução.",
      registers: [this.metrics.registry],
      collect() {
        this.set(room.isIdle() ? 1 : 0);
      },
    });

    new Gauge({
      name: "crash_room_connected_players",
      help: "Jogadores conectados à sala por WebSocket.",
      registers: [this.metrics.registry],
      collect() {
        this.set(room.snapshot().connectedPlayers);
      },
    });
  }
}
