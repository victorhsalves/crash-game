import { Injectable } from "@nestjs/common";
import { RoomManager, type RoomSnapshot } from "../../services/room-manager";

@Injectable()
export class GetRoomStatusUseCase {
  public constructor(private readonly roomManager: RoomManager) {}

  public execute(): RoomSnapshot {
    return this.roomManager.snapshot();
  }
}
