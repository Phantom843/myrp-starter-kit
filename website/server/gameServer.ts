import { createSocket } from "node:dgram";
import { isIPv4 } from "node:net";
import { lookup } from "node:dns/promises";
import type { Status } from "../shared/api.ts";

type Game = Status["game"];

/** Asks the SA-MP server for its player count (the same UDP query the game's server list uses). */
export async function queryGame(host: string, port: number, timeoutMs = 1000): Promise<Game> {
  const address = isIPv4(host) ? host : (await lookup(host, 4)).address;
  const request = Buffer.concat([
    Buffer.from("SAMP"), Buffer.from(address.split(".").map(Number)), Buffer.from([port & 255, port >> 8]), Buffer.from("i"),
  ]);
  return new Promise(resolve => {
    const socket = createSocket("udp4");
    const finish = (game: Game) => { clearTimeout(timer); socket.close(); resolve(game); };
    const timer = setTimeout(finish, timeoutMs, null);
    socket.once("error", () => finish(null));
    socket.once("message", answer => finish(
      // 11 bytes of header, 1 byte "has a password", then two 16-bit numbers
      answer.length < 16 ? null : { players: answer.readUInt16LE(12), maxPlayers: answer.readUInt16LE(14) }));
    socket.send(request, port, address, error => { if (error) finish(null); });
  });
}

/** One question to the game server in `ttlMs`, however many visitors there are. */
export function cached<T>(load: () => Promise<T>, ttlMs: number) {
  let value: Promise<T> | undefined;
  let loadedAt = 0;
  return () => {
    if (!value || Date.now() - loadedAt > ttlMs) {
      loadedAt = Date.now();
      value = load();
    }
    return value;
  };
}
