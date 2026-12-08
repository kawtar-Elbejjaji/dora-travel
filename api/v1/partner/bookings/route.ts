import { route, localeOf, authed } from '@/lib/api';
import { listPartnerBookings } from '@/server/bookings';
export const GET = route(async (req) => ({ bookings: await listPartnerBookings((await authed('partner')).id, localeOf(req)) }));
