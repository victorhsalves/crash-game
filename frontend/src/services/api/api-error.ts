export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "Unauthorized") {
    super(message, 401);
    this.name = "UnauthorizedError";
  }
}

export interface ApiErrorPayload {
  code?: string;
  error?: string;
  message?: string;
  statusCode?: number;
}

export function parseApiError(error: unknown): ApiErrorPayload {
  if (!(error instanceof ApiError)) {
    return { message: error instanceof Error ? error.message : "Erro inesperado." };
  }

  try {
    const raw = JSON.parse(error.message) as {
      code?: string;
      error?: string;
      message?: string | string[];
      statusCode?: number;
    };
    return {
      code: raw.code,
      error: raw.error,
      statusCode: raw.statusCode,
      message: Array.isArray(raw.message) ? raw.message.join(" ") : raw.message,
    };
  } catch {
    return { statusCode: error.status, message: error.message };
  }
}
