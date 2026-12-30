#!/usr/bin/env node
/**
 * Refreshes the current draft class from public sources:
 *   1. A consensus big board, averaged from the latest version of each public board.
 *   2. Who has declared and who is going back to school. Returning players come off the board
 *      and go to decisions.json, for the tracker page.
 *   3. Combine results, from nflverse (CC BY 4.0), as soon as they are published.
 *
 *   node scripts/refresh-class.mjs [--year 2027] [--dry-run] [--review file.csv]
 *
 * Boards older than MAX_AGE_DAYS are left out and newer boards count for more.
 * Sites that ask AI crawlers to stay away in robots.txt are never fetched.
 * If too few boards can be read, nothing is written and the last good data stays.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const YEAR = Number(option("--year") ?? 2027);
const CLASS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), `../src/lib/classes/${YEAR}`);
const DRY_RUN = args.includes("--dry-run");
const REVIEW_FILE = option("--review");

// The Big Board explains these rules to visitors: keep src/components/prospect/BoardExplainer.tsx in step.
const MAX_AGE_DAYS = 45;
const HALF_LIFE_DAYS = 21; // a board this old counts half as much as one from today
const MIN_BOARDS = 5;
const MIN_PROSPECTS = 200;
const DAY = 86_400_000;
const AGENTS = ["claude-user", "claudebot", "anthropic-ai", "*"];
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; Claude-User)" };

// ── Fetching ─────────────────────────────────────────────────────────────────

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.text();
}

function parseRobots(text) {
  const groups = [];
  let group = null;
  let readingAgents = false;
  for (const line of text.split("\n")) {
    const match = line.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const key = match[1].toLowerCase();
    if (key === "user-agent") {
      if (!readingAgents) groups.push((group = { agents: [], rules: [] }));
      group.agents.push(match[2].toLowerCase());
      readingAgents = true;
    } else if (key === "allow" || key === "disallow") {
      readingAgents = false;
      if (group && match[2]) group.rules.push({ allow: key === "allow", path: match[2] });
    }
  }
  return groups;
}

function allows(groups, agent, pathname) {
  const rules = groups.filter((g) => g.agents.includes(agent)).flatMap((g) => g.rules);
  const hits = rules.filter(({ path: p }) => {
    const pattern = p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$");
    return new RegExp(`^${pattern}`).test(pathname);
  });
  hits.sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return hits[0]?.allow ?? true;
}

const robotsCache = new Map();
export async function politeGet(url) {
  const { origin, pathname, search } = new URL(url);
  if (!robotsCache.has(origin)) {
    robotsCache.set(origin, fetch(`${origin}/robots.txt`, { headers: HEADERS, signal: AbortSignal.timeout(25_000) }).then((r) => {
      if (r.status === 404) return [];
      if (!r.ok) throw new Error("robots.txt could not be read");
      return r.text().then(parseRobots);
    }));
  }
  const groups = await robotsCache.get(origin);
  if (!AGENTS.every((agent) => allows(groups, agent, pathname + search))) throw new Error("robots.txt does not allow it");
  return get(url);
}

const ENTITIES = { amp: "&", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", ndash: "-", mdash: "-" };
/** Visible text with " | " wherever a tag was. */
export function toText(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " | ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (all, n) => ENTITIES[n] ?? all)
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/(\| )+/g, "| ");
}

function findDate(text, pattern) {
  const match = text.match(pattern);
  const time = match ? Date.parse(match[1].replace(/\./g, "").replace(/(\d+)-([A-Z][a-z]+)-(\d+)/, "$2 $1, $3")) : NaN;
  if (Number.isNaN(time)) throw new Error("no last-updated date found");
  return new Date(time);
}

const rows = (text, pattern, pick) => [...text.matchAll(pattern)].map(pick);
const inOrder = (list) => list.map((row, i) => ({ ...row, rank: i + 1 }));

/** Newest free post on a Substack whose title looks like a big board for this class. */
async function latestSubstackBoard(host) {
  const archive = JSON.parse(await politeGet(`https://${host}/api/v1/archive?sort=new&limit=25`));
  const post = (archive.posts ?? archive).find(
    (p) => p.audience === "everyone" && p.title.includes(String(YEAR)) && /big board/i.test(p.title),
  );
  if (!post) throw new Error("no free big board among recent posts");
  const url = `https://${host}/p/${post.slug}`;
  return { url, updated: new Date(post.post_date), text: toText(await politeGet(url)) };
}

// ── Boards ───────────────────────────────────────────────────────────────────

const DATE = "([A-Z][a-z]+\\.? \\d{1,2}, \\d{4})";

const BOARDS = [
  {
    name: "Drafttek",
    url: `https://www.drafttek.com/${YEAR}-NFL-Draft-Big-Board/Top-NFL-Draft-Prospects-${YEAR}-Page-1.asp`,
    async read() {
      const pages = await Promise.all([1, 2, 3, 4].map((n) => politeGet(this.url.replace("Page-1", `Page-${n}`)).then(toText)));
      return {
        updated: findDate(pages[0], new RegExp(`Top-\\d+ \\| ${DATE}`)),
        rows: pages.flatMap((t) => rows(t, /\| (\d+) \| (?:--|NEW|[▲▼]? ?[-+]?\d+) \| ([^|]+) \| ([^|]+) \| ([A-Z0-9]+) \|/g,
          ([, rank, name, school, pos]) => ({ rank: Number(rank), name, school, pos }))),
      };
    },
  },
  {
    name: "Pro Football Network",
    url: "https://www.profootballnetwork.com/nfl-draft-hq/big-board",
    async read() {
      const html = await politeGet(this.url);
      return {
        updated: findDate(toText(html), new RegExp(`last updated on ${DATE}`)),
        rows: rows(html, /"@type":"ListItem","position":(\d+),"url":"[^"]*\/draft","item":\{"@type":"Person","name":"([^"]+)"[^}]*?"jobTitle":"([^"]+)"[^}]*?"name":"([^"]+)"/g,
          ([, rank, name, pos, school]) => ({ rank: Number(rank), name, school, pos: pos.split("/")[0] })),
      };
    },
  },
  {
    name: "WalterFootball",
    url: `https://walterfootball.com/nfldraftbigboard${YEAR}.php`,
    async read() {
      const text = toText(await politeGet(this.url));
      return {
        updated: findDate(text, new RegExp(`Updated ${DATE}`)),
        rows: rows(text, /\| (\d+)\. (?:\| )?([^|,]+?)[ |]*, ([A-Z0-9]+)(?:\/[A-Z0-9/]+)?, ([^|]+?)\.? \| Previously/g,
          ([, rank, name, pos, school]) => ({ rank: Number(rank), name, school, pos })),
      };
    },
  },
  {
    name: "Anthony Russo",
    url: "https://anthonyrusso97.substack.com",
    async read() {
      const { url, updated, text } = await latestSubstackBoard("anthonyrusso97.substack.com");
      return { url, updated, rows: inOrder(rows(text, /\| ([A-Z][A-Za-z'. -]+?) - ([A-Z/]+) - ([A-Z][A-Z&'. ()]*?) \((?:\d+|NR)\)/g,
        ([, name, pos, school]) => ({ name, school, pos: pos.split("/")[0] }))) };
    },
  },
  {
    name: "Draft Madness",
    url: "https://draftmadness.substack.com",
    async read() {
      const { url, updated, text } = await latestSubstackBoard("draftmadness.substack.com");
      return { url, updated, rows: inOrder(rows(text, /\| ([A-Z]{1,4}) ([A-Z][^|]+?) - ([A-Z][^|]+?)(?= \|)/g,
        ([, pos, name, school]) => ({ name, school, pos }))) };
    },
  },
  {
    name: "Football Scout 365",
    url: `https://www.footballscout365.com/post/${YEAR}-nfl-draft-big-board-updated-top-50-prospect-rankings`,
    async read() {
      const html = await politeGet(this.url);
      return {
        updated: findDate(html, /"dateModified"\s*:\s*"([\d-]{10})/),
        rows: rows(toText(html), /\| (\d+)\.[ |]+([A-Z][^|,]+?)[ |]*, ([A-Z]{1,4})(?:\/[A-Z]+)?, ([^|]+?) \|/g,
          ([, rank, name, pos, school]) => ({ rank: Number(rank), name, school, pos })),
      };
    },
  },
  {
    name: "StickToTheModel", // 26 boards plus its own model
    url: "https://sticktothemodel.com/draft/prospect-overview/big-board",
    async read() {
      const html = await politeGet(this.url);
      return {
        updated: findDate(toText(html), new RegExp(`Updated ${DATE}`)),
        rows: rows(html, /data-name="([^"]+)" data-pos="([^"]+)" data-school="([^"]*)" data-rank="(\d+)"/g,
          ([, name, pos, school, rank]) => ({ rank: Number(rank), name: toText(name), school: toText(school), pos })),
      };
    },
  },
  {
    name: "Mock Draft Hero", // expert boards and mock drafts
    url: `https://mockdrafthero.com/${YEAR}-nfl-draft-consensus-board/`,
    async read() {
      const text = toText(await politeGet(this.url));
      return {
        updated: findDate(text, /Updated (\d{1,2}-[A-Z][a-z]{2}-\d{4})/),
        rows: rows(text, /\| (\d+)\. ([^()|]+) \(([A-Z/]+)\) - ([^|]+)/g,
          ([, rank, name, pos, school]) => ({ rank: Number(rank), name, school, pos: pos.split("/")[0] })),
      };
    },
  },
  {
    name: "The Big Board",
    url: "https://www.thebigboard.gg/board",
    async read() {
      const text = toText(await politeGet(this.url));
      if (!text.includes(`${YEAR} NFL Draft`)) throw new Error(`page is not about ${YEAR}`);
      return {
        updated: findDate(text, new RegExp(`Rankings updated ${DATE}`)),
        rows: rows(text, /#(\d+) \| ([^|]+) \| ([^|]+) \|(?: Draft decision:[^#]*?)? ([A-Z]{1,5}) \|/g,
          ([, rank, name, school, pos]) => ({ rank: Number(rank), name, school, pos })),
      };
    },
  },
];

// ── Matching players between boards ──────────────────────────────────────────

const POSITIONS = {
  QB: "QB", RB: "RB", HB: "RB", FB: "RB", WR: "WR", TE: "TE", OT: "OT", T: "OT",
  IOL: "IOL", OG: "IOL", G: "IOL", OC: "IOL", C: "IOL", EDGE: "EDGE", DE: "EDGE",
  DL: "DL", IDL: "DL", DT: "DL", NT: "DL", DL1T: "DL", DL3T: "DL", DL5T: "DL",
  LB: "LB", ILB: "LB", OLB: "LB", CB: "CB", CBN: "CB", NICKEL: "CB", NB: "CB",
  S: "S", SAF: "S", FS: "S", SS: "S", K: "K", P: "P", LS: "LS",
};

const SCHOOLS = {
  "miami": "Miami (FL)", "miami (fl)": "Miami (FL)", "miami (fla)": "Miami (FL)", "miami fl": "Miami (FL)",
  "ole miss": "Mississippi", "penn st": "Penn State", "ohio st": "Ohio State", "oklahoma st": "Oklahoma State",
  "florida st": "Florida State", "southern california": "USC", "pitt": "Pittsburgh", "brigham young": "BYU",
  "cal": "California", "central florida": "UCF", "nc state": "NC State", "north carolina state": "NC State",
  "louisiana state": "LSU", "massachusetts": "UMass", "south florida": "USF", "texas christian": "TCU", "southern methodist": "SMU",
};
function cleanSchool(raw) {
  const name = raw.trim().replace(/^edge /i, "").replace(/\.(?=\s|$|\))/g, "").replace(/ St$/, " State");
  const titled = name === name.toUpperCase() && name.length > 4
    ? name.toLowerCase().replace(/(^|[\s(-])[a-z]/g, (c) => c.toUpperCase()) : name;
  return SCHOOLS[name.toLowerCase()] ?? titled;
}

// One player under two names, keyed and valued the way nameKey() writes them.
const NAME_ALIASES = {
  "romanas frederique": "oj frederique", "timothy hinspeter": "timmy hinspeter",
  "brauntae johnson": "tae johnson", "derrick barksdale": "dj barksdale", "samuel omosigho": "sammy omosigho",
};
export function nameKey(raw) {
  const key = raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[.']/g, "").replace(/-/g, " ")
    .replace(/\s+(jr|sr|ii|iii|iv|v)$/, "").replace(/\s+/g, " ").trim();
  return NAME_ALIASES[key] ?? key;
}
const slugify = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-");

// Players the boards list under different schools, or none, because of an unusual situation.
const KNOWN_SCHOOLS = {
  // Moved to Texas Tech in January 2026 but was ruled ineligible before playing there.
  "brendan sorsby": "Cincinnati",
};
/** What boards write for a player without a school. */
const NO_SCHOOL = /^(NA|unaffiliated|transfer( portal)?)$/i;

/** The value with the most weight behind it. */
function vote(entries) {
  const totals = new Map();
  for (const [value, weight] of entries) if (value) totals.set(value, (totals.get(value) ?? 0) + weight);
  return [...totals].sort((a, b) => b[1] - a[1])[0]?.[0];
}
const isShouting = (name) => name === name.toUpperCase();

// ── Consensus ────────────────────────────────────────────────────────────────

async function readBoards() {
  const now = Date.now();
  const results = await Promise.all(BOARDS.map(async (board) => {
    try {
      const { updated, rows: list, url } = await board.read();
      const seen = new Set();
      const clean = list.filter((r) => r.rank > 0 && !seen.has(nameKey(r.name)) && seen.add(nameKey(r.name)));
      const depth = Math.max(0, ...clean.map((r) => r.rank));
      const age = Math.max(0, (now - updated) / DAY);
      const base = { name: board.name, url: url ?? board.url, updated: updated.toISOString().slice(0, 10), depth, age };
      if (clean.length < 25 || clean.length < depth * 0.95) return { ...base, skipped: `only ${clean.length} of ${depth} rows could be read` };
      if (age > MAX_AGE_DAYS) return { ...base, skipped: `${Math.round(age)} days old` };
      return { ...base, weight: 0.5 ** (age / HALF_LIFE_DAYS), players: new Map(clean.map((r) => [nameKey(r.name), r])) };
    } catch (error) {
      return { name: board.name, url: board.url, skipped: error.message };
    }
  }));
  return results;
}

const OUTLIER = Math.log(2.5);
function weightedMedian(pairs) {
  const sorted = [...pairs].sort((a, b) => a[0] - b[0]);
  const half = sorted.reduce((sum, [, w]) => sum + w, 0) / 2;
  let running = 0;
  return sorted.find(([, w]) => (running += w) >= half)[0];
}

/**
 * Boards mix formal and everyday first names (Ezekiel / Zeke Berry). Joins two entries
 * when the surname, school and position match, one first name contains the start of the
 * other, and no board lists both.
 */
function joinNameVariants(boards) {
  const people = new Map();
  for (const b of boards) {
    for (const [key, p] of b.players) {
      const person = people.get(key) ?? { key, boards: new Set(), school: cleanSchool(p.school), position: POSITIONS[p.pos] };
      person.boards.add(b);
      people.set(key, person);
    }
  }
  const joined = [];
  for (const group of Map.groupBy(people.values(), (p) => `${p.key.replace(/^\S+ /, "")}|${p.school}|${p.position}`).values()) {
    group.sort((a, b) => b.boards.size - a.boards.size);
    for (const [i, main] of group.entries()) {
      for (const other of group.slice(i + 1)) {
        const [short, long] = [main.key.split(" ")[0], other.key.split(" ")[0]].sort((a, b) => a.length - b.length);
        if (!main.boards.size || !other.boards.size || short.length < 3 || !long.includes(short.slice(0, 3))) continue;
        if ([...other.boards].some((b) => main.boards.has(b))) continue;
        for (const b of other.boards) {
          b.players.set(main.key, { ...b.players.get(other.key), name: null });
          b.players.delete(other.key);
          main.boards.add(b);
        }
        other.boards.clear();
        joined.push(`${other.key} -> ${main.key}`);
      }
    }
  }
  return joined;
}

/**
 * Weighted average of log rank, so the gap between 1 and 5 matters more than the
 * gap between 101 and 105. A board that left a player out counts as ranking the
 * player just below its last spot, unless the other boards have them lower still.
 * No single board can pull a player further than 2.5 times the middle ranking.
 */
function buildConsensus(boards) {
  const keys = new Set(boards.flatMap((b) => [...b.players.keys()]));
  const prospects = [];
  for (const key of keys) {
    const listed = boards.filter((b) => b.players.has(key));
    if (listed.length < 2) continue;
    const mean = (pairs) => pairs.reduce((s, [v, w]) => s + v * w, 0) / pairs.reduce((s, [, w]) => s + w, 0);
    const base = Math.exp(mean(listed.map((b) => [Math.log(b.players.get(key).rank), b.weight])));
    const votes = boards.map((b) => [Math.log(b.players.get(key)?.rank ?? Math.max(b.depth * 1.1, base)), b.weight]);
    const middle = weightedMedian(votes);
    const score = Math.exp(mean(votes.map(([v, w]) => [Math.min(middle + OUTLIER, Math.max(middle - OUTLIER, v)), w])));
    const entries = listed.map((b) => [b.players.get(key), b.weight]);
    const ranks = listed.map((b) => b.players.get(key).rank);
    const name = vote(entries.map(([p, w]) => [p.name && !isShouting(p.name) ? p.name.trim() : null, w]))
      ?? key.replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase());
    prospects.push({
      key, name, score,
      slug: slugify(name),
      position: vote(entries.map(([p, w]) => [POSITIONS[p.pos], w])),
      school: KNOWN_SCHOOLS[key]
        ?? vote(entries.map(([p, w]) => [NO_SCHOOL.test(cleanSchool(p.school)) ? null : cleanSchool(p.school), w])),
      boards: listed.length,
      high: Math.min(...ranks),
      low: Math.max(...ranks),
      ranks: Object.fromEntries(listed.map((b) => [b.name, b.players.get(key).rank])),
    });
  }
  return prospects
    .filter((p) => p.position && p.school)
    .sort((a, b) => a.score - b.score)
    .map((p, i) => ({ rank: i + 1, ...p }));
}

/** Same school and surname, different first name, never on the same board: maybe one player spelled two ways. */
function possibleDuplicates(prospects) {
  const groups = Map.groupBy(prospects, (p) => `${p.school}|${p.key.split(" ").at(-1)}`);
  return [...groups.values()].flatMap((g) => g.flatMap((a, i) => g.slice(i + 1)
    .filter((b) => a.position === b.position && !Object.keys(a.ranks).some((n) => n in b.ranks))
    .map((b) => `${a.name} (#${a.rank}) / ${b.name} (#${b.rank}), ${a.school}`)));
}

// ── Declared or returning ────────────────────────────────────────────────────

const DECISIONS_URL = "https://www.profootballnetwork.com/nfl-draft-hq/draft-declarations";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Sept. 21, 2026" → "2026-09-21". */
export function isoDate(text) {
  const [, month, day, year] = text.match(/^([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4})$/);
  return `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** Every player with an announced decision, newest first. "invited" is a senior in an all-star game, who has no need to declare. */
async function readDecisions() {
  const text = toText(await politeGet(DECISIONS_URL));
  if (!text.includes(`${YEAR} NFL Draft`)) throw new Error(`page is not about ${YEAR}`);
  const list = parseDecisions(text);
  const total = text.match(/(\d+) declared · (\d+) returning(?: · (\d+) all-star)?/);
  const expected = total ? Number(total[1]) + Number(total[2]) + Number(total[3] ?? 0) : Infinity;
  if (list.length < expected * 0.95) throw new Error(`only ${list.length} of ${expected} decisions could be read`);
  return list;
}

const STATUSES = { Declared: "declared", Returning: "returning", "All-Star Invite": "invited" };
/** The table's rows. A reason can come in a short and a long version, so one or two cells follow "Reason:". */
export function parseDecisions(text) {
  return rows(text, /\| ([^|]+) \| (Declared|Returning|All-Star Invite) \| · \| ([A-Z][a-z]+\.? \d{1,2}, \d{4}) \| Reason: \| [^|]+ \| (?:[^|]+ \| )?\2 \| [A-Z]+ \| ([^|]+) \|/g,
    ([, name, status, date, school]) => ({ name, school, status: STATUSES[status], date: isoDate(date) }));
}

/**
 * Finds the same person in another list: by name, or by surname and school when only
 * the first name differs (Kevin / KC Concepcion) and exactly one player fits.
 */
export function matcher(players) {
  const surname = (p) => `${nameKey(p.name).split(" ").at(-1)}|${cleanSchool(p.school)}`;
  const byName = new Map(players.map((p) => [nameKey(p.name), p]));
  const bySurname = Map.groupBy(players, surname);
  return (person, others = []) => {
    const exact = byName.get(nameKey(person.name));
    if (exact) return exact;
    const fits = bySurname.get(surname(person)) ?? [];
    const rivals = others.filter((o) => surname(o) === surname(person));
    return fits.length === 1 && rivals.length <= 1 ? fits[0] : undefined;
  };
}

// ── Combine ──────────────────────────────────────────────────────────────────

const COMBINE_URL = "https://github.com/nflverse/nflverse-data/releases/download/combine/combine.csv";

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/).map((line) =>
    [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"')));
  return lines.map((cells) => Object.fromEntries(header.map((h, i) => [h, cells[i]])));
}

/** Combine results for one class. Empty until they are published. */
export async function readCombine(year) {
  const number = (v) => (v ? Number(v) : undefined);
  return parseCsv(await get(COMBINE_URL)).filter((row) => Number(row.season) === year).map((row) => {
    const [feet, inches] = (row.ht || "").split("-").map(Number);
    return {
      name: row.player_name,
      school: row.school,
      results: {
        height_in: feet ? feet * 12 + inches : undefined,
        weight_lbs: number(row.wt),
        forty_time: number(row.forty),
        bench_press: number(row.bench),
        vertical_in: number(row.vertical),
        broad_jump_in: number(row.broad_jump),
        three_cone: number(row.cone),
        shuttle: number(row.shuttle),
      },
    };
  });
}

// ── Run ──────────────────────────────────────────────────────────────────────

function load(file) {
  const target = path.join(CLASS_DIR, file);
  return fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, "utf8")) : null;
}

/**
 * Players from our boards who are going back to school, biggest names first. `high` is their best
 * rank on any board; an average would mislead, because boards drop these players one by one.
 * For the same reason whoever was here before stays, unless the decision changed.
 */
export function goingBack(leaving, decisionOf, before, prospects) {
  const now = leaving.map((p) => ({ name: p.name, position: p.position, school: p.school, high: p.high, date: decisionOf(p).date }));
  const known = new Set([...now, ...prospects].map((p) => nameKey(p.name)));
  const earlier = before.filter((p) => !known.has(nameKey(p.name)) && decisionOf(p)?.status === "returning");
  return [...now, ...earlier].sort((a, b) => a.high - b.high);
}

/** Writes only when something other than the timestamp changed, so quiet days make no commit. */
function save(file, data) {
  const target = path.join(CLASS_DIR, file);
  const previous = load(file);
  const body = (d) => JSON.stringify({ ...d, refreshed: null });
  if (previous && body(previous) === body(data)) return console.log(`${file}: no changes`);
  if (DRY_RUN) return console.log(`${file}: would change (dry run)`);
  fs.writeFileSync(target, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`${file}: written`);
}

/**
 * The players a shared mock draft can name. Links hold a player's place in this list, so it only
 * ever grows at the end: reordering or removing would change drafts people have already shared.
 */
export function withNewPlayers(listed, prospects) {
  const known = new Set(listed.map(([slug]) => slug));
  return [...listed, ...prospects.filter((p) => !known.has(p.slug)).map((p) => [p.slug, p.name, p.position, p.school])];
}

function saveLinkPlayers(prospects) {
  const listed = load("link-players.json") ?? [];
  const next = withNewPlayers(listed, prospects);
  if (next.length === listed.length) return console.log("link-players.json: no changes");
  if (DRY_RUN) return console.log("link-players.json: would change (dry run)");
  fs.writeFileSync(path.join(CLASS_DIR, "link-players.json"), `[\n${next.map((p) => JSON.stringify(p)).join(",\n")}\n]\n`);
  console.log(`link-players.json: ${next.length - listed.length} added`);
}

/**
 * One line per update that moved the board: the date, the boards used, and the players in order.
 * The Trends page compares updates made from the same boards, because adding or losing
 * a board moves hundreds of players on its own.
 */
export function withUpdate(entries, entry) {
  const last = entries.at(-1);
  const body = (e) => JSON.stringify([e.sources, e.order]);
  if (last && body(last) === body(entry)) return entries;
  return [...entries.filter((e) => e.date !== entry.date), entry];
}

function saveHistory(entry) {
  const entries = load("history.json")?.entries ?? [];
  const next = withUpdate(entries, entry);
  if (next === entries) return console.log("history.json: no changes");
  if (DRY_RUN) return console.log("history.json: would change (dry run)");
  fs.writeFileSync(path.join(CLASS_DIR, "history.json"), `{"entries":[\n${next.map((e) => JSON.stringify(e)).join(",\n")}\n]}\n`);
  console.log("history.json: written");
}

async function main() {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); // YYYY-MM-DD
  const consensusFile = "consensus.json";
  const failed = (label) => (error) => { console.error(`${label}: ${error.message}`); return null; };
  const [all, freshDecisions, combine] = await Promise.all([
    readBoards(),
    readDecisions().catch(failed("Declarations")),
    readCombine(YEAR).catch(failed("Combine")),
  ]);
  const boards = all.filter((b) => !b.skipped);
  for (const b of all) console.log(b.skipped ? `  skip  ${b.name}: ${b.skipped}` : `  use   ${b.name}: ${b.depth} deep, updated ${b.updated}, weight ${b.weight.toFixed(2)}`);

  // If the tracker is down, the last known decisions still apply.
  const decisions = freshDecisions ?? load("decisions.json")?.decisions ?? [];
  const joined = joinNameVariants(boards);
  if (joined.length) console.log(`Joined name variants: ${joined.join(", ")}`);
  const ranked = buildConsensus(boards);
  const find = matcher(ranked);
  const made = new Map();
  for (const d of decisions) {
    const prospect = find(d, decisions);
    if (prospect && !made.has(prospect)) made.set(prospect, d);
  }
  const returning = ranked.filter((p) => made.get(p)?.status === "returning");
  if (returning.length) console.log(`Returning to school, removed: ${returning.map((p) => `${p.name} (#${p.rank})`).join(", ")}`);
  const prospects = ranked.filter((p) => made.get(p)?.status !== "returning").map((p, i) => {
    const decision = made.get(p);
    return {
      ...p,
      rank: i + 1,
      declared: decision?.status === "declared" ? decision.date : undefined,
      invited: decision?.status === "invited" || undefined,
    };
  });
  console.log(`${prospects.length} prospects, ${prospects.filter((p) => p.declared).length} officially declared`);

  if (boards.length < MIN_BOARDS || prospects.length < MIN_PROSPECTS) {
    console.error(`Only ${boards.length} boards and ${prospects.length} prospects. Keeping the last good data.`);
    process.exitCode = 1;
  } else {
    const duplicates = possibleDuplicates(prospects);
    if (duplicates.length) console.log(`Possible duplicates:\n  ${duplicates.join("\n  ")}`);
    save(consensusFile, {
      year: YEAR,
      refreshed: today,
      sources: boards.map(({ name, url, updated }) => ({ name, url, updated })),
      prospects: prospects.map(({ rank, slug, name, position, school, declared, invited, boards: count, high, low }) =>
        ({ rank, slug, name, position, school, declared, invited, boards: count, high, low })),
    });
    const byName = matcher(decisions);
    save("decisions.json", {
      refreshed: today,
      source: DECISIONS_URL,
      returning: goingBack(returning, (p) => made.get(p) ?? byName(p), load("decisions.json")?.returning ?? [], prospects),
      decisions,
    });
    // Which boards have each player highest and lowest.
    const boardsAt = (ranks, rank) => Object.keys(ranks).filter((name) => ranks[name] === rank);
    save("spread.json", Object.fromEntries(prospects.map((p) =>
      [p.slug, { high: p.high, highOn: boardsAt(p.ranks, p.high), low: p.low, lowOn: boardsAt(p.ranks, p.low) }])));
    saveLinkPlayers(prospects);
    saveHistory({ date: today, sources: boards.map((b) => b.name).sort(), order: prospects.map((p) => p.slug) });
    if (REVIEW_FILE) {
      const names = boards.map((b) => b.name);
      const quote = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const lines = [["Rank", "Player", "Pos", "School", "Declared", "Boards", "High", "Low", ...names],
        ...prospects.map((p) => [p.rank, p.name, p.position, p.school, p.declared ?? "", p.boards, p.high, p.low, ...names.map((n) => p.ranks[n])])];
      fs.writeFileSync(REVIEW_FILE, `${lines.map((l) => l.map(quote).join(",")).join("\n")}\n`);
    }
  }

  if (combine) {
    console.log(`Combine ${YEAR}: ${combine.length ? `${combine.length} players` : "not published yet"}`);
    const findProspect = matcher(prospects);
    const players = Object.fromEntries(combine.map((c) => [findProspect(c, combine)?.slug ?? slugify(c.name), c.results]));
    save("combine.json", { year: YEAR, refreshed: today, players });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
