import { useCallback, useEffect, useState } from "react";
import { ApiError } from "./api.ts";
import { useSession } from "./session.ts";

type Loaded<T> = { data?: T; error?: unknown };

/** Loads data when the page opens. An expired session returns the player to the login page. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>) {
  const { setPlayer } = useSession();
  const [state, setState] = useState<Loaded<T>>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ data }); },
      error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.code === "unauthorized") setPlayer(null);
        else setState({ error });
      },
    );
    return () => controller.abort();
  }, [load, attempt, setPlayer]);

  const retry = useCallback(() => { setState({}); setAttempt(n => n + 1); }, []);
  return { ...state, retry };
}

export function useTitle(title: string) {
  useEffect(() => { document.title = `${title} | MyRP`; }, [title]);
}
