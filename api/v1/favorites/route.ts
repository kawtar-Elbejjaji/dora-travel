import { z } from 'zod';
import { route, json, authed } from '@/lib/api';
import { setFavorite } from '@/server/catalog';
const body = z.object({ experienceId: z.string().uuid() });
export const POST = route(async (req) => { await setFavorite((await authed()).id, body.parse(await json(req)).experienceId, true); return { ok: true }; }, { write: true });
export const DELETE = route(async (req) => { await setFavorite((await authed()).id, body.parse(await json(req)).experienceId, false); return { ok: true }; }, { write: true });
