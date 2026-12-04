import type { IncomingMessage, ServerResponse } from "node:http";
import type { MetricsService } from "./metrics.service";

type RoutedRequest = IncomingMessage & { route?: { path?: unknown } };

export function httpMetrics(metrics: MetricsService) {
  return (req: RoutedRequest, res: ServerResponse, next: () => void): void => {
    const path = (req.url ?? "").split("?")[0] ?? "";
    if (path === "/health" || path.startsWith("/health/")) {
      next();
      return;
    }
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      const routePath = req.route?.path;
      const labels = {
        method: req.method ?? "UNKNOWN",
        route: typeof routePath === "string" ? routePath : "unmatched",
        status: String(res.statusCode),
      };
      metrics.httpRequests.inc(labels);
      metrics.httpDuration.observe(labels, Number(process.hrtime.bigint() - start) / 1e9);
    });
    next();
  };
}
