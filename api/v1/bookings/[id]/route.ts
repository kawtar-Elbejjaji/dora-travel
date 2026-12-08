import { route, localeOf, authed } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { getTravelerBooking } from '@/server/bookings';
export const GET = route(async (req, { params }) => {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new AppError('NOT_FOUND');
  const r = await getTravelerBooking((await authed('traveler')).id, id, localeOf(req));
  if (!r) throw new AppError('NOT_FOUND');
  return r;
});
