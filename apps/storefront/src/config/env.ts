import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  /** Toy Shop API origin without the `/api` prefix. */
  API_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:4000'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Validated server-only environment. Throws with the offending variable names if it is invalid. */
export function getServerEnv(): ServerEnv {
  if (!cached) {
    const result = serverEnvSchema.safeParse(process.env);
    if (!result.success) {
      throw new Error(`Invalid storefront environment:\n${z.prettifyError(result.error)}`);
    }
    cached = result.data;
  }
  return cached;
}
