import { SocketJwtAuthService } from "@crash/auth";
import { WebSocketServer } from "@crash/websocket";
import {
  Logger,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from "@nestjs/common";
import { WebSocketGateway, WebSocketServer as WsServerDecorator } from "@nestjs/websockets";
import type { Server } from "socket.io";
import { RoomManager } from "../../application/services/room-manager";
import type { AuthenticatedSocket } from "./authenticated-socket";

@WebSocketGateway({ cors: { origin: true } })
export class GamesWebSocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(GamesWebSocketGateway.name);

  @WsServerDecorator()
  private server!: Server;

  public constructor(
    private readonly webSocketServer: WebSocketServer,
    private readonly socketJwtAuthService: SocketJwtAuthService,
    private readonly roomManager: RoomManager,
  ) {}

  public afterInit(server: Server): void {
    this.webSocketServer.setServer(server);
  }

  public async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const user = await this.socketJwtAuthService.authenticateHandshake(client.handshake);

    if (user === null) {
      this.logger.debug("WebSocket connection rejected: invalid or missing JWT");
      client.disconnect();
      return;
    }

    if (client.disconnected) {
      return;
    }

    client.data.user = user;
    this.roomManager.registerConnection();
    this.logger.log(`client connected: ${user.id}`);

    await this.roomManager.resumeIfIdle();
  }

  public handleDisconnect(client: AuthenticatedSocket): void {
    const user = client.data?.user;

    if (user !== undefined) {
      this.roomManager.registerDisconnection();
    }

    this.logger.log(`client disconnected: ${user?.id ?? "unknown"}`);
  }
}
