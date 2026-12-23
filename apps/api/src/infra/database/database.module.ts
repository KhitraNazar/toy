import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { createDb, type DbHandle } from '@toy-shop/db';
import { ConfigService } from '../../config/config.service.js';

/** DI token for the shared `DbHandle` (Drizzle + postgres.js pool). */
export const DB = Symbol('DB');

@Global()
@Module({
  providers: [
    {
      provide: DB,
      inject: [ConfigService],
      // The URL is passed as is, so query params like `?application_name=` reach the driver.
      useFactory: (config: ConfigService): DbHandle => createDb(config.get('DATABASE_URL')),
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  async onApplicationShutdown(): Promise<void> {
    await this.handle.close();
  }
}
