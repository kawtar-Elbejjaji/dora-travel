import { z } from 'zod';
import { route, localeOf } from '@/lib/api';
import { searchExperiences } from '@/server/catalog';

const num = z.coerce.number().finite();
const schema = z.object({
  q: z.string().max(100).optional(), category: z.string().max(50).optional(), destination: z.string().max(50).optional(),
  maxPrice: num.nonnegative().optional(), maxDuration: num.int().positive().optional(), language: z.enum(['fr', 'en', 'ar', 'de']).optional(),
  lat: num.min(-90).max(90).optional(), lng: num.min(-180).max(180).optional(), radiusKm: num.positive().max(500).optional(),
  sort: z.enum(['relevance', 'price_asc', 'price_desc', 'duration_asc', 'distance']).optional(),
  page: num.int().positive().max(1000).optional(), pageSize: num.int().positive().max(50).optional()
});
export const GET = route(async (req) => {
  const p = schema.parse(Object.fromEntries(new URL(req.url).searchParams));
  return searchExperiences({ ...p, maxPriceMinor: p.maxPrice != null ? Math.round(p.maxPrice * 100) : undefined }, localeOf(req));
});
