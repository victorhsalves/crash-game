import { Module, forwardRef } from "@nestjs/common";
import { CrashModule } from "../infrastructure/crash/crash.module";
import { PersistenceModule } from "../infrastructure/persistence/persistence.module";
import { MessagingInfrastructureModule } from "../infrastructure/messaging/messaging.module";
import { TimeModule } from "../infrastructure/time/time.module";
import { WebSocketInfrastructureModule } from "../infrastructure/websocket/websocket.module";
import { ROOM_IDLE_AFTER_EMPTY_ROUNDS } from "./common/round-lifecycle.constants";
import { ROOM_IDLE_AFTER_EMPTY_ROUNDS_THRESHOLD } from "./common/tokens";
import { RoomManager } from "./services/room-manager";
import { GetRoomStatusUseCase } from "./use-cases/get-room-status/get-room-status.use-case";
import { CashoutBetUseCase } from "./use-cases/cashout-bet/cashout-bet.use-case";
import { CrashRoundUseCase } from "./use-cases/crash-round/crash-round.use-case";
import { CreateGameRoundUseCase } from "./use-cases/create-game-round/create-game-round.use-case";
import { EnsureNextRoundWaitingUseCase } from "./use-cases/ensure-next-round-waiting/ensure-next-round-waiting.use-case";
import { FinishRoundUseCase } from "./use-cases/finish-round/finish-round.use-case";
import { GetBetByIdUseCase } from "./use-cases/get-bet-by-id/get-bet-by-id.use-case";
import { GetPlayerBetHistoryUseCase } from "./use-cases/get-player-bet-history/get-player-bet-history.use-case";
import { GetCurrentRoundUseCase } from "./use-cases/get-current-round/get-current-round.use-case";
import { GetRoundHistoryUseCase } from "./use-cases/get-round-history/get-round-history.use-case";
import { OpenRoundBettingUseCase } from "./use-cases/open-round-betting/open-round-betting.use-case";
import { PlaceBetUseCase } from "./use-cases/place-bet/place-bet.use-case";
import { ProcessWalletDebitedUseCase } from "./use-cases/process-wallet-debited/process-wallet-debited.use-case";
import { ProcessWalletDebitFailedUseCase } from "./use-cases/process-wallet-debit-failed/process-wallet-debit-failed.use-case";
import { ProcessWalletCreditedUseCase } from "./use-cases/process-wallet-credited/process-wallet-credited.use-case";
import { RecoverRoundLifecycleUseCase } from "./use-cases/recover-round-lifecycle/recover-round-lifecycle.use-case";
import { SettleRoundBetsUseCase } from "./use-cases/settle-round-bets/settle-round-bets.use-case";
import { StartRoundUseCase } from "./use-cases/start-round/start-round.use-case";
import { VerifyRoundUseCase } from "./use-cases/verify-round/verify-round.use-case";

@Module({
  imports: [
    PersistenceModule,
    CrashModule,
    TimeModule,
    forwardRef(() => WebSocketInfrastructureModule),
    forwardRef(() => MessagingInfrastructureModule),
  ],
  providers: [
    { provide: ROOM_IDLE_AFTER_EMPTY_ROUNDS_THRESHOLD, useValue: ROOM_IDLE_AFTER_EMPTY_ROUNDS },
    RoomManager,
    GetRoomStatusUseCase,
    GetCurrentRoundUseCase,
    GetRoundHistoryUseCase,
    VerifyRoundUseCase,
    PlaceBetUseCase,
    CashoutBetUseCase,
    GetBetByIdUseCase,
    GetPlayerBetHistoryUseCase,
    ProcessWalletDebitedUseCase,
    ProcessWalletDebitFailedUseCase,
    ProcessWalletCreditedUseCase,
    SettleRoundBetsUseCase,
    CreateGameRoundUseCase,
    OpenRoundBettingUseCase,
    StartRoundUseCase,
    CrashRoundUseCase,
    EnsureNextRoundWaitingUseCase,
    FinishRoundUseCase,
    RecoverRoundLifecycleUseCase,
  ],
  exports: [
    RoomManager,
    GetRoomStatusUseCase,
    GetCurrentRoundUseCase,
    GetRoundHistoryUseCase,
    VerifyRoundUseCase,
    PlaceBetUseCase,
    CashoutBetUseCase,
    GetBetByIdUseCase,
    GetPlayerBetHistoryUseCase,
    ProcessWalletDebitedUseCase,
    ProcessWalletDebitFailedUseCase,
    ProcessWalletCreditedUseCase,
    SettleRoundBetsUseCase,
    CreateGameRoundUseCase,
    OpenRoundBettingUseCase,
    StartRoundUseCase,
    CrashRoundUseCase,
    EnsureNextRoundWaitingUseCase,
    FinishRoundUseCase,
    RecoverRoundLifecycleUseCase,
  ],
})
export class ApplicationModule {}
