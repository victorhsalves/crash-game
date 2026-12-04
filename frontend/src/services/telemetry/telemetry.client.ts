import { normalizeRoute, type WebTelemetry } from "@crash/telemetry/web";

type VitalName = "LCP" | "INP" | "CLS" | "FCP" | "TTFB";

const VITALS = new Set<string>(["LCP", "INP", "CLS", "FCP", "TTFB"]);

function device(): "mobile" | "desktop" {
  return window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
}

export function createTelemetry(baseUrl: string) {
  const url = `${baseUrl}/games/telemetry/web`;

  function send(payload: WebTelemetry): void {
    void fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }

  return {
    vital(metric: { name: string; value: number }): void {
      if (!VITALS.has(metric.name)) return;
      send({
        type: "vital",
        name: metric.name as VitalName,
        value: metric.value,
        route: normalizeRoute(location.pathname),
        device: device(),
      });
    },
    error(kind: "error" | "unhandledrejection", message: string): void {
      send({
        type: "error",
        kind,
        route: normalizeRoute(location.pathname),
        message: message.slice(0, 300),
      });
    },
  };
}

export function listenForErrors(telemetry: ReturnType<typeof createTelemetry>): void {
  window.addEventListener("error", (event) => telemetry.error("error", event.message));
  window.addEventListener("unhandledrejection", (event) =>
    telemetry.error("unhandledrejection", String(event.reason).slice(0, 300)),
  );
}
