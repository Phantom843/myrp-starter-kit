import { useId, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { NavLink } from "react-router";
import type { Player } from "../shared/api.ts";
import { api } from "./api.ts";
import { useSession } from "./session.ts";
import { errorKey, LANGS, useLang, useText } from "./lang/index.ts";
import type { Lang } from "./lang/index.ts";

export function Layout({ player, children }: { player: Player; children: ReactNode }) {
  const t = useText();
  const { setPlayer } = useSession();
  const [error, setError] = useState<unknown>();

  async function logout() {
    try {
      await api.logout();
      setPlayer(null);
    } catch (e) {
      setError(e);
    }
  }

  return (
    <>
      <header className="top">
        <span className="brand plate">MyRP</span>
        <nav aria-label={t.sections}>
          <NavLink to="/" end>{t.nav.profile}</NavLink>
          <NavLink to="/couriers">{t.nav.couriers}</NavLink>
          {player.isAdmin && <NavLink to="/log">{t.nav.log}</NavLink>}
          <NavLink to="/password">{t.nav.password}</NavLink>
        </nav>
        <Online />
        <LangSwitch />
        <button className="link" onClick={logout}>{t.logout}</button>
      </header>
      {error !== undefined && <p className="message bad" role="alert">{t.errors[errorKey(error)]}</p>}
      <main>{children}</main>
    </>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  const t = useText();
  return (
    <select className="lang" aria-label={t.language} value={lang} onChange={e => setLang(e.target.value as Lang)}>
      {LANGS.map(({ code, short, name }) => <option key={code} value={code} lang={code} aria-label={name}>{short}</option>)}
    </select>
  );
}

export function Online() {
  const t = useText();
  const { status } = useSession();
  if (!status) return null;
  return (
    <span className={status.game ? "online" : "online off"}>
      {status.game ? t.online(status.game.players, status.game.maxPlayers) : t.serverOff}
    </span>
  );
}

export function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useText();
  return (
    <div className="failure" role="alert">
      <p>{t.errors[errorKey(error)]}</p>
      <button className="btn" onClick={retry}>{t.retry}</button>
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="title plate">{children}</h1>;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, type, ...input }: FieldProps) {
  const t = useText();
  const id = useId();
  const [visible, setVisible] = useState(false);
  const note = error ?? hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={error ? "input bad" : "input"}>
        <input id={id} type={type === "password" && visible ? "text" : type} aria-invalid={error ? true : undefined}
          aria-describedby={note ? id + "n" : undefined} {...input} />
        {type === "password" && (
          <button type="button" className="link" aria-pressed={visible} aria-label={`${t.show}: ${label.toLowerCase()}`} onClick={() => setVisible(!visible)}>
            {visible ? t.hide : t.show}
          </button>
        )}
      </div>
      {note && <p id={id + "n"} className={error ? "bad" : "dim"}>{note}</p>}
    </div>
  );
}
