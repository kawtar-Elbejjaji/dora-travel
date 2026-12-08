import { route } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { getSlots, experienceIsPublished } from '@/server/catalog';
export const GET = route(async (_req, { params }) => {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new AppError('NOT_FOUND');
  if (!(await experienceIsPublished(id))) throw new AppError('NOT_FOUND');
  return { timezone: 'Africa/Casablanca', slots: await getSlots(id) };
});
