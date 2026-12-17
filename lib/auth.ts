import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  // Keep the module importable during build; requests that need auth fail clearly until Neon is connected.
}

const pool = new Pool({
  connectionString: connectionString || "postgres://placeholder:placeholder@localhost:5432/placeholder",
  ssl: connectionString ? { rejectUnauthorized: false } : undefined,
  max: 5,
});

export const auth = betterAuth({
  appName: "CookForever",
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "user", input: false },
    },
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
  plugins: [admin()],
  session: {
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  trustedOrigins: [
    "https://cookforever-pl.vercel.app",
    "https://cookforever-pl-git-main-tytasp74-2123.vercel.app",
    ...(process.env.NODE_ENV === "development" ? ["http://localhost:3000"] : []),
  ],
});
