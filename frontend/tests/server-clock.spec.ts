import { beforeEach, describe, expect, test } from "bun:test";
import {
  getServerNowMs,
  getServerOffsetMs,
  resetServerClock,
  syncServerClock,
} from "../src/utils/server-clock";

describe("server-clock", () => {
  beforeEach(() => {
    resetServerClock();
  });

  test("starts with zero offset", () => {
    expect(getServerOffsetMs()).toBe(0);
    expect(getServerNowMs(1_000_000)).toBe(1_000_000);
  });

  test("compensates when client clock is ahead of server clock", () => {
    const serverTime = "2026-12-03T01:37:30.000Z";
    const clientAheadMs = Date.parse("2026-12-03T01:37:53.000Z");

    syncServerClock(serverTime, clientAheadMs);

    expect(getServerOffsetMs()).toBe(-23_000);
    expect(getServerNowMs(clientAheadMs)).toBe(Date.parse(serverTime));

    const bettingEndsAtMs = Date.parse("2026-12-03T01:37:40.000Z");
    const remainingSeconds = Math.max(
      0,
      Math.ceil((bettingEndsAtMs - getServerNowMs(clientAheadMs)) / 1000),
    );
    expect(remainingSeconds).toBe(10);
  });

  test("parses HTTP Date header format", () => {
    const header = "Thu, 03 Dec 2026 01:37:30 GMT";
    const clientBehindMs = Date.parse("2026-12-03T01:37:20.000Z");

    syncServerClock(header, clientBehindMs);

    expect(getServerOffsetMs()).toBe(10_000);
    expect(getServerNowMs(clientBehindMs)).toBe(Date.parse("2026-12-03T01:37:30.000Z"));
  });

  test("ignores invalid timestamps", () => {
    syncServerClock("2026-12-03T01:37:30.000Z", Date.parse("2026-12-03T01:37:35.000Z"));
    syncServerClock("not-a-date", Date.parse("2026-12-03T01:37:36.000Z"));

    expect(getServerOffsetMs()).toBe(-5_000);
  });
});
