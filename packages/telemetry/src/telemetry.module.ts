import { type DynamicModule, Global, Module } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";
import { TELEMETRY } from "./domain/telemetry";
import { loggerParams } from "./infrastructure/logger";
import { MetricsServer } from "./infrastructure/metrics.server";
import { MetricsService } from "./infrastructure/metrics.service";
import { PromTelemetry } from "./infrastructure/prom-telemetry";
import { readTelemetryConfig } from "./infrastructure/telemetry-config";
import { TELEMETRY_CONFIG } from "./infrastructure/tokens";
import { WebTelemetryController } from "./presentation/web-telemetry.controller";

export interface TelemetryModuleOptions {
  /** Exposes POST /telemetry/web for browser Web Vitals and JavaScript errors. */
  readonly webTelemetry?: boolean;
}

@Global()
@Module({})
export class TelemetryModule {
  public static forRoot(options: TelemetryModuleOptions = {}): DynamicModule {
    const config = readTelemetryConfig();

    return {
      module: TelemetryModule,
      imports: [LoggerModule.forRoot(loggerParams(config.logLevel))],
      controllers: options.webTelemetry ? [WebTelemetryController] : [],
      providers: [
        { provide: TELEMETRY_CONFIG, useValue: config },
        MetricsService,
        MetricsServer,
        PromTelemetry,
        { provide: TELEMETRY, useExisting: PromTelemetry },
      ],
      exports: [MetricsService, TELEMETRY],
    };
  }
}
