import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { sessionRefreshMiddleware } from "@crash/auth";
import { httpMetrics, MetricsService } from "@crash/telemetry";
import { Logger } from "nestjs-pino";
import { createServer } from "node:http";
import express from "express";
import { AppModule } from "./app.module";
import { IdentityExceptionFilter } from "./modules/identity/presentation/http/identity-exception.filter";
import { ApplicationExceptionFilter } from "./presentation/filters/application-exception.filter";
import { DomainExceptionFilter } from "./presentation/filters/domain-exception.filter";
import { setupSwagger } from "./presentation/swagger/setup-swagger";

async function bootstrap(): Promise<void> {
  const expressApp = express();
  const adapter = new ExpressAdapter(expressApp);
  const app = await NestFactory.create(AppModule, adapter, { bufferLogs: true });
  const logger = app.get(Logger);
  app.useLogger(logger);
  app.enableShutdownHooks();
  app.use(httpMetrics(app.get(MetricsService)));
  app.use(sessionRefreshMiddleware());
  const port = Number(process.env.PORT ?? "4001");

  const httpServer = createServer(expressApp);
  adapter.setHttpServer(httpServer);

  app.useWebSocketAdapter(new IoAdapter(httpServer));
  app.useGlobalFilters(
    new IdentityExceptionFilter(),
    new ApplicationExceptionFilter(),
    new DomainExceptionFilter(),
  );
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  setupSwagger(app);

  await app.listen(port, "0.0.0.0");
  logger.log(`Games service running on port ${port}`);
}

bootstrap();
