import { Inject, Injectable, Logger } from "@nestjs/common";
import { ROOM_IDLE_AFTER_EMPTY_ROUNDS_THRESHOLD } from "../common/tokens";

export type RoomStatus = "ACTIVE" | "IDLE";

export interface RoomSnapshot {
  readonly status: RoomStatus;
  readonly connectedPlayers: number;
  readonly emptyRoundsStreak: number;
  readonly idleAfterEmptyRounds: number;
}

export type RoomResumeHandler = () => Promise<void>;

@Injectable()
export class RoomManager {
  private readonly logger = new Logger(RoomManager.name);

  private status: RoomStatus = "ACTIVE";
  private connectedPlayers = 0;
  private hadConnectionInCurrentRound = false;
  private emptyRoundsStreak = 0;
  private resumeHandler: RoomResumeHandler | null = null;

  public constructor(
    @Inject(ROOM_IDLE_AFTER_EMPTY_ROUNDS_THRESHOLD)
    private readonly idleAfterEmptyRounds: number,
  ) {}

  public onResume(handler: RoomResumeHandler): void {
    this.resumeHandler = handler;
  }

  public registerConnection(): void {
    this.connectedPlayers += 1;
    this.hadConnectionInCurrentRound = true;
  }

  public registerDisconnection(): void {
    this.connectedPlayers = Math.max(0, this.connectedPlayers - 1);
  }

  public isIdle(): boolean {
    return this.status === "IDLE";
  }

  /**
   * Called when a round is finished. Returns true when the room must stop
   * and wait for a new connection instead of opening the next round.
   */
  public evaluateRoundFinished(): boolean {
    const hadPlayers = this.hadConnectionInCurrentRound || this.connectedPlayers > 0;
    this.hadConnectionInCurrentRound = this.connectedPlayers > 0;

    if (hadPlayers) {
      this.emptyRoundsStreak = 0;
      return false;
    }

    this.emptyRoundsStreak += 1;

    if (this.idleAfterEmptyRounds > 0 && this.emptyRoundsStreak >= this.idleAfterEmptyRounds) {
      this.status = "IDLE";
      this.logger.log(`Room is now idle after ${this.emptyRoundsStreak} rounds without connected players`);
      return true;
    }

    return false;
  }

  /**
   * Called when a player connects. If the room is idle, resumes the round cycle.
   * Returns true when this call resumed the room.
   */
  public async resumeIfIdle(): Promise<boolean> {
    if (this.status !== "IDLE") {
      return false;
    }

    if (this.resumeHandler === null) {
      return false;
    }

    this.status = "ACTIVE";
    this.emptyRoundsStreak = 0;
    this.logger.log("Player connected while room was idle, resuming round cycle");

    try {
      await this.resumeHandler();
      return true;
    } catch (error) {
      this.status = "IDLE";
      this.logger.error("Failed to resume idle room", error instanceof Error ? error.stack : String(error));
      return false;
    }
  }

  public snapshot(): RoomSnapshot {
    return {
      status: this.status,
      connectedPlayers: this.connectedPlayers,
      emptyRoundsStreak: this.emptyRoundsStreak,
      idleAfterEmptyRounds: this.idleAfterEmptyRounds,
    };
  }
}
