export const TELEMETRY = Symbol("TELEMETRY");

export type BusinessOutcome = "success" | "failure";

export interface Telemetry {
  businessEvent(event: string, outcome: BusinessOutcome): void;
}
