import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api.ts";
import { Field, LangSwitch, Online } from "../components.tsx";
import { useTitle } from "../hooks.ts";
import { useSession } from "../session.ts";
import { errorKey, useText } from "../lang/index.ts";
import type { ErrorKey } from "../lang/index.ts";

export function Login() {
  const t = useText();
  useTitle(t.login.page);
  const { status, setPlayer } = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey>();

  async function login(name: string, pass: string) {
    if (!name.trim() || !pass) return setError("empty_login");
    setBusy(true);
    setError(undefined);
    try {
      setPlayer(await api.login(name, pass));
    } catch (e) {
      setError(errorKey(e));
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void login(username, password);
  }

  return (
    <main className="login">
      <div className="login-box">
        <div className="login-top"><span className="brand plate">MyRP</span><Online /><LangSwitch /></div>
        <h1>{t.login.title}</h1>
        <p className="dim">{t.login.hint}</p>
        <form onSubmit={submit} noValidate>
          <Field label={t.login.username} name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={24}
            value={username} onChange={e => setUsername(e.target.value)} />
          <Field label={t.login.password} name="password" type="password" autoComplete="current-password" maxLength={64}
            value={password} onChange={e => setPassword(e.target.value)} />
          <p className="message bad" role="alert">{error && t.errors[error]}</p>
          <button className="btn main" disabled={busy}>{busy ? t.login.busy : t.login.submit}</button>
          {status?.demo && (
            <button type="button" className="btn" disabled={busy} onClick={() => login("Phantom", "demo1234")}>{t.login.demo}</button>
          )}
        </form>
        <p className="dim">{t.login.noAccount}</p>
      </div>
      <div className="login-art" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}img/skin.png`} alt="" width="834" height="942" /></div>
    </main>
  );
}
