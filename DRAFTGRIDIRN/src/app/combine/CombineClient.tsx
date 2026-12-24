"use client";

import { useEffect, useState } from "react";
import ShareButton from "@/components/ui/ShareButton";
import { check, DRILLS, drillsFor, middle, PICK_GROUPS, resultsFor, type CheckPosition, type Drill, type PastResult, type PastRow } from "@/lib/combine-check";
import YEARS from "@/lib/combine-history/years.json";
import { GROUP_NAMES } from "@/lib/percentiles";
import { DRAFT_YEAR } from "@/lib/site";
import styles from "./combine.module.css";

const POSITIONS: CheckPosition[] = ["QB", "RB", "WR", "TE", "OT", "IOL", "EDGE", "DL", "LB", "CB", "S"];
const TIED_SHOWN = 6;
const START = { position: "WR" as CheckPosition, drill: DRILLS[0], value: 4.42 };

const load = async (position: CheckPosition) =>
  (await import(`@/lib/combine-history/${position}.json`)).default as unknown as PastRow[];

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const round = (value: number, { step }: Drill) => Number((Math.round(value / step) * step).toFixed(2));
const pickText = (pick: number) => (pick ? `picked #${pick}` : "not drafted");

/** The whole range of past results, with a little room on both sides. */
function rangeOf(results: PastResult[], drill: Drill) {
  const values = results.map((r) => r.value);
  return [round(Math.min(...values) - drill.bin, drill), round(Math.max(...values) + drill.bin, drill)];
}

function People({ title, list, drill }: { title: string; list: PastResult[]; drill: Drill }) {
  return (
    <div>
      <h2>{title}</h2>
      <ul className={styles.people}>
        {list.map((r) => (
          <li key={`${r.name}${r.year}`}><b>{r.name}</b> <span>{drill.format(r.value)} in {r.year}, {pickText(r.pick)}</span></li>
        ))}
      </ul>
    </div>
  );
}

export default function CombineClient({ receivers, waiting }: { receivers: PastRow[]; waiting: boolean }) {
  const [rows, setRows] = useState(receivers);
  const [position, setPosition] = useState(START.position);
  const [drill, setDrill] = useState(START.drill);
  const [value, setValue] = useState(START.value);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  /** Shows another position or drill. Without a value it starts at the usual first-round result. */
  async function show(next: CheckPosition, wanted: Drill, at?: number) {
    try {
      const past = next === position ? rows : await load(next);
      const drills = drillsFor(past);
      const use = drills.includes(wanted) ? wanted : drills[0];
      const results = resultsFor(past, use);
      const [min, max] = rangeOf(results, use);
      const typical = middle(results.filter((r) => r.pick >= 1 && r.pick <= 32).map((r) => r.value));
      setRows(past);
      setPosition(next);
      setDrill(use);
      setValue(at !== undefined && use === wanted ? Math.min(max, Math.max(min, round(at, use))) : round(typical, use));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  // The address holds the question, so it can be sent to someone.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const linked = POSITIONS.find((p) => p === query.get("position"));
    const wanted = DRILLS.find((d) => d.key === query.get("drill"));
    const at = Number(query.get("result"));
    (linked && wanted && at > 0 ? show(linked, wanted, at) : Promise.resolve()).then(() => setReady(true));
    // Only the address the page was opened with counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    // Browsers limit how often the address may change, and a slider changes it all the time.
    const timer = setTimeout(() => {
      window.history.replaceState(null, "", `/combine?position=${position}&drill=${drill.key}&result=${value}`);
    }, 300);
    return () => clearTimeout(timer);
  }, [ready, position, drill, value]);

  const results = resultsFor(rows, drill);
  const [min, max] = rangeOf(results, drill);
  const { beaten, verdict, tied, best } = check(results, drill, value);
  const group = GROUP_NAMES[position];
  const nudge = (by: number) => setValue(Math.min(max, Math.max(min, round(value + by, drill))));

  const count = Math.ceil((max - min) / drill.bin + 0.001);
  const binOf = (v: number) => Math.min(count - 1, Math.floor((v - min) / drill.bin + 0.001));
  const bins = Array.from({ length: count }, () => 0);
  results.forEach((r) => { bins[binOf(r.value)]++; });
  const tallest = Math.max(...bins);
  const mine = binOf(value);

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Is that a good {drill.name}?</h1>
        <p>
          Compare any result with every NFL combine since {YEARS.first}.
          {waiting && ` The ${DRAFT_YEAR} results show up on player pages after the combine.`}
        </p>
      </div>

      <div className={styles.pickers}>
        <label>
          Position
          <select value={position} onChange={(e) => show(e.target.value as CheckPosition, drill)}>
            {POSITIONS.map((p) => <option key={p} value={p}>{capital(GROUP_NAMES[p])}</option>)}
          </select>
        </label>
        <label>
          Drill
          <select value={drill.key} onChange={(e) => show(position, DRILLS.find((d) => d.key === e.target.value)!)}>
            {drillsFor(rows).map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
        </label>
      </div>
      {failed && <p role="alert" className={styles.failed}>Those results didn&apos;t load. Check your connection and try again.</p>}

      <div className={styles.answer}>
        <div className={styles.value}>
          <button type="button" onClick={() => nudge(-drill.step)} aria-label={`Lower than ${drill.format(value)}`}>−</button>
          <output>{drill.format(value)}</output>
          <button type="button" onClick={() => nudge(drill.step)} aria-label={`Higher than ${drill.format(value)}`}>+</button>
        </div>
        <div aria-live="polite">
          <p className={styles.verdict}>{verdict}</p>
          <p>Better than {beaten}% of the {results.length.toLocaleString("en-US")} {group} who did it.</p>
        </div>
      </div>

      {/* The better results are always on the right, so times run from high to low. */}
      <div className={styles.chart}>
        <div className={styles.bars} style={{ flexDirection: drill.timed ? "row-reverse" : "row" }} aria-hidden="true">
          {bins.map((n, i) => {
            const worse = drill.timed ? i > mine : i < mine;
            const from = min + i * drill.bin;
            return (
              <div key={i} title={`${n} around ${drill.format(round(from + drill.bin / 2, drill))}`} className={i === mine ? styles.mine : worse ? styles.beaten : undefined}>
                <i style={{ height: n ? `max(3px, ${(n / tallest) * 100}%)` : 0 }} />
              </div>
            );
          })}
        </div>
        <input
          type="range"
          dir={drill.timed ? "rtl" : "ltr"}
          min={min}
          max={max}
          step={drill.step}
          value={value}
          onChange={(e) => setValue(round(Number(e.target.value), drill))}
          aria-label={drill.label}
          aria-valuetext={drill.format(value)}
        />
        <p className={styles.ends}><span>{drill.worst}</span><span>Each bar shows how many {group} had that result. The lit ones did worse.</span><span>{drill.best}</span></p>
      </div>

      <section>
        <h2>Usual result by draft spot</h2>
        <dl className={styles.groups}>
          {PICK_GROUPS.map(({ label, from, to }) => {
            const values = results.filter((r) => r.pick >= from && r.pick <= to).map((r) => r.value);
            return values.length >= 8 && (
              <div key={label}><dt>{label}</dt><dd>{drill.format(round(middle(values), drill))}</dd></div>
            );
          })}
        </dl>
      </section>

      <section className={styles.lists}>
        {tied.length > 0
          ? <People title={`Also ${drill.verb} ${drill.format(value)}`} list={tied.slice(0, TIED_SHOWN)} drill={drill} />
          : <div><h2>Also {drill.verb} {drill.format(value)}</h2><p>None of the {group} in this list.</p></div>}
        <People title={`Best by ${group}`} list={best} drill={drill} />
      </section>

      <p className={styles.note}>
        Results from nflverse, {YEARS.first} to {YEARS.through}. 2021 is left out because there was no combine that year. Older lists
        don&apos;t split edge rushers from other linemen and linebackers, so we split those by weight.
      </p>
      <ShareButton title="Is that a good 40? | Draft Gridiron" className={styles.share} />
    </div>
  );
}
