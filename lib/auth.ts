import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({
  connectionString: connectionString || "postgres://placeholder:placeholder@localhost:5432/placeholder",
  ssl: connectionString ? { rejectUnauthorized: false } : undefined,
  max: 5,
});

let schemaReady: Promise<void> | undefined;
export async function ensureAuthSchema() {
  if (!connectionString) throw new Error("Brak DATABASE_URL. Podłącz bazę Neon do projektu Vercel.");
  schemaReady ??= (async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS "user" (
      "id" text PRIMARY KEY, "name" text NOT NULL, "email" text NOT NULL UNIQUE,
      "emailVerified" boolean NOT NULL DEFAULT false, "image" text,
      "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
      "role" text DEFAULT 'user', "banned" boolean DEFAULT false, "banReason" text, "banExpires" timestamptz
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS "session" (
      "id" text PRIMARY KEY, "expiresAt" timestamptz NOT NULL, "token" text NOT NULL UNIQUE,
      "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL,
      "ipAddress" text, "userAgent" text, "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
    )`);
    // Keep the schema compatible with Better Auth's admin plugin on existing databases.
    await pool.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "impersonatedBy" text`);
    await pool.query(`CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session"("userId")`);
    await pool.query(`CREATE TABLE IF NOT EXISTS "account" (
      "id" text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "accessToken" text, "refreshToken" text, "idToken" text,
      "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz,
      "scope" text, "password" text, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL
    )`);
    await pool.query(`CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account"("userId")`);
    await pool.query(`CREATE TABLE IF NOT EXISTS "verification" (
      "id" text PRIMARY KEY, "identifier" text NOT NULL, "value" text NOT NULL,
      "expiresAt" timestamptz NOT NULL, "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
    )`);
    await pool.query(`CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification"("identifier")`);
  })().catch((error) => { schemaReady = undefined; throw error; });
  return schemaReady;
}

export const auth = betterAuth({
  appName: "CookForever",
  baseURL: process.env.BETTER_AUTH_URL || "https://cookforever-pl.vercel.app",
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            role: user.email.toLowerCase() === "bartoszekyt79@gmail.com" ? "admin" : "user",
          },
        }),
      },
    },
  },
  plugins: [admin(), expo()],
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
  trustedOrigins: [
    "https://cookforever-pl.vercel.app",
    "https://cookforever-pl-git-main-tytasp74-2123.vercel.app",
    "cookforever://",
    "cookforever://*",
  ],
});
