import 'reflect-metadata';
import { createApp } from './app.factory.js';
import { AppModule } from './app.module.js';
import { parseEnv } from './config/env.js';

// Validate before Nest boots so a misconfigured env fails fast with a readable message.
const env = parseEnv(process.env);

const app = await createApp(AppModule);
await app.listen(env.API_PORT);
