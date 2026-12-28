import { useCallback, useEffect, useState } from "react";
import { LOG_ACTIONS } from "../../shared/api.ts";
import type { LogEntry } from "../../shared/api.ts";
import { api } from "../api.ts";
import { Failure, Field, PageTitle } from "../components.tsx";
import { useLoad, useTitle } from "../hooks.ts";
import { errorKey, useText } from "../lang/index.ts";
import type { ErrorKey } from "../lang/index.ts";

export function Log() {
  const t = useText();
  useTitle(t.nav.log);
  const [action, setAction] = useState("");
  const [typed, setTyped] = useState("");
  const name = useDebounced(typed.trim(), 300);

  return (
    <>
      <PageTitle>{t.log.title}</PageTitle>
      <div className="filters">
        <Field label={t.log.search} type="search" maxLength={24} value={typed} onChange={e => setTyped(e.target.value)} />
        <div className="field">
          <label htmlFor="action">{t.log.action}</label>
          <div className="input">
            <select id="action" value={action} onChange={e => setAction(e.target.value)}>
              <option value="">{t.log.all}</option>
              {LOG_ACTIONS.map(key => <option key={key} value={key}>{t.actions[key]}</option>)}
            </select>
          </div>
        </div>
      </div>
      <Entries key={`${action} ${name}`} action={action} name={name} />
    </>
  );
}

/** A new filter makes a new list, so rows of two filters never mix. */
function Entries({ action, name }: { action: string; name: string }) {
  const t = useText();
  const load = useCallback((signal: AbortSignal) => api.adminLog({ action, name }, signal), [action, name]);
  const { data, error, retry } = useLoad(load);
  const [older, setOlder] = useState<LogEntry[]>([]);
  const [more, setMore] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [moreError, setMoreError] = useState<ErrorKey>();

  if (error !== undefined) return <Failure error={error} retry={retry} />;
  if (!data) return <p className="dim">{t.log.loading}</p>;

  const entries = [...data.entries, ...older];
  if (entries.length === 0) {
    return <p className="empty">{action || name ? t.log.nothing : t.log.empty}</p>;
  }

  async function loadMore() {
    setBusy(true);
    setMoreError(undefined);
    try {
      const page = await api.adminLog({ action, name, before: entries.at(-1)!.id });
      setOlder(list => [...list, ...page.entries]);
      setMore(page.hasMore);
    } catch (e) {
      setMoreError(errorKey(e));
    }
    setBusy(false);
  }

  return (
    <>
      <table className="rows log">
        <thead><tr><th>{t.log.time}</th><th>{t.log.admin}</th><th>{t.log.action}</th><th>{t.log.player}</th><th>{t.log.details}</th></tr></thead>
        <tbody>
          {entries.map(entry => (
            <tr key={entry.id}>
              <td data-label={t.log.time}>{t.date(entry.time)}</td>
              <th scope="row">{entry.admin}</th>
              <td data-label={t.log.action} className={entry.action === "ban" || entry.action === "kick" ? "bad" : "good"}>
                {t.actions[entry.action as keyof typeof t.actions] ?? entry.action}
              </td>
              <td data-label={t.log.player}>{entry.target}</td>
              <td data-label={t.log.details}>{entry.details}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="message bad" role="alert">{moreError && t.errors[moreError]}</p>
      {(more ?? data.hasMore) && <button className="btn" onClick={loadMore} disabled={busy}>{busy ? t.log.loadingMore : t.log.more}</button>}
    </>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(setSettled, ms, value);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
