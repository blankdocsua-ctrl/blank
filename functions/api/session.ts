import { verifySession } from "../_lib/auth";
import { json } from "../_lib/http";
import type { Context } from "../_lib/cf";

export const onRequestGet = async ({ request, env }: Context): Promise<Response> => {
  const authorized = await verifySession(request, env.ADMIN_SESSION_SECRET ?? "");
  if (!authorized) return json({ ok: false }, 401);
  return json({ ok: true }, 200);
};
