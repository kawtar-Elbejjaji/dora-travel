import { route, localeOf, authed } from '@/lib/api';
import { listTravelerBookings } from '@/server/bookings';
export const GET = route(async (req) => ({ bookings: await listTravelerBookings((await authed('traveler')).id, localeOf(req)) }));
