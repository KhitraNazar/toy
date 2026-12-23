import 'reflect-metadata';
import { createApp } from './app.factory.js';
import { AppModule } from './app.module.js';
import { ConfigService } from './config/config.service.js';

// The env is validated once, by the ConfigModule factory while the app is created.
// A missing or invalid variable rejects `createApp` with an error naming it, and the process exits.
const app = await createApp(AppModule);
await app.listen(app.get(ConfigService).get('API_PORT'));
