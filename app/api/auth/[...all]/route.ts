import { auth, ensureAuthSchema } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

async function withDatabase(handler: (request: Request) => Promise<Response>, request: Request) {
  try {
    await ensureAuthSchema();
    return await handler(request);
  } catch (error) {
    console.error("CookForever auth database error:", error);
    return Response.json(
      { error: "Usługa kont jest chwilowo niedostępna. Baza danych nie jest jeszcze poprawnie podłączona." },
      { status: 503 }
    );
  }
}

export const GET = (request: Request) => withDatabase(handlers.GET, request);
export const POST = (request: Request) => withDatabase(handlers.POST, request);
