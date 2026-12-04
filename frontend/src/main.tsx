import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProviders } from "@/components/providers/app-providers";
import { startTelemetry } from "@/services/telemetry/start-telemetry";
import "./index.css";

startTelemetry();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
