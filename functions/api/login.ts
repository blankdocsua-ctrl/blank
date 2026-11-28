import { createSession, passwordMatches, sessionCookie } from "../_lib/auth";
import { json, readJson, sameOrigin } from "../_lib/http";
import { checkLoginLimit, clearFailures, recordFailure } from "../_lib/rate-limit";
import type { Context } from "../_lib/cf";

export const onRequestPost = async (context: Context): Promise<Response> => {
  const { request, env } = context;
  if (!sameOrigin(request)) return json({ error: "origin", message: "Запит з іншого джерела відхилено." }, 403);

  const password = env.ADMIN_PASSWORD;
  const secret = env.ADMIN_SESSION_SECRET;
  if (!password || !secret) {
    return json(
      { error: "not_configured", message: "Вхід не налаштований: додайте ADMIN_PASSWORD і ADMIN_SESSION_SECRET." },
      503,
    );
  }

  const limit = await checkLoginLimit(request, secret);
  if (limit.limited) {
    return json(
      { error: "rate_limited", message: "Забагато спроб. Спробуйте знову через 10 хвилин.", retryAfter: limit.retryAfter },
      429,
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  const body = await readJson(request);
  const supplied = typeof body?.password === "string" ? body.password : "";
  if (!supplied) {
    return json({ error: "password_required", message: "Введіть пароль." }, 400);
  }

  if (!(await passwordMatches(supplied, password))) {
    const failures = recordFailure(limit.key);
    const attemptsLeft = Math.max(0, 5 - failures);
    return json(
      { error: "invalid_password", message: "Невірний пароль.", attemptsLeft },
      401,
    );
  }

  clearFailures(limit.key);
  const token = await createSession(secret);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(token) });
};

