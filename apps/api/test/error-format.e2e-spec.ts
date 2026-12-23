import 'reflect-metadata';
import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Module,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, type HttpApp } from '../src/app.factory.js';
import type { ErrorBody } from '../src/common/filters/all-exceptions.filter.js';

// Probe routes throw the errors the global filter must render as { error: { code, message, details? } }.
@Controller('probe')
class ProbeController {
  @Get('unknown-error')
  unknownError(): never {
    throw new Error('secret db password');
  }

  @Get('thrown-string')
  thrownString(): never {
    // Not an Error: the filter must still answer with the generic 500.
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- simulates a third-party library throwing a non-Error
    throw 'secret raw string';
  }

  @Get('http-with-details')
  httpWithDetails(): never {
    throw new HttpException(
      { message: 'Not enough stock', details: { productId: 42, available: 1 } },
      HttpStatus.CONFLICT,
    );
  }

  @Get('not-found')
  notFound(): never {
    throw new NotFoundException('Product not found');
  }

  @Get('bad-request-list')
  badRequestList(): never {
    throw new BadRequestException(['a', 'b']);
  }

  @Get('internal-http')
  internalHttp(): never {
    throw new InternalServerErrorException('internal detail');
  }

  @Get('unavailable-http')
  unavailableHttp(): never {
    throw new ServiceUnavailableException('redis at 10.0.0.5 refused');
  }

  @Get('bad-gateway-with-details')
  badGatewayWithDetails(): never {
    throw new HttpException(
      { message: 'upstream secret', details: { dsn: 'postgres://secret@db' } },
      HttpStatus.BAD_GATEWAY,
    );
  }
}

@Module({ controllers: [ProbeController] })
class ProbeModule {}

const GENERIC_500 = { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } };

describe('error format (global exception filter)', () => {
  let app: HttpApp;

  beforeAll(async () => {
    app = await createApp(ProbeModule);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('unknown errors', () => {
    it('render a generic 500 without the message or stack', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/unknown-error');

      expect(res.status).toBe(500);
      expect(res.headers['content-type']).toMatch(/application\/json/);
      expect(res.body).toEqual(GENERIC_500);
      expect(res.text).not.toContain('secret');
      expect(res.text).not.toContain('stack');
    });

    it('render a generic 500 when a non-Error value is thrown', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/thrown-string');

      expect(res.status).toBe(500);
      expect(res.body).toEqual(GENERIC_500);
      expect(res.text).not.toContain('secret');
    });
  });

  describe('client errors (4xx)', () => {
    it('keep message and details from an HttpException body', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/http-with-details');

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: {
          code: 'CONFLICT',
          message: 'Not enough stock',
          details: { productId: 42, available: 1 },
        },
      });
    });

    it('keep the message of a NotFoundException and omit details', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/not-found');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Product not found' } });
    });

    it('put a list of messages into details with code BAD_REQUEST', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/bad-request-list');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: { code: 'BAD_REQUEST', message: expect.any(String) as unknown, details: ['a', 'b'] },
      });
      expect((res.body as ErrorBody).error.message).not.toBe('');
    });
  });

  describe('server errors (5xx) from HttpException', () => {
    it('hide the message of an InternalServerErrorException', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/internal-http');

      expect(res.status).toBe(500);
      expect(res.body).toEqual(GENERIC_500);
      expect(res.text).not.toContain('internal detail');
    });

    it('keep the 503 status and code but hide the message of a ServiceUnavailableException', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/unavailable-http');

      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        error: { code: 'SERVICE_UNAVAILABLE', message: expect.any(String) as unknown },
      });
      expect((res.body as ErrorBody).error.message).not.toBe('');
      expect(res.text).not.toContain('10.0.0.5');
      expect(res.text).not.toContain('refused');
    });

    it('drop details and the message for any 5xx', async () => {
      const res = await request(app.getHttpServer()).get('/api/probe/bad-gateway-with-details');

      expect(res.status).toBe(502);
      expect(res.body).toEqual({
        error: { code: 'BAD_GATEWAY', message: expect.any(String) as unknown },
      });
      expect(res.text).not.toContain('secret');
    });
  });
});
