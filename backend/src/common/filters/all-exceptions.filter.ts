import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request, Response } from 'express';

export const INTERNAL_ERROR_MESSAGE = 'Error interno del servidor';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      response
        .status(status)
        .json(
          typeof body === 'string'
            ? { statusCode: status, message: body }
            : body,
        );
      return;
    }

    const request = http.getRequest<Request>();
    const errorId = randomUUID();
    const stack =
      exception instanceof Error ? exception.stack : String(exception);
    // Path only: never log the query string or body.
    this.logger.error(
      `errorId=${errorId} ${request.method} ${request.path}`,
      stack,
    );
    response
      .status(500)
      .json({ statusCode: 500, message: INTERNAL_ERROR_MESSAGE, errorId });
  }
}
