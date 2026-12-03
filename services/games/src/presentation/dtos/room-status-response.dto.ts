import { ApiProperty } from "@nestjs/swagger";
import type { RoomSnapshot } from "../../application/services/room-manager";

export class RoomStatusResponseDto {
  @ApiProperty({ enum: ["ACTIVE", "IDLE"], example: "ACTIVE" })
  status!: "ACTIVE" | "IDLE";

  @ApiProperty({ example: 0 })
  connectedPlayers!: number;

  @ApiProperty({ example: 0 })
  emptyRoundsStreak!: number;

  @ApiProperty({ example: 5 })
  idleAfterEmptyRounds!: number;

  public static fromSnapshot(snapshot: RoomSnapshot): RoomStatusResponseDto {
    const dto = new RoomStatusResponseDto();
    dto.status = snapshot.status;
    dto.connectedPlayers = snapshot.connectedPlayers;
    dto.emptyRoundsStreak = snapshot.emptyRoundsStreak;
    dto.idleAfterEmptyRounds = snapshot.idleAfterEmptyRounds;
    return dto;
  }
}
