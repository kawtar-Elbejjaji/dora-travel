import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: { environment: 'node', fileParallelism: false, testTimeout: 20000, env: { DATABASE_URL: process.env.DATABASE_URL_TEST ?? 'postgres://dora:dora_dev_only@localhost:5432/dora_test' } }
});
