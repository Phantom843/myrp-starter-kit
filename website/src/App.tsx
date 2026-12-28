import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { Player, Status } from "../shared/api.ts";
import { api, ApiError } from "./api.ts";
import { Failure, Layout } from "./components.tsx";
import { firstLang, LangContext, saveLang, TEXTS } from "./lang/index.ts";
import type { Lang } from "./lang/index.ts";
import { SessionContext } from "./session.ts";
import { Couriers } from "./pages/Couriers.tsx";
import { Log } from "./pages/Log.tsx";
import { Login } from "./pages/Login.tsx";
import { Password } from "./pages/Password.tsx";
import { Profile } from "./pages/Profile.tsx";

export function App() {
  const [lang, setLang] = useState(firstLang);
  const language = useMemo(() => ({ lang, setLang: (next: Lang) => { saveLang(next); setLang(next); } }), [lang]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <LangContext value={language}><Cabinet loading={TEXTS[lang].loadingCabinet} /></LangContext>;
}

function Cabinet({ loading }: { loading: string }) {
  // undefined: not known yet, null: not logged in
  const [player, setPlayer] = useState<Player | null>();
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<unknown>();

  const start = useCallback(async () => {
    setError(undefined);
    try {
      setPlayer(await api.me());
    } catch (e) {
      if (e instanceof ApiError && e.code === "unauthorized") setPlayer(null);
      else setError(e);
    }
  }, []);

  useEffect(() => {
    void start();
    api.status().then(setStatus, () => {});   // only the "online" plate depends on it
  }, [start]);

  const session = useMemo(() => player === undefined ? null : { player, setPlayer, status }, [player, status]);

  if (error) return <main className="center"><Failure error={error} retry={start} /></main>;
  if (!session) return <main className="center" aria-busy="true"><p className="dim">{loading}</p></main>;

  return (
    <SessionContext value={session}>
      {session.player ? (
        <Layout player={session.player}>
          <Routes>
            <Route path="/" element={<Profile />} />
            <Route path="/couriers" element={<Couriers />} />
            <Route path="/password" element={<Password />} />
            {session.player.isAdmin && <Route path="/log" element={<Log />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      ) : <Login />}
    </SessionContext>
  );
}
