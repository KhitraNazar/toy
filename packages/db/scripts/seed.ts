import { sql } from 'drizzle-orm';
import { createDb } from '../src/client.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

// No seed data yet: just verify the connection and exit.
const { db, close } = createDb(url);
try {
  await db.execute(sql`select 1`);
  console.log('Seed complete (nothing to seed yet)');
} finally {
  await close();
}
