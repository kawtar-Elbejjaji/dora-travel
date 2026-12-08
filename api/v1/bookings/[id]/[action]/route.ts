import { route, localeOf, authed } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { travelerAct } from '@/server/bookings';
const ACTIONS = { cancel: 'traveler_cancel', 'accept-counterproposal': 'traveler_accept_counter', 'decline-counterproposal': 'traveler_decline_counter' } as const;
export const POST = route(async (req, { params }) => {
  const { id, action } = await params;
  const a = ACTIONS[action as keyof typeof ACTIONS];
  if (!a || !/^[0-9a-f-]{36}$/i.test(id)) throw new AppError('NOT_FOUND');
  return { booking: await travelerAct({ bookingId: id, userId: (await authed('traveler')).id, action: a, locale: localeOf(req) }) };
}, { write: true });
