import { clearedSessionCookie } from "../_lib/auth";
import { json } from "../_lib/http";

export const onRequestPost = async (): Promise<Response> => {
  return json({ ok: true }, 200, { "Set-Cookie": clearedSessionCookie() });
};

