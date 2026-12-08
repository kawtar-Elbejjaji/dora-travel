import { NextResponse, type NextRequest } from 'next/server';

const LOCALES = ['fr', 'en', 'ar', 'de'];
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  const pref = (req.headers.get('accept-language') ?? '').slice(0, 2).toLowerCase();
  const l = LOCALES.includes(pref) ? pref : 'fr';
  const url = req.nextUrl.clone();
  url.pathname = `/${l}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
