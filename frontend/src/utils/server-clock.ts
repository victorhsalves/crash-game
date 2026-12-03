let serverOffsetMs = 0;

function parseTimestampMs(value: string | number | Date): number {
  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "number") {
    return value;
  }

  return Date.parse(value);
}

export function syncServerClock(
  serverTimestamp: string | number | Date,
  clientNowMs: number = Date.now(),
): void {
  const serverMs = parseTimestampMs(serverTimestamp);
  if (!Number.isFinite(serverMs)) {
    return;
  }

  serverOffsetMs = serverMs - clientNowMs;
}

export function getServerOffsetMs(): number {
  return serverOffsetMs;
}

export function getServerNowMs(clientNowMs: number = Date.now()): number {
  return clientNowMs + serverOffsetMs;
}

export function resetServerClock(): void {
  serverOffsetMs = 0;
}
