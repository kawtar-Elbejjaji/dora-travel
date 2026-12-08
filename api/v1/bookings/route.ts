import { z } from 'zod';
import { NextResponse } from 'next/server';
import { route, json, localeOf, authed } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { createBookingRequest } from '@/server/bookings';

const schema = z.object({
  experienceId: z.string().uuid(), startsAt: z.string().datetime(), participants: z.number().int().min(1).max(50),
  note: z.string().max(500).optional()
});
export const POST = route(async (req) => {
  const u = await authed('traveler');
  const key = req.headers.get('idempotency-key');
  if (!key || key.length < 8 || key.length > 100) throw new AppError('VALIDATION', 'En-tête Idempotency-Key requis (8–100 caractères)');
  const body = schema.parse(await json(req));
  const { booking, replayed } = await createBookingRequest({ ...body, travelerId: u.id, idempotencyKey: key, locale: localeOf(req) });
  return NextResponse.json({ booking, replayed }, { status: replayed ? 200 : 201 });
}, { write: true, limit: [20, 60_000] });
