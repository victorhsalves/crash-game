import { z } from "zod";

const route = z.string().min(1).max(200);

export const webTelemetrySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("vital"),
    name: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"]),
    value: z.number().min(0).max(120_000),
    route,
    device: z.enum(["mobile", "desktop"]),
  }),
  z.object({
    type: z.literal("error"),
    kind: z.enum(["error", "unhandledrejection"]),
    route,
    message: z.string().max(300),
  }),
]);

export type WebTelemetry = z.infer<typeof webTelemetrySchema>;
