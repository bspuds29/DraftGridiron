"use client";

import { useEffect, useState } from "react";
import { TeamLogo } from "@/components/ui/Logos";
import ShareButton from "@/components/ui/ShareButton";
import { getMyTeam } from "@/hooks/useMyTeam";
import { DRAFT_PICKS, FUTURE_PICKS, futurePickValue, ORDER_UPDATED, pickValue, pickWorth } from "@/lib/pick-values";
import { DRAFT_YEAR } from "@/lib/site";
import { splitTeamName, TEAM_NAMES, TEAMS } from "@/lib/teams";
import { formatDay } from "@/lib/utils";
import styles from "./trade.module.css";

/** A trade this close to even is called fair. 7 in 10 real ones were. */
const FAIR = 0.9;

interface Asset {
  /** The pick number, or a later pick's id such as "MIA-2028-1". */
  id: string;
  label: string;
  detail: string;
  value: number;
  later: boolean;
}

interface Side { team: string; ids: string[] }

const nickname = (abbr: string) => splitTeamName(TEAM_NAMES[abbr])[1];
const points = (value: number) => (value < 10 ? value.toFixed(1).replace(".0", "") : Math.round(value).toLocaleString("en-US"));
const BY_NAME = [...TEAMS].sort((a, b) => a.name.localeCompare(b.name));

function assetsOf(team: string): Asset[] {
  return [
    ...DRAFT_PICKS.filter((p) => p.owner === team).map(({ pick, round, via }) => ({
      id: String(pick), label: `#${pick}`, detail: `Round ${round}${via ? `, from the ${nickname(via)}` : ""}`, value: pickValue(pick), later: false,
    })),
    ...FUTURE_PICKS.filter((p) => p.teamAbbr === team).map((p) => ({
      id: p.id, label: `${p.year} round ${p.round}`, detail: p.originalTeam ? `From the ${nickname(p.originalTeam)}` : "", value: futurePickValue(p), later: true,
    })),
  ];
}

const chosen = ({ team, ids }: Side) => assetsOf(team).filter((a) => ids.includes(a.id));
const worth = (assets: Asset[]) => assets.reduce((sum, a) => sum + a.value, 0);
const evenness = (a: number, b: number) => Math.min(a, b) / Math.max(a, b);

/** The pick that brings the trade closest to even, or two picks if no single one makes it fair. */
function evenOut(winner: Side, gap: number, total: number): Asset[] | null {
  const left = assetsOf(winner.team).filter((x) => !winner.ids.includes(x.id));
  const pairs = left.flatMap((x, i) => left.slice(i + 1).map((y) => [x, y]));
  for (const options of [left.map((x) => [x]), pairs]) {
    const best = options.sort((x, y) => Math.abs(worth(x) - gap) - Math.abs(worth(y) - gap))[0];
    if (best && evenness(total - gap + worth(best), total) >= FAIR) return best;
  }
  return null;
}

/** The address holds the whole trade, so it can be sent to someone. */
function fromAddress(): [Side, Side] | null {
  const query = new URLSearchParams(window.location.search);
  const [a, b] = ["a", "b"].map((key) => ({ team: query.get(key) ?? "", ids: (query.get(`${key}sends`) ?? "").split(".").filter(Boolean) }));
  return a.team !== b.team && TEAM_NAMES[a.team] && TEAM_NAMES[b.team] ? [a, b] : null;
}

function Panel({ side, other, onChange }: { side: Side; other: string; onChange: (side: Side) => void }) {
  const { team, ids } = side;
  const assets = assetsOf(team);
  const [open, setOpen] = useState(false);
  const showLater = open || assets.some((a) => a.later && ids.includes(a.id));
  const toggle = (id: string) => onChange({ team, ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  const list = (later: boolean) => (
    <ul className={`${styles.picks} ${later ? styles.later : ""}`}>
      {assets.filter((a) => a.later === later).map((a) => (
        <li key={a.id}>
          <button type="button" aria-pressed={ids.includes(a.id)} onClick={() => toggle(a.id)}>
            <b>{a.label}</b>
            {a.detail && <span>{a.detail}</span>}
            <span>{points(a.value)} points</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section>
      <div className={styles.team}>
        <TeamLogo abbr={team} size={52} />
        <select aria-label="Team" value={team} onChange={(e) => onChange({ team: e.target.value, ids: [] })}>
          {BY_NAME.filter((t) => t.abbr !== other).map((t) => <option key={t.abbr} value={t.abbr}>{t.name}</option>)}
        </select>
      </div>
      <h2>The {nickname(team)} send</h2>
      {list(false)}
      {showLater ? list(true) : <button type="button" onClick={() => setOpen(true)} className={styles.more}>Add picks from later years</button>}
    </section>
  );
}

export default function TradeClient() {
  const first = DRAFT_PICKS[0].owner;
  const [sides, setSides] = useState<[Side, Side]>([
    { team: DRAFT_PICKS.find((p) => p.owner !== first)!.owner, ids: [] },
    { team: first, ids: [] },
  ]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const linked = fromAddress();
    const mine = getMyTeam();
    if (linked) setSides(linked);
    else if (mine) setSides(([a, b]) => [{ team: mine, ids: [] }, mine === b.team ? a : b]);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const query = sides.flatMap(({ team, ids }, i) => [`${"ab"[i]}=${team}`, `${"ab"[i]}sends=${ids.join(".")}`]).join("&");
    window.history.replaceState(null, "", sides.some((s) => s.ids.length) ? `/trade?${query}` : "/trade");
  }, [sides, ready]);

  const [a, b] = sides;
  const [aSends, bSends] = [worth(chosen(a)), worth(chosen(b))];
  const gap = Math.abs(aSends - bSends);
  const started = aSends > 0 || bSends > 0;
  const both = aSends > 0 && bSends > 0;
  const fair = both && evenness(aSends, bSends) >= FAIR;
  const [winner, loser] = aSends < bSends ? [a, b] : [b, a];
  const total = Math.max(aSends, bSends);
  const fix = both && !fair ? evenOut(winner, gap, total) : null;
  const addFix = (assets: Asset[]) => {
    const side = { team: winner.team, ids: [...winner.ids, ...assets.map((x) => x.id)] };
    setSides(winner === a ? [side, b] : [a, side]);
  };

  let verdict = "Who wins the trade?";
  let detail = "Tap the picks each team sends.";
  if (started && !both) {
    verdict = `The ${nickname(winner.team)} send nothing yet`;
    detail = `Add picks worth about ${points(gap)} points, close to pick #${pickWorth(gap)}.`;
  } else if (fair) {
    verdict = "That's a fair trade";
    detail = gap < 0.5 ? "Both sides are worth the same." : `The ${nickname(winner.team)} come out ${points(gap)} ${points(gap) === "1" ? "point" : "points"} ahead.`;
  } else if (both) {
    verdict = `The ${nickname(winner.team)} win`;
    detail = `They get ${points(gap)} points more, about the value of pick #${pickWorth(gap)}.`;
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Trade calculator</h1>
        <p>Pick two teams, then tap the {DRAFT_YEAR} picks each one sends.</p>
      </div>

      <div className={styles.verdict}>
        <div aria-live="polite">
          <p className={styles.answer}>{verdict}</p>
          <p>{detail}</p>
        </div>
        {started && (
          <div className={styles.actions}>
            {fix && (
              <button type="button" onClick={() => addFix(fix)} className={styles.fix}>
                Add their {fix.map((x) => x.label).join(" and ")} to even it out
              </button>
            )}
            <ShareButton title="NFL draft trade | Draft Gridiron" className={styles.button} />
            <button type="button" onClick={() => setSides([{ team: a.team, ids: [] }, { team: b.team, ids: [] }])} className={styles.button}>Clear</button>
          </div>
        )}
        <dl className={styles.totals}>
          {[[a, aSends], [b, bSends]].map(([side, value]) => (
            <div key={(side as Side).team} className={both && side === loser && !fair ? styles.heavy : undefined}>
              <dt>The {nickname((side as Side).team)} send</dt>
              <dd>{points(value as number)}</dd>
              <span aria-hidden="true"><i style={{ width: `${total ? ((value as number) / total) * 100 : 0}%` }} /></span>
            </div>
          ))}
        </dl>
      </div>

      <div className={styles.sides}>
        <Panel key={a.team} side={a} other={b.team} onChange={(side) => setSides([side, b])} />
        <Panel key={b.team} side={b} other={a.team} onChange={(side) => setSides([a, side])} />
      </div>

      <section className={styles.how}>
        <h2>Where the points come from</h2>
        <p>
          They are from Rich Hill&apos;s chart, where the first pick is worth 1,000 points. We tried six charts on the 521 trades of
          only picks that NFL teams have made since 2006, using data from nflverse, and this one came closest: 7 in 10 trades were within 10% of
          even, which is what we call fair here.
        </p>
        <p>
          A later year&apos;s pick counts as the middle of its round, and half as much for each year of waiting. Teams have paid about
          half for next year&apos;s picks. A team that wants a quarterback may pay far more than any chart says.
        </p>
        <p>Picks if the season ended today, updated {formatDay(ORDER_UPDATED)}. Extra picks the NFL awards in March are not included.</p>
      </section>
    </div>
  );
}
