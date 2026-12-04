import { Injectable } from "@nestjs/common";
import type { BusinessOutcome, Telemetry } from "../domain/telemetry";
import { MetricsService } from "./metrics.service";

@Injectable()
export class PromTelemetry implements Telemetry {
  public constructor(private readonly metrics: MetricsService) {}

  public businessEvent(event: string, outcome: BusinessOutcome): void {
    this.metrics.businessEvents.inc({ event, outcome });
  }
}
