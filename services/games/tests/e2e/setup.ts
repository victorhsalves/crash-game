import { afterAll, beforeAll } from "bun:test";
import type { Socket } from "socket.io-client";
import { getKeycloakToken } from "./helpers/auth.helper";
import { assertServicesHealthy } from "./helpers/http.helper";
import { getCurrentRound } from "./helpers/round.helper";
import { connectGameSocket, disconnectSocket, waitForSocketConnection } from "./helpers/websocket.helper";

let keepAliveSocket: Socket | null = null;

beforeAll(async () => {
  await assertServicesHealthy();

  // Keeps the room active for the whole run: an idle room only resumes after a WebSocket connection.
  const token = await getKeycloakToken();
  keepAliveSocket = connectGameSocket(token);
  await waitForSocketConnection(keepAliveSocket);

  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    try {
      await getCurrentRound();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
});

afterAll(async () => {
  if (keepAliveSocket !== null) {
    await disconnectSocket(keepAliveSocket);
    keepAliveSocket = null;
  }
});
