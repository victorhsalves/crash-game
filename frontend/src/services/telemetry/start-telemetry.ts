import { onCLS, onFCP, onINP, onLCP, onTTFB } from "web-vitals";
import { createTelemetry, listenForErrors } from "./telemetry.client";

export function startTelemetry(): void {
  if (!import.meta.env.PROD) return;
  const telemetry = createTelemetry(import.meta.env.VITE_API_BASE_URL);
  for (const observe of [onCLS, onFCP, onINP, onLCP, onTTFB]) {
    observe((metric) => telemetry.vital(metric));
  }
  listenForErrors(telemetry);
}
