import { courierRank } from "../../shared/api.ts";
import { api } from "../api.ts";
import { Failure, PageTitle } from "../components.tsx";
import { useLoad, useTitle } from "../hooks.ts";
import { useSession } from "../session.ts";
import { useText } from "../lang/index.ts";

export function Couriers() {
  const t = useText();
  const c = t.couriers;
  useTitle(t.nav.couriers);
  const { player } = useSession();
  const { data, error, retry } = useLoad(api.couriers);
  const place = player?.courier.place;

  return (
    <>
      <PageTitle>{c.title}</PageTitle>
      {error !== undefined ? <Failure error={error} retry={retry} />
        : !data ? <p className="dim">{c.loading}</p>
        : data.length === 0 ? <p className="empty">{c.empty}</p>
        : (
          <table className="rows top-couriers">
            <thead><tr><th>{c.place}</th><th>{c.player}</th><th>{c.faction}</th><th>{c.rank}</th><th>{c.done}</th><th>{c.earned}</th></tr></thead>
            <tbody>
              {data.map((courier, i) => (
                <tr key={courier.username} className={courier.username === player?.username ? "me" : undefined}>
                  <td data-label={c.place}>{i + 1}</td>
                  <th scope="row">{courier.username}</th>
                  <td data-label={c.faction}>{t.factions[courier.factionId] ?? t.factions[0]}</td>
                  <td data-label={c.rank}>{courierRank(courier.done).rank}</td>
                  <td data-label={c.done}>{t.num(courier.done)}</td>
                  <td data-label={c.earned}>{t.money(courier.earned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      {data && place && place > data.length ? <p className="dim">{c.yourPlace(place)}</p> : null}
    </>
  );
}
