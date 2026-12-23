import { Module } from '@nestjs/common';
import { DatabaseModule } from './infra/database/database.module.js';
import { RedisModule } from './infra/redis/redis.module.js';
import { HealthModule } from './modules/health/health.module.js';

// ConfigModule is registered by `createApp` (global), so the env source can be injected.
@Module({
  imports: [DatabaseModule, RedisModule, HealthModule],
})
export class AppModule {}
