import "reflect-metadata";
import { describe, expect, it } from "bun:test";
import { MetricsService } from "@crash/telemetry";
import { RoomManager } from "../../src/application/services/room-manager";
import { RoomMetrics } from "../../src/infrastructure/telemetry/room-metrics";

async function gaugeValue(metrics: MetricsService, name: string): Promise<number | undefined> {
  const metric = metrics.registry.getSingleMetric(name);
  const data = await metric?.get();
  return data?.values[0]?.value;
}

describe("RoomMetrics", () => {
  it("reports crash_room_idle as 0 while the room is running and 1 once it goes idle", async () => {
    const metrics = new MetricsService();
    const room = new RoomManager(2);
    new RoomMetrics(metrics, room).onModuleInit();

    expect(await gaugeValue(metrics, "crash_room_idle")).toBe(0);

    room.evaluateRoundFinished();
    room.evaluateRoundFinished();

    expect(room.isIdle()).toBe(true);
    expect(await gaugeValue(metrics, "crash_room_idle")).toBe(1);
  });

  it("reports connected players", async () => {
    const metrics = new MetricsService();
    const room = new RoomManager(5);
    new RoomMetrics(metrics, room).onModuleInit();

    room.registerConnection();
    room.registerConnection();
    room.registerDisconnection();

    expect(await gaugeValue(metrics, "crash_room_connected_players")).toBe(1);
  });

  it("exposes crash_room_idle in the scrape output", async () => {
    const metrics = new MetricsService();
    new RoomMetrics(metrics, new RoomManager(5)).onModuleInit();

    expect(await metrics.registry.metrics()).toContain("crash_room_idle 0");
  });
});
