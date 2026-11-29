"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Props = {
  onSuccess: () => void;
  checking: boolean;
};

export function LoginPanel({ onSuccess, checking }: Props) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError("");
    setAttemptsLeft(null);
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
        attemptsLeft?: number;
        retryAfter?: number;
      };
      if (response.ok) {
        setPassword("");
        onSuccess();
        return;
      }
      if (response.status === 429) {
        const minutes = Math.max(1, Math.ceil((payload.retryAfter ?? 600) / 60));
        setError(`Забагато спроб. Наступна спроба через ~${minutes} хв.`);
      } else {
        setError(payload.message || "Не вдалося увійти.");
        if (typeof payload.attemptsLeft === "number") setAttemptsLeft(payload.attemptsLeft);
      }
    } catch {
      setError("Немає зв'язку з API. Локально запустіть npm run dev:admin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-login-top">
          <div className="admin-login-brand">
            <span className="admin-brand-mark" aria-hidden="true">Б</span>
            <div>
              <p className="admin-eyebrow">Бланк · Аналітика</p>
              <p className="admin-login-owner">Панель власника</p>
            </div>
          </div>
          <ThemeToggle
            label="Змінити тему оформлення"
            toDark="Темна тема"
            toLight="Світла тема"
            className="admin-theme-toggle"
          />
        </div>
        <div className="admin-login-lock" aria-hidden="true">
          <LockKeyhole />
          <span />
        </div>
        <h1 id="admin-login-title">Вхід до статистики</h1>
        <p className="admin-login-lead">
          Перегляди, візити, країни й популярні сторінки. Лише для власника.
        </p>

        <form onSubmit={submit} className="admin-login-form">
          <label htmlFor="admin-password">Пароль</label>
          <div className="admin-password-field">
            <input
              id="admin-password"
              type={visible ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="••••••••••"
              required
              disabled={busy}
            />
            <button
              type="button"
              className="admin-icon-button"
              onClick={() => setVisible((value) => !value)}
              aria-label={visible ? "Сховати пароль" : "Показати пароль"}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error ? (
            <p className="admin-form-error" role="alert">
              {error}
              {attemptsLeft !== null && attemptsLeft > 0 ? ` Залишилось спроб: ${attemptsLeft}.` : null}
            </p>
          ) : null}
          <button type="submit" className="admin-primary-button" disabled={busy || !password}>
            {busy ? <LoaderCircle className="admin-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
            {busy ? "Перевіряємо…" : "Увійти"}
          </button>
        </form>

        <p className="admin-login-note">
          <ShieldCheck aria-hidden="true" />
          {checking ? "Перевіряємо сесію…" : "Знеособлена статистика. Без cookie аналітики."}
        </p>
        <p className="admin-login-privacy">
          Документи й введені дані не залишають браузер. Для статистики відвідувань використовується
          знеособлена аналітика без cookie.
        </p>
      </section>
      <aside className="admin-login-aside" aria-hidden="true">
        <div className="admin-login-orbit admin-login-orbit-a" />
        <div className="admin-login-orbit admin-login-orbit-b" />
        <div className="admin-login-grid" />
        <p>BLANK<br />ANALYTICS</p>
        <span>приватно · локально · без реклами</span>
      </aside>
    </main>
  );
}
