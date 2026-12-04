import { Injectable } from "@nestjs/common";
import { Counter, Histogram, Registry, collectDefaultMetrics } from "prom-client";

const HTTP_LABELS = ["method", "route", "status"] as const;
const VITAL_LABELS = ["route", "device"] as const;

@Injectable()
export class MetricsService {
  public readonly registry = new Registry();

  public readonly httpRequests = new Counter({
    name: "http_server_requests_total",
    help: "Requisições HTTP atendidas.",
    labelNames: HTTP_LABELS,
    registers: [this.registry],
  });

  public readonly httpDuration = new Histogram({
    name: "http_server_request_duration_seconds",
    help: "Duração das requisições HTTP.",
    labelNames: HTTP_LABELS,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [this.registry],
  });

  public readonly businessEvents = new Counter({
    name: "business_events_total",
    help: "Eventos de negócio.",
    labelNames: ["event", "outcome"] as const,
    registers: [this.registry],
  });

  public readonly clientErrors = new Counter({
    name: "web_client_errors_total",
    help: "Erros de JavaScript reportados pelo navegador.",
    labelNames: ["route", "type"] as const,
    registers: [this.registry],
  });

  public readonly webVitals = {
    LCP: this.vital("web_vital_lcp_seconds", [0.5, 1, 1.5, 2, 2.5, 3, 4, 6, 10]),
    INP: this.vital("web_vital_inp_seconds", [0.05, 0.1, 0.2, 0.3, 0.5, 1, 2]),
    CLS: this.vital("web_vital_cls", [0.01, 0.05, 0.1, 0.15, 0.25, 0.5, 1]),
    FCP: this.vital("web_vital_fcp_seconds", [0.5, 1, 1.8, 2.5, 3, 5, 8]),
    TTFB: this.vital("web_vital_ttfb_seconds", [0.1, 0.2, 0.4, 0.8, 1.2, 1.8, 3, 5]),
  };

  public constructor() {
    collectDefaultMetrics({ register: this.registry });
  }

  private vital(name: string, buckets: number[]) {
    return new Histogram({
      name,
      help: "Medição do Web Vitals reportada pelo navegador.",
      labelNames: VITAL_LABELS,
      buckets,
      registers: [this.registry],
    });
  }
}
