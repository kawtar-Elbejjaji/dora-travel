import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().optional(),
  SESSION_COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(336),
  BOOKING_EXPIRY_HOURS: z.coerce.number().int().positive().default(48),
  BOOKING_MIN_LEAD_HOURS: z.coerce.number().int().nonnegative().default(12)
});

let cached: z.infer<typeof schema> | null = null;
export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error('Variables d\'environnement invalides : ' + parsed.error.issues.map((i) => `${i.path.join('.')} (${i.message})`).join(', '));
    }
    cached = parsed.data;
  }
  return cached;
}

/** Mode « sans base » : données en mémoire (réinitialisées à chaque redémarrage). Actif si DATABASE_URL est absent ou DATA_MODE=memory. */
export const isMemory = () => process.env.DATA_MODE === 'memory' || !process.env.DATABASE_URL;
