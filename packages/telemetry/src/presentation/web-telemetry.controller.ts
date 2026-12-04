import { BadRequestException, Body, Controller, HttpCode, Post } from "@nestjs/common";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { normalizeRoute } from "../contracts/route";
import { webTelemetrySchema } from "../contracts/web-telemetry";
import { MetricsService } from "../infrastructure/metrics.service";

const MAX_ROUTES = 100;

@Controller("telemetry")
export class WebTelemetryController {
  private readonly seenRoutes = new Set<string>();

  public constructor(
    private readonly metrics: MetricsService,
    @InjectPinoLogger(WebTelemetryController.name) private readonly logger: PinoLogger,
  ) {}

  @Post("web")
  @HttpCode(204)
  public ingest(@Body() raw: unknown): void {
    const parsed = webTelemetrySchema.safeParse(raw);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        error: "validation.failed",
        message: "Invalid telemetry payload",
      });
    }

    const body = parsed.data;
    const route = this.limitRoutes(normalizeRoute(body.route));
    if (body.type === "vital") {
      const seconds = body.name === "CLS" ? body.value : body.value / 1000;
      this.metrics.webVitals[body.name].observe({ route, device: body.device }, seconds);
      return;
    }
    this.metrics.clientErrors.inc({ route, type: body.kind });
    this.logger.warn(
      { event: "web.client_error", route, type: body.kind, message: body.message },
      "Erro de JavaScript no navegador",
    );
  }

  private limitRoutes(route: string): string {
    if (this.seenRoutes.has(route)) return route;
    if (this.seenRoutes.size >= MAX_ROUTES) return "other";
    this.seenRoutes.add(route);
    return route;
  }
}
