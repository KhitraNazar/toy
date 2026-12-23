import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** Maps an HTTP status to a code like `NOT_FOUND`; falls back to `HTTP_<status>`. */
function codeForStatus(status: number): string {
  const name: unknown = (HttpStatus as Record<number, unknown>)[status];
  return typeof name === 'string' ? name : `HTTP_${status}`;
}

function fromHttpException(exception: HttpException): ErrorBody['error'] {
  const status = exception.getStatus();
  const response = exception.getResponse();
  const code = codeForStatus(status);

  if (typeof response === 'string') {
    return { code, message: response };
  }

  const { message, details } = response as { message?: unknown; details?: unknown };
  if (Array.isArray(message)) {
    // Nest validation-style responses carry a list of messages.
    return { code, message: exception.message, details: details ?? message };
  }
  const text = typeof message === 'string' && message !== '' ? message : exception.message;
  return details === undefined ? { code, message: text } : { code, message: text, details };
}

/** `getStatus()` is a plain number, so compare it to a number rather than to the enum. */
const INTERNAL_SERVER_ERROR: number = HttpStatus.INTERNAL_SERVER_ERROR;

const GENERIC_500: ErrorBody = {
  error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
};

/** Generic, safe text for a 5xx code: `SERVICE_UNAVAILABLE` -> `Service unavailable`. */
function genericMessage(code: string): string {
  const words = code.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Renders every error as `{ error: { code, message, details? } }` (CLAUDE.md).
 * 4xx keep their message and details. 5xx keep status and code, but message and details
 * are replaced by generic text (they may leak internals) and the original error is logged.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status < INTERNAL_SERVER_ERROR) {
        res.status(status).json({ error: fromHttpException(exception) } satisfies ErrorBody);
        return;
      }
      this.logError(exception);
      if (status === INTERNAL_SERVER_ERROR) {
        res.status(status).json(GENERIC_500);
        return;
      }
      const code = codeForStatus(status);
      res
        .status(status)
        .json({ error: { code, message: genericMessage(code) } } satisfies ErrorBody);
      return;
    }

    // Unknown errors (including non-Error throws): log, never send message or stack to the client.
    this.logError(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(GENERIC_500);
  }

  private logError(exception: unknown): void {
    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error(`Non-Error thrown: ${String(exception)}`);
    }
  }
}
