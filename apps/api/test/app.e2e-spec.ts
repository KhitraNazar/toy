import 'reflect-metadata';
import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.factory.js';

// A throwaway route proves that controllers end up under the global prefix.
@Controller('probe')
class ProbeController {
  @Get()
  get() {
    return { ok: true };
  }
}

@Module({ controllers: [ProbeController] })
class ProbeModule {}

describe('createApp', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp(ProbeModule);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves routes under the /api prefix', async () => {
    const res = await request(app.getHttpServer()).get('/api/probe');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('does not serve routes without the /api prefix', async () => {
    await request(app.getHttpServer()).get('/probe').expect(404);
  });

  it('returns 404 for unknown routes under /api', async () => {
    await request(app.getHttpServer()).get('/api/unknown').expect(404);
  });
});
