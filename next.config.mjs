import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const csp = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com",
  "font-src 'self' https://fonts.gstatic.com",
  "worker-src 'self' blob:",
  "script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "connect-src 'self' https://maps.googleapis.com https://*.googleapis.com",
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"
].join('; ');
export default {
  poweredByHeader: false,
  webpack(config) { config.resolve.alias['@'] = path.join(root, 'src'); return config; },
  serverExternalPackages: ['pg', '@node-rs/argon2'],
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' }
    ]}];
  }
};
