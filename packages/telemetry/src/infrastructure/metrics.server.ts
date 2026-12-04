import { createServer, type Server } from "node:http";
import { Inject, Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { MetricsService } from "./metrics.service";
import { TELEMETRY_CONFIG } from "./tokens";
import type { TelemetryConfig } from "./telemetry-config";

@Injectable()
export class MetricsServer implements OnApplicationBootstrap, OnApplicationShutdown {
  private server?: Server;

  public constructor(
    private readonly metrics: MetricsService,
    @Inject(TELEMETRY_CONFIG) private readonly config: TelemetryConfig,
  ) {}

  public onApplicationBootstrap(): void {
    if (this.config.metricsPort === 0) return;
    this.server = createServer((req, res) => {
      if (req.method !== "GET" || req.url !== "/metrics") {
        res.writeHead(404).end();
        return;
      }
      this.metrics.registry
        .metrics()
        .then((body) => {
          res.writeHead(200, { "content-type": this.metrics.registry.contentType }).end(body);
        })
        .catch(() => res.writeHead(500).end());
    });
    this.server.listen(this.config.metricsPort, "0.0.0.0");
  }

  public async onApplicationShutdown(): Promise<void> {
    const server = this.server;
    if (!server) return;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}
