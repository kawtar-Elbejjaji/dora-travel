import { route, localeOf } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { getExperience } from '@/server/catalog';
export const GET = route(async (req, { params }) => {
  const x = await getExperience((await params).id, localeOf(req));
  if (!x) throw new AppError('NOT_FOUND');
  return x;
});
