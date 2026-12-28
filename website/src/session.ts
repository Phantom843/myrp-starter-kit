import { createContext, useContext } from "react";
import type { Player, Status } from "../shared/api.ts";

export interface Session {
  player: Player | null;
  setPlayer: (player: Player | null) => void;
  status: Status | null;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession outside of SessionContext");
  return session;
}
