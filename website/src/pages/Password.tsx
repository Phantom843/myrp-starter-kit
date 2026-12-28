import { useState } from "react";
import type { FormEvent } from "react";
import { isValidNewPassword, PASSWORD_MAX } from "../../shared/api.ts";
import { api, ApiError } from "../api.ts";
import { Field, PageTitle } from "../components.tsx";
import { useTitle } from "../hooks.ts";
import { useSession } from "../session.ts";
import { errorKey, useText } from "../lang/index.ts";
import type { ErrorKey } from "../lang/index.ts";

const EMPTY = { current: "", next: "", repeat: "" };
type Errors = Partial<Record<keyof typeof EMPTY | "form", ErrorKey>>;

export function Password() {
  const t = useText();
  useTitle(t.nav.password);
  const { player, setPlayer } = useSession();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const textOf = (key?: ErrorKey) => key && t.errors[key];
  const bind = (name: keyof typeof EMPTY) => ({
    name, type: "password", maxLength: PASSWORD_MAX, value: values[name], error: textOf(errors[name]),
    onChange: (e: { target: { value: string } }) => {
      setValues({ ...values, [name]: e.target.value });
      setErrors({ ...errors, [name]: undefined, form: undefined });
      setDone(false);
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (!values.current) found.current = "empty_current";
    if (!isValidNewPassword(values.next)) found.next = "bad_new";
    else if (values.next === values.current) found.next = "same_new";
    if (values.repeat !== values.next) found.repeat = "mismatch";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await api.changePassword(values.current, values.next);
      setValues(EMPTY);
      setDone(true);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      if (code === "unauthorized") return setPlayer(null);
      setErrors(code === "wrong_password" ? { current: errorKey(e) } : { form: errorKey(e) });
    }
    setBusy(false);
  }

  return (
    <>
      <PageTitle>{t.password.title}</PageTitle>
      <form className="password" onSubmit={submit} noValidate>
        <input type="text" name="username" autoComplete="username" value={player?.username ?? ""} readOnly hidden />
        <Field label={t.password.current} autoComplete="current-password" {...bind("current")} />
        <Field label={t.password.next} autoComplete="new-password" hint={t.password.hint} {...bind("next")} />
        <Field label={t.password.repeat} autoComplete="new-password" {...bind("repeat")} />
        <p className="message bad" role="alert">{textOf(errors.form)}</p>
        <button className="btn main" disabled={busy}>{busy ? t.password.busy : t.password.submit}</button>
        <p className="message good" role="status">{done && t.password.done}</p>
      </form>
    </>
  );
}
