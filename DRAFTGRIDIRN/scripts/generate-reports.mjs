/**
 * generate-reports.mjs
 *
 * Generates AI scouting reports for 2026 NFL Draft prospects using Claude.
 * Reads RAW prospect data directly from src/lib/prospects-data.ts, calls the
 * Anthropic API for each prospect not yet covered, then writes (or merges into)
 * src/lib/scouting-reports.ts.
 *
 * Usage:
 *   ANTHROPIC_API_KEY=sk-ant-... node scripts/generate-reports.mjs [flags]
 *
 * Flags:
 *   --top   N          Only process prospects ranked ≤ N (default: all missing)
 *   --position QB,WR   Only generate for these positions (comma-separated)
 *   --limit N          Stop after N NEW reports this run (useful for testing)
 *   --force            Re-generate reports that already exist in the file
 *   --dry-run          Show what would be generated without calling the API
 *   --batch-size N     Parallel API calls per batch (default: 3, max: 5)
 *   --delay-ms N       Wait between batches in ms (default: 1200)
 *
 * Examples:
 *   # Fill all missing reports (sorted by rank, highest priority first)
 *   ANTHROPIC_API_KEY=sk-ant-... node scripts/generate-reports.mjs
 *
 *   # Only generate for the top 100
 *   ANTHROPIC_API_KEY=sk-ant-... node scripts/generate-reports.mjs --top 100
 *
 *   # QBs only, one at a time (useful for close review)
 *   ANTHROPIC_API_KEY=sk-ant-... node scripts/generate-reports.mjs --position QB --batch-size 1
 *
 *   # Preview without spending API credits
 *   node scripts/generate-reports.mjs --dry-run --top 50
 */

import fs   from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT            = path.resolve(__dirname, "..");
const PROSPECTS_FILE  = path.join(ROOT, "src/lib/prospects-data.ts");
const OUTPUT_FILE     = path.join(ROOT, "src/lib/scouting-reports.ts");

// ── CLI args ────────────────────────────────────────────────────────────────
function argVal(flag, def) {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? (process.argv[i + 1] ?? def) : def;
}
const hasFlag  = f => process.argv.includes(f);

const TOP        = parseInt(argVal("--top",        "9999"))  || 9999;
const LIMIT      = parseInt(argVal("--limit",      "9999"))  || 9999;
const BATCH_SIZE = Math.min(5, parseInt(argVal("--batch-size", "3")) || 3);
const DELAY_MS   = parseInt(argVal("--delay-ms",   "1200"))  || 1200;
const FORCE      = hasFlag("--force");
const DRY_RUN    = hasFlag("--dry-run");
const POSITIONS  = argVal("--position", "")
  .split(",").map(s => s.trim().toUpperCase()).filter(Boolean);

// ── Grade / round helpers (mirrors prospects-data.ts) ───────────────────────
function gradeFromRank(r) {
  if (r <=   5) return Math.round(99 - (r - 1) * 0.5);
  if (r <=  15) return Math.round(97 - (r - 5) * 0.7);
  if (r <=  32) return Math.round(90 - (r - 15) * 0.47);
  if (r <=  64) return Math.round(82 - (r - 32) * 0.25);
  if (r <= 105) return Math.round(74 - (r - 64) * 0.15);
  if (r <= 160) return Math.round(68 - (r - 105) * 0.1);
  if (r <= 250) return Math.round(63 - (r - 160) * 0.056);
  if (r <= 400) return Math.round(58 - (r - 250) * 0.033);
  return Math.max(45, Math.round(53 - (r - 400) * 0.022));
}
function roundLabel(r) {
  if (r <=  32) return "1st round";
  if (r <=  64) return "2nd round";
  if (r <= 105) return "3rd round";
  if (r <= 260) return "Rounds 4–7";
  return "UDFA priority";
}

// ── Parse RAW prospects from prospects-data.ts ───────────────────────────────
function parseProspects() {
  const src      = fs.readFileSync(PROSPECTS_FILE, "utf-8");
  const rawBlock = src.match(/const RAW: Raw\[\] = \[([\s\S]*?)\];/)?.[1];
  if (!rawBlock) throw new Error("Could not locate RAW array in prospects-data.ts");

  const pat = /\[\s*(\d+),\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*(null|"([^"]*)")\s*\]/g;
  const out  = [];
  let m;
  while ((m = pat.exec(rawBlock)) !== null) {
    out.push({
      rank:     parseInt(m[1]),
      name:     m[2],
      position: m[3],
      school:   m[4],
      comp:     m[6] ?? null,   // undefined when null literal
    });
  }
  if (!out.length) throw new Error("Zero prospects parsed — check regex vs file format.");
  return out;
}

// ── Load existing report file verbatim ──────────────────────────────────────
// Returns { coveredIds: Set<string>, verbatimBlocks: Map<string, string> }
// Each verbatimBlock is the raw source text for one entry (no parsing needed).
function loadExistingFile() {
  const coveredIds     = new Set();
  const verbatimBlocks = new Map();

  if (!fs.existsSync(OUTPUT_FILE)) return { coveredIds, verbatimBlocks };

  const src = fs.readFileSync(OUTPUT_FILE, "utf-8");

  // Capture each entry block.  Entries look like:
  //   "123": {
  //     ...multi-line content...
  //   },
  // We grab from the opening `"N": {` to the matching closing `  },`
  // by tracking brace depth so nested data never breaks the parse.
  const lines  = src.split("\n");
  let   i      = 0;

  while (i < lines.length) {
    const idMatch = lines[i].match(/^\s*"(\d+)"\s*:/);
    if (!idMatch) { i++; continue; }

    const id     = idMatch[1];
    const start  = i;
    let   depth  = 0;
    let   opened = false;

    // Walk forward until the brace for this entry closes
    while (i < lines.length) {
      for (const ch of lines[i]) {
        if (ch === "{") { depth++; opened = true; }
        if (ch === "}") { depth--; }
      }
      i++;
      if (opened && depth === 0) break;
    }

    const block = lines.slice(start, i).join("\n");
    coveredIds.add(id);
    verbatimBlocks.set(id, block);
  }

  return { coveredIds, verbatimBlocks };
}

// ── Call Claude API ──────────────────────────────────────────────────────────
async function generateReport(prospect, apiKey) {
  const isOffensive = ["QB","RB","WR","TE","OT","IOL"].includes(prospect.position);
  const specificKey = isOffensive ? "offensive_summary" : "defensive_summary";
  const specificDesc = isOffensive
    ? "offensive strengths, scheme fit, and standout traits at the position"
    : "defensive strengths, coverage/run-stop profile, and pass-rush or pursuit ability";

  const grade      = gradeFromRank(prospect.rank);
  const projection = roundLabel(prospect.rank);
  const compLine   = prospect.comp ? `Player comparison: ${prospect.comp}` : "";

  const prompt =
`You are a professional NFL draft scout writing for a premium analytics platform. Write a scouting report for this 2026 NFL Draft prospect.

Prospect: ${prospect.name}
Position: ${prospect.position}
School: ${prospect.school}
Overall Rank: #${prospect.rank}
Composite Grade: ${grade}/99
Draft Projection: ${projection}
${compLine}

Return a JSON object with EXACTLY these three fields (no markdown, no extra text):
{
  "summary": "3–4 sentences. Executive overview: NFL projection, defining traits, why teams will want this player.",
  "${specificKey}": "3–4 sentences covering ${specificDesc}. Be specific to this player and position.",
  "risk_factors": "2–3 sentences on legitimate NFL concerns: scheme fit, athleticism limits, injury patterns, competition level, or ceiling questions."
}

Tone: professional, specific, honest. Avoid clichés without supporting context. Return only valid JSON.`;

  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key":         apiKey,
      "anthropic-version": "2023-06-01",
      "content-type":      "application/json",
    },
    body: JSON.stringify({
      model:      "claude-haiku-4-5",
      max_tokens: 700,
      messages:   [{ role: "user", content: prompt }],
    }),
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`HTTP ${resp.status}: ${txt.slice(0, 200)}`);
  }

  const data = await resp.json();
  const text = data.content?.[0]?.text ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`No JSON in response: ${text.slice(0, 200)}`);
  return JSON.parse(jsonMatch[0]);
}

// ── Serialize a new report entry to TypeScript source ────────────────────────
// Uses template literals so multi-line text and apostrophes are handled safely.
function serializeEntry(id, report, prospectLabel = "") {
  const esc = s => String(s)
    .replace(/\\/g, "\\\\")
    .replace(/`/g,  "\\`")
    .replace(/\$\{/g, "\\${");

  const comment = prospectLabel ? `  // ${prospectLabel}` : "";
  const lines   = [`  "${id}": {${comment}`];
  lines.push(`    summary: \`${esc(report.summary)}\`,`);
  if (report.offensive_summary)
    lines.push(`    offensive_summary: \`${esc(report.offensive_summary)}\`,`);
  if (report.defensive_summary)
    lines.push(`    defensive_summary: \`${esc(report.defensive_summary)}\`,`);
  lines.push(`    risk_factors: \`${esc(report.risk_factors)}\`,`);
  lines.push(`  },`);
  return lines.join("\n");
}

// ── Build the complete output file ───────────────────────────────────────────
function buildOutputFile(verbatimBlocks, newSerializedEntries) {
  const header = `/**
 * Full scouting reports for 2026 NFL Draft prospects.
 * Generated by scripts/generate-reports.mjs using Claude (claude-haiku-4-5).
 * Hand-edited entries are preserved verbatim on subsequent runs.
 * Keyed by overall rank, which equals the prospect id in SEED_PROSPECTS.
 */
export const SCOUTING: Record<string, {
  summary: string;
  offensive_summary?: string;
  defensive_summary?: string;
  risk_factors: string;
}> = {\n`;

  // Merge: verbatim (unchanged existing) + new serialized entries
  const allIds = new Set([
    ...verbatimBlocks.keys(),
    ...newSerializedEntries.keys(),
  ]);

  const sorted = [...allIds].sort((a, b) => parseInt(a) - parseInt(b));

  const parts = sorted.map(id => {
    if (newSerializedEntries.has(id)) return newSerializedEntries.get(id);
    return verbatimBlocks.get(id);
  });

  return header + "\n" + parts.join("\n\n") + "\n\n};\n";
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function progressBar(done, total, errors) {
  const pct    = Math.round((done / total) * 100);
  const filled = Math.round(pct / 2);
  const bar    = "█".repeat(filled) + "░".repeat(50 - filled);
  const errMsg = errors ? `  ⚠ ${errors} error${errors > 1 ? "s" : ""}` : "";
  process.stdout.write(`\r  [${bar}] ${pct}%  (${done}/${total})${errMsg}`);
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey && !DRY_RUN) {
    console.error("\n❌  ANTHROPIC_API_KEY is not set.");
    console.error("    Run: ANTHROPIC_API_KEY=sk-ant-... node scripts/generate-reports.mjs\n");
    process.exit(1);
  }

  console.log("\n🏈  Draft Gridiron — Scouting Report Generator");
  console.log("─".repeat(54));

  // 1. Parse prospects
  const allProspects = parseProspects();
  console.log(`✓  Parsed ${allProspects.length} prospects from prospects-data.ts`);

  // 2. Load existing file (verbatim blocks + covered id set)
  const { coveredIds, verbatimBlocks } = loadExistingFile();
  console.log(`✓  Loaded ${coveredIds.size} existing reports from scouting-reports.ts`);

  // 3. Build the queue
  let queue = allProspects
    .filter(p => p.rank <= TOP)
    .filter(p => POSITIONS.length === 0 || POSITIONS.includes(p.position))
    .filter(p => FORCE || !coveredIds.has(String(p.rank)))
    .slice(0, LIMIT);

  if (!queue.length) {
    console.log("\n✅  All matching prospects already have reports.");
    console.log("    Use --force to regenerate, or broaden --top / --position filters.\n");
    process.exit(0);
  }

  // Summary
  console.log(`\n📋  Queue: ${queue.length} reports to generate`);
  if (POSITIONS.length) console.log(`    Positions : ${POSITIONS.join(", ")}`);
  if (TOP < 9999)       console.log(`    Rank cap  : top ${TOP}`);
  if (LIMIT < 9999)     console.log(`    Run limit : ${LIMIT}`);
  console.log(`    Model     : claude-haiku-4-5`);
  console.log(`    Batch     : ${BATCH_SIZE} parallel  ·  ${DELAY_MS}ms between batches`);

  if (DRY_RUN) {
    console.log("\n──── DRY RUN — no API calls or file writes ────\n");
    queue.forEach(p =>
      console.log(`  #${String(p.rank).padStart(3, " ")}  ${p.name.padEnd(30)}${p.position.padEnd(6)}${p.school}`)
    );
    console.log(`\nTotal: ${queue.length} prospects would be generated.\n`);
    process.exit(0);
  }

  console.log("\n🤖  Calling API...\n");

  // 4. Generate in batches
  const newEntries = new Map(); // id → serialized TS string
  let done   = 0;
  let errors = 0;
  const failed = [];

  for (let i = 0; i < queue.length; i += BATCH_SIZE) {
    const batch = queue.slice(i, i + BATCH_SIZE);

    const results = await Promise.allSettled(
      batch.map(p => generateReport(p, apiKey))
    );

    for (let j = 0; j < batch.length; j++) {
      const p  = batch[j];
      const r  = results[j];
      done++;

      if (r.status === "fulfilled") {
        const label = `${p.name} · ${p.position} · ${p.school}`;
        newEntries.set(String(p.rank), serializeEntry(String(p.rank), r.value, label));
      } else {
        errors++;
        failed.push({ p, reason: r.reason?.message ?? String(r.reason) });
        process.stdout.write("\n");
        console.error(`  ⚠  Failed #${p.rank} ${p.name}: ${r.reason?.message ?? r.reason}`);
      }

      progressBar(done, queue.length, errors);
    }

    // Checkpoint save every 4 batches so progress isn't lost on crash
    const shouldSave = (i + BATCH_SIZE >= queue.length) ||
                       (Math.floor((i + BATCH_SIZE) / BATCH_SIZE) % 4 === 0);
    if (shouldSave) {
      const content = buildOutputFile(verbatimBlocks, newEntries);
      fs.writeFileSync(OUTPUT_FILE, content, "utf-8");
    }

    if (i + BATCH_SIZE < queue.length) await sleep(DELAY_MS);
  }

  // 5. Final write
  const finalContent = buildOutputFile(verbatimBlocks, newEntries);
  fs.writeFileSync(OUTPUT_FILE, finalContent, "utf-8");

  const total = verbatimBlocks.size + newEntries.size;
  console.log(`\n\n✅  Done!`);
  console.log(`   New reports this run : ${done - errors}`);
  console.log(`   Errors               : ${errors}`);
  console.log(`   Total in file        : ${total} / ${allProspects.length} prospects`);
  console.log(`   Output               : src/lib/scouting-reports.ts\n`);

  if (failed.length) {
    console.log("Failed (re-run with --force to retry):");
    failed.forEach(({ p, reason }) =>
      console.log(`  #${p.rank} ${p.name}: ${reason}`)
    );
    console.log();
  }
}

main().catch(err => {
  console.error("\n❌  Fatal:", err.message);
  process.exit(1);
});
