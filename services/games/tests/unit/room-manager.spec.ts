import { describe, expect, it } from "bun:test";
import { RoomManager } from "../../src/application/services/room-manager";

describe("RoomManager", () => {
  it("stays active while rounds finish with connected players", () => {
    const room = new RoomManager(5);
    room.registerConnection();

    for (let index = 0; index < 20; index += 1) {
      expect(room.evaluateRoundFinished()).toBe(false);
    }

    expect(room.snapshot().status).toBe("ACTIVE");
    expect(room.snapshot().emptyRoundsStreak).toBe(0);
  });

  it("goes idle after the configured number of consecutive empty rounds", () => {
    const room = new RoomManager(5);

    for (let index = 0; index < 4; index += 1) {
      expect(room.evaluateRoundFinished()).toBe(false);
    }

    expect(room.isIdle()).toBe(false);
    expect(room.evaluateRoundFinished()).toBe(true);
    expect(room.isIdle()).toBe(true);
  });

  it("counts a round as occupied when a player connected and left during it", () => {
    const room = new RoomManager(2);

    room.registerConnection();
    room.registerDisconnection();

    expect(room.evaluateRoundFinished()).toBe(false);
    expect(room.evaluateRoundFinished()).toBe(false);
    expect(room.evaluateRoundFinished()).toBe(true);
  });

  it("resets the empty streak when a player shows up", () => {
    const room = new RoomManager(3);

    room.evaluateRoundFinished();
    room.evaluateRoundFinished();
    room.registerConnection();
    room.registerDisconnection();
    room.evaluateRoundFinished();

    expect(room.snapshot().emptyRoundsStreak).toBe(0);
    expect(room.evaluateRoundFinished()).toBe(false);
    expect(room.evaluateRoundFinished()).toBe(false);
    expect(room.evaluateRoundFinished()).toBe(true);
  });

  it("never goes idle when the threshold is zero", () => {
    const room = new RoomManager(0);

    for (let index = 0; index < 50; index += 1) {
      expect(room.evaluateRoundFinished()).toBe(false);
    }

    expect(room.isIdle()).toBe(false);
  });

  it("does not resume an active room", async () => {
    const room = new RoomManager(1);
    let calls = 0;
    room.onResume(async () => {
      calls += 1;
    });

    expect(await room.resumeIfIdle()).toBe(false);
    expect(calls).toBe(0);
  });

  it("resumes an idle room once even with concurrent connections", async () => {
    const room = new RoomManager(1);
    let calls = 0;
    room.onResume(async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 5));
    });

    room.evaluateRoundFinished();
    expect(room.isIdle()).toBe(true);

    const results = await Promise.all([room.resumeIfIdle(), room.resumeIfIdle(), room.resumeIfIdle()]);

    expect(calls).toBe(1);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(room.isIdle()).toBe(false);
    expect(room.snapshot().emptyRoundsStreak).toBe(0);
  });

  it("returns to idle when resuming fails", async () => {
    const room = new RoomManager(1);
    room.onResume(async () => {
      throw new Error("boom");
    });

    room.evaluateRoundFinished();

    expect(await room.resumeIfIdle()).toBe(false);
    expect(room.isIdle()).toBe(true);
  });

  it("does not let the connected count go negative", () => {
    const room = new RoomManager(5);

    room.registerDisconnection();

    expect(room.snapshot().connectedPlayers).toBe(0);
  });
});
