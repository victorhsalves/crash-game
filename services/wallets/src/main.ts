import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { sessionRefreshMiddleware } from "@crash/auth";
import { httpMetrics, MetricsService } from "@crash/telemetry";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { ApplicationExceptionFilter } from "./presentation/filters/application-exception.filter";
import { DomainExceptionFilter } from "./presentation/filters/domain-exception.filter";
import { setupSwagger } from "./presentation/swagger/setup-swagger";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = app.get(Logger);
  app.useLogger(logger);
  app.enableShutdownHooks();
  app.use(httpMetrics(app.get(MetricsService)));
  app.use(sessionRefreshMiddleware());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new ApplicationExceptionFilter(), new DomainExceptionFilter());
  setupSwagger(app);
  const port = process.env.PORT ?? "4002";
  await app.listen(port, "0.0.0.0");
  logger.log(`Wallets service running on port ${port}`);
}

bootstrap();
