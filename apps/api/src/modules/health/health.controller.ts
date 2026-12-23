import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { HealthResponse } from '@toy-shop/shared';
import type { Response } from 'express';
import { HealthService } from './health.service.js';

/** `GET /api/health`: unversioned, 200 when every dependency is ok, 503 otherwise. */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  async get(@Res({ passthrough: true }) res: Response): Promise<HealthResponse> {
    const result = await this.health.check();
    res.status(result.status === 'ok' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return result;
  }
}
