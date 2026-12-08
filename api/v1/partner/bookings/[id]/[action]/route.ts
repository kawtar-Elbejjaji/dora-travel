import { z } from 'zod';
import { route, json, localeOf, authed } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { partnerAct } from '@/server/bookings';
const ACTIONS = { accept: 'partner_accept', reject: 'partner_reject', counterproposal: 'partner_counter', complete: 'partner_complete', 'no-show': 'partner_no_show', cancel: 'partner_cancel' } as const;
const body = z.object({ reason: z.string().max(300).optional(), counterStartsAt: z.string().datetime().optional() });
export const POST = route(async (req, { params }) => {
  const { id, action } = await params;
  const a = ACTIONS[action as keyof typeof ACTIONS];
  if (!a || !/^[0-9a-f-]{36}$/i.test(id)) throw new AppError('NOT_FOUND');
  const u = await authed('partner');
  const b = body.parse(await json(req).catch(() => ({})));
  return { booking: await partnerAct({ bookingId: id, userId: u.id, action: a, locale: localeOf(req), ...b }) };
}, { write: true });
