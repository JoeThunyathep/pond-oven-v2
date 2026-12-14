import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest(async () => ({
    wrangler: { configPath: "./wrangler.jsonc" },
    miniflare: { bindings: {
      TEST_MIGRATIONS: await readD1Migrations(path.join(import.meta.dirname, "migrations")),
      AUTH_SECRET: "test-secret-test-secret-test-secret-1", TURNSTILE_SECRET: "t", ADMIN_EMAILS: "Boss@example.com",
    } },
  }))],
  // obscenity is CommonJS behind an ESM wrapper; bundle it the way wrangler does
  test: { setupFiles: ["./test/setup.ts"], deps: { optimizer: { ssr: { enabled: true, include: ["obscenity"] } } } },
});
