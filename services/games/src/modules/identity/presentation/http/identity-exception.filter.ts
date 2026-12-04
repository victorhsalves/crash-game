import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { IdentityError } from "../../domain/errors/identity.errors";

interface HttpResponse {
  status(code: number): { json(body: unknown): void };
}

@Catch(IdentityError)
export class IdentityExceptionFilter implements ExceptionFilter {
  public catch(exception: IdentityError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<HttpResponse>();
    response.status(exception.statusCode).json({
      statusCode: exception.statusCode,
      code: exception.code,
      message: exception.message,
    });
  }
}
