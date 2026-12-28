import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { courierRank } from "../../shared/api.ts";
import type { Player } from "../../shared/api.ts";
import { api, ApiError } from "../api.ts";
import { useTitle } from "../hooks.ts";
import { useSession } from "../session.ts";
import { errorKey, useText } from "../lang/index.ts";
import type { ErrorKey } from "../lang/index.ts";

const ITEM_IMAGES = ["medkit", "armour", "materials", "pizza", "lockpick"];

export function Profile() {
  const { player } = useSession();
  const t = useText();
  useTitle(t.nav.profile);
  if (!player) return null;
  const { faction, ban } = player;

  return (
    <>
      {ban && (
        <section className="ban" role="alert">
          <h2>{t.profile.banned}</h2>
          <p>{t.profile.banReason(ban.reason, ban.admin, ban.time)}</p>
        </section>
      )}
      <section className="hero">
        <h1 className="name plate">{player.username}</h1>
        <p className="faction" data-faction={faction.id}>
          {t.factions[faction.id] ?? t.factions[0]}{faction.id > 0 && `, ${t.profile.rank(faction.rank)}`}
        </p>
        <dl>
          <div><dt>{t.profile.cash}</dt><dd className="cash">{t.money(player.money)}</dd></div>
          <div><dt>{t.profile.donate}</dt><dd>{t.profile.coins(player.donate)}</dd></div>
        </dl>
        <Refresh />
      </section>
      <Inventory items={player.items} />
      <CourierCard courier={player.courier} />
    </>
  );
}

function Refresh() {
  const t = useText();
  const { setPlayer } = useSession();
  const [result, setResult] = useState<ErrorKey | "ok">();
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setBusy(true);
    setResult(undefined);
    try {
      setPlayer(await api.me());
      setResult("ok");
    } catch (e) {
      if (e instanceof ApiError && e.code === "unauthorized") return setPlayer(null);
      setResult(errorKey(e));
    }
    setBusy(false);
  }, [setPlayer]);

  return (
    <p className="refresh">
      <button className="btn" onClick={refresh} disabled={busy}>{busy ? t.profile.refreshing : t.profile.refresh}</button>
      <span role="status">{result && (result === "ok" ? t.profile.refreshed : t.errors[result])}</span>
    </p>
  );
}

function Inventory({ items }: { items: Player["items"] }) {
  const t = useText();
  const total = items.reduce((sum, n) => sum + n, 0);
  return (
    <section>
      <h2>{t.profile.inventory} <small>{t.profile.things(total)}</small></h2>
      <ul className="items">
        {t.items.map(([name, about], i) => {
          const amount = items[i] ?? 0;
          return (
            <li key={i} className={amount ? "item" : "item none"}>
              <div className="item-pic"><img src={`${import.meta.env.BASE_URL}img/${ITEM_IMAGES[i]}.png`} alt="" loading="lazy" /></div>
              <h3>{name}</h3>
              <p>{about}</p>
              <b>{amount ? t.profile.pieces(amount) : t.profile.none}</b>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CourierCard({ courier }: { courier: Player["courier"] }) {
  const t = useText();
  const { rank, isMax, step, progress } = courierRank(courier.done);
  return (
    <section>
      <h2>{t.profile.job}</h2>
      <div className="courier">
        <img src={`${import.meta.env.BASE_URL}img/parcel${rank < 3 ? 1 : rank < 5 ? 2 : 3}.png`} alt="" width="220" height="220" />
        <div>
          <p className="rank">{t.profile.jobRank(rank)}</p>
          <div className="parcels" role="img" aria-label={isMax ? t.profile.topRank : t.profile.progress(progress, step)}>
            {Array.from({ length: step }, (_, i) => <i key={i} className={i < progress ? "on" : ""} style={{ "--i": i } as CSSProperties} />)}
          </div>
          <p>
            {isMax ? t.profile.topRankPay : t.profile.nextRank(step - progress, rank + 1, rank * 10)}
          </p>
        </div>
        <dl>
          <div><dt>{t.profile.delivered}</dt><dd>{t.num(courier.done)}</dd></div>
          <div><dt>{t.profile.earned}</dt><dd>{t.money(courier.earned)}</dd></div>
          <div><dt>{t.profile.place}</dt><dd>{courier.place ? <Link to="/couriers">{t.num(courier.place)}</Link> : t.profile.noPlace}</dd></div>
        </dl>
      </div>
    </section>
  );
}
