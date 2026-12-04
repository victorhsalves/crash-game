import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Params } from "nestjs-pino";
import type { LogLevel } from "./telemetry-config";

type IdentifiedRequest = IncomingMessage & { id?: unknown };

export function loggerParams(logLevel: LogLevel): Params {
  return {
    pinoHttp: {
      level: logLevel,
      formatters: { level: (label: string) => ({ level: label }) },
      genReqId: (req: IncomingMessage, res: ServerResponse) => {
        const incoming = req.headers["x-request-id"];
        const id = typeof incoming === "string" && incoming.length <= 64 ? incoming : randomUUID();
        res.setHeader("x-request-id", id);
        return id;
      },
      customProps: (req: IdentifiedRequest) => ({ correlationId: req.id }),
      serializers: {
        req: (req: IdentifiedRequest) => ({
          id: req.id,
          method: req.method,
          url: String(req.url).split("?")[0],
        }),
        res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
      },
      redact: {
        paths: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
        remove: true,
      },
      autoLogging: { ignore: (req: IncomingMessage) => String(req.url).startsWith("/health") },
    },
  };
}
