/**
 * build-historical-matches.mjs
 * Ingests NFL combine data from 2000-2025 CSV/xlsx sources,
 * builds a historical database, then finds the 3 most similar
 * historical prospects for each of our 713 current prospects.
 *
 * Run: node scripts/build-historical-matches.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { execSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

// ── Paths ─────────────────────────────────────────────────────────────────────
const ARCHIVE_DIR = "/Users/bspuds/Downloads/archive";
const DIR_2023 = "/Users/bspuds/Downloads/2023";
const XLSX_2025 = "/Users/bspuds/Downloads/2025 NFL Combine Dataset.xlsx";
const COMBINE_DATA_TS = path.join(ROOT, "src/lib/combine-data.ts");
const OUT_HISTORICAL = path.join(ROOT, "src/lib/historical-combine.json");
const OUT_MATCHES = path.join(ROOT, "src/lib/combine-matches.json");

// ── CSV Parsing (no dependencies needed) ─────────────────────────────────────
function parseCSV(content) {
  const lines = content.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const rows = [];
  for (const line of lines) {
    const cells = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else { inQ = !inQ; }
      } else if (ch === "," && !inQ) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}

function safeFloat(v) {
  if (v === null || v === undefined || v === "") return null;
  const f = parseFloat(String(v).replace(/[^\d.-]/g, ""));
  return isNaN(f) ? null : f;
}

function safeInt(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = parseInt(String(v).replace(/[^\d]/g, ""), 10);
  return isNaN(n) ? null : n;
}

// ── Height Parsers ────────────────────────────────────────────────────────────
// Format 1: "6-2" → 74.0
function parseHeight1(h) {
  if (!h) return null;
  h = String(h).trim();
  const m = h.match(/^(\d+)-(\d+(?:\.\d+)?)$/);
  if (m) return parseInt(m[1]) * 12 + parseFloat(m[2]);
  return null;
}

// Format 2: "6026" → feet=6, inches=02, eighths=6 → 6*12+2+6/8 = 74.75
function parseHeight2023(h) {
  if (!h || String(h).trim() === "") return null;
  const s = String(h).trim().replace(/\D/g, "");
  if (s.length < 3) return null;
  if (s.length === 4) {
    const ft = parseInt(s[0]);
    const inch = parseInt(s.slice(1, 3));
    const eighths = parseInt(s[3]);
    return ft * 12 + inch + eighths / 8;
  }
  if (s.length === 3) {
    const ft = parseInt(s[0]);
    const inch = parseInt(s.slice(1, 3));
    return ft * 12 + inch;
  }
  return null;
}

// Format 3 (2025 xlsx): "6-2" or "6-6 2/8" — already handled in Python extraction
// But we re-handle here for completeness
function parseHeight2025(h) {
  if (!h) return null;
  h = String(h).trim().replace(/\u00a0/g, "").trim();
  if (!h || h === "--") return null;
  // Try "6-2" or "6-6 2/8" or "6-4 5/8"
  const m = h.match(/^(\d+)-(\d+)(?:\s+(\d+)\/(\d+))?$/);
  if (m) {
    const ft = parseInt(m[1]);
    const inch = parseInt(m[2]);
    const frac = m[3] ? parseInt(m[3]) / parseInt(m[4]) : 0;
    return ft * 12 + inch + frac;
  }
  return null;
}

// ── Broad Jump Parsers ────────────────────────────────────────────────────────
// 2023 format: "1002" → 10 feet 2 inches → 122 inches
// "0910" → 9 feet 10 inches → 118 inches
function parseBroad2023(b) {
  if (!b || String(b).trim() === "") return null;
  const s = String(b).trim().replace(/\D/g, "");
  if (s.length < 3) return safeFloat(b); // fallback
  if (s.length === 4) {
    const ft = parseInt(s.slice(0, 2));
    const inch = parseInt(s.slice(2, 4));
    return ft * 12 + inch;
  }
  if (s.length === 3) {
    const ft = parseInt(s[0]);
    const inch = parseInt(s.slice(1, 3));
    return ft * 12 + inch;
  }
  return null;
}

// ── Parse 2000–2022 Archive CSVs ──────────────────────────────────────────────
function parseArchiveCSVs() {
  const records = [];
  for (let yr = 2000; yr <= 2022; yr++) {
    const fpath = path.join(ARCHIVE_DIR, `${yr}_combine.csv`);
    if (!fs.existsSync(fpath)) continue;
    const content = fs.readFileSync(fpath, "utf8");
    const rows = parseCSV(content);
    if (!rows.length) continue;
    const header = rows[0].map((h) => h.toLowerCase().trim());
    const idx = (name) => header.indexOf(name);
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row[idx("player")]) continue;
      const name = String(row[idx("player")]).trim();
      const pos = String(row[idx("pos")] || "").trim();
      const school = String(row[idx("school")] || "").trim();
      const ht = parseHeight1(row[idx("ht")]);
      const wt = safeInt(row[idx("wt")]);
      const forty = safeFloat(row[idx("40yd")]);
      const vertical = safeFloat(row[idx("vertical")]);
      const bench = safeInt(row[idx("bench")]);
      const broad = safeFloat(row[idx("broad jump")]);
      const cone = safeFloat(row[idx("3cone")]);
      const shuttle = safeFloat(row[idx("shuttle")]);
      records.push({ name, pos, school, year: yr, ht, wt, forty, vertical, broad, bench, cone, shuttle });
    }
  }
  console.log(`  Archive (2000-2022): ${records.length} records`);
  return records;
}

// ── Parse 2023 Split CSVs ─────────────────────────────────────────────────────
const POS_MAP_2023 = {
  QB: "QB", RB: "RB", WR: "WR", TE: "TE", OT: "OT", iOL: "IOL",
  LB: "LB", CB: "CB", EDGE: "EDGE", DL: "DL", S: "S",
};

function parse2023CSVs() {
  const records = [];
  const positions = ["QB", "RB", "WR", "TE", "OT", "iOL", "LB", "CB", "EDGE", "DL", "S"];
  for (const posLabel of positions) {
    const fpath = path.join(DIR_2023, `Combine (${posLabel}) (2023).csv`);
    if (!fs.existsSync(fpath)) { console.log(`  Missing: ${fpath}`); continue; }
    const content = fs.readFileSync(fpath, "utf8");
    const rows = parseCSV(content);
    if (!rows.length) continue;
    const header = rows[0].map((h) => h.toLowerCase().trim().replace(/\s+/g, " "));
    const idx = (name) => header.indexOf(name.toLowerCase().trim());
    const mappedPos = POS_MAP_2023[posLabel] || posLabel;
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const firstName = String(row[idx("first name")] || "").trim();
      const lastName = String(row[idx("last name")] || "").trim();
      if (!firstName && !lastName) continue;
      const name = `${firstName} ${lastName}`.trim();
      const school = String(row[idx("school")] || "").trim();
      const ht = parseHeight2023(row[idx("height")]);
      const wt = safeInt(row[idx("weight")]);
      const forty = safeFloat(row[idx("40 time")]);
      const bench = safeInt(row[idx("bench")]);
      // VERT is just float inches
      const vertical = safeFloat(row[idx("vert")]);
      // BROAD is "FFII" format
      const broad = parseBroad2023(row[idx("broad")]);
      const shuttle = safeFloat(row[idx("20s")]);
      const cone = safeFloat(row[idx("3-cone")]);
      records.push({ name, pos: mappedPos, school, year: 2023, ht, wt, forty, vertical, broad, bench, cone, shuttle });
    }
  }
  console.log(`  2023 CSVs: ${records.length} records`);
  return records;
}

// ── Parse 2025 xlsx (via Python helper script) ────────────────────────────────
// Map 2025 positions to normalized positions
function mapPos2025(p) {
  if (!p) return "UNK";
  const u = p.toUpperCase().trim();
  if (u === "DB") return "DB"; // CB/S group
  if (u === "DL") return "DL";
  if (u === "OL") return "OT"; // treat as OL
  if (u === "WR") return "WR";
  if (u === "TE") return "TE";
  if (u === "RB") return "RB";
  if (u === "QB") return "QB";
  if (u === "LB") return "LB";
  if (u === "CB") return "CB";
  if (u === "S") return "S";
  if (u === "EDGE") return "EDGE";
  if (u === "OT") return "OT";
  if (u === "IOL") return "IOL";
  if (u === "K") return "K";
  if (u === "P") return "P";
  return p;
}

const PYTHON_XLSX_SCRIPT = `/tmp/parse_xlsx_2025.py`;
const PYTHON_XLSX_OUT = `/tmp/combine_2025.json`;

function ensurePythonXlsxScript() {
  const script = `import openpyxl, json, re
wb = openpyxl.load_workbook('/Users/bspuds/Downloads/2025 NFL Combine Dataset.xlsx')
ws = wb['Sheet2']
rows = list(ws.iter_rows(values_only=True))

def parse_height(h):
    if not h: return None
    h = str(h).strip().replace('\\xa0', '').strip()
    if not h or h == '--': return None
    m = re.match(r'^(\\d+)-(\\d+)(?:\\s+(\\d+)/(\\d+))?$', h)
    if m:
        ft = int(m.group(1))
        inch = int(m.group(2))
        frac = int(m.group(3)) / int(m.group(4)) if m.group(3) else 0
        return ft * 12 + inch + frac
    return None

def safe_float(v):
    if v is None: return None
    try:
        s = str(v).strip().replace('\\xa0','')
        if not s or s == '--': return None
        return float(s)
    except:
        return None

records = []
for row in rows[1:]:
    if not row[0]: continue
    name = str(row[0]).strip()
    pos = str(row[1]).strip() if row[1] else None
    school = str(row[2]).strip() if row[2] else None
    ht = parse_height(row[3])
    wt = int(row[4]) if row[4] and str(row[4]).strip() not in ('', 'None') else None
    forty = safe_float(row[8])
    bench_raw = row[9]
    bench = int(bench_raw) if bench_raw and str(bench_raw).strip() not in ('', 'None') else None
    vertical = safe_float(row[10])
    broad_raw = safe_float(row[11])
    broad = round(broad_raw * 12) if broad_raw else None
    cone = safe_float(row[12])
    shuttle = safe_float(row[13])
    records.append({'name': name, 'pos': pos, 'school': school, 'year': 2025,
        'ht': ht, 'wt': wt, 'forty': forty, 'vertical': vertical, 'broad': broad,
        'bench': bench, 'cone': cone, 'shuttle': shuttle})

with open('/tmp/combine_2025.json', 'w') as f:
    json.dump(records, f)
print(f"Wrote {len(records)} records")
`;
  fs.writeFileSync(PYTHON_XLSX_SCRIPT, script);
}

function parse2025xlsx() {
  // Write and run Python helper script to avoid shell escaping issues
  ensurePythonXlsxScript();
  try {
    execSync(`python3 ${PYTHON_XLSX_SCRIPT}`, { stdio: "pipe" });
    const data = JSON.parse(fs.readFileSync(PYTHON_XLSX_OUT, "utf8"));
    // Map positions
    const mapped = data.map((r) => ({ ...r, pos: mapPos2025(r.pos) }));
    console.log(`  2025 xlsx: ${mapped.length} records`);
    return mapped;
  } catch (err) {
    console.error("Error parsing 2025 xlsx:", err.message);
    return [];
  }
}

// ── Parse combine-data.ts for current prospects ───────────────────────────────
function parseCombineDataTS() {
  const content = fs.readFileSync(COMBINE_DATA_TS, "utf8");
  // Format: "name key": [ht_in, wt, forty, bench, vertical_in, broad_in, hand_raw, arm_raw, wing_raw, ten_s, shuttle_s, cone_s]
  const result = {};
  const entryRe = /"([^"]+)":\[([^\]]*)\]/g;
  let m;
  while ((m = entryRe.exec(content)) !== null) {
    const key = m[1];
    const vals = m[2].split(",").map((v) => {
      v = v.trim();
      if (v === "undefined" || v === "null" || v === "") return null;
      const n = parseFloat(v);
      return isNaN(n) ? null : n;
    });
    // [ht_in, wt, forty, bench, vertical_in, broad_in, hand_raw, arm_raw, wing_raw, ten_s, shuttle_s, cone_s]
    result[key] = {
      ht: vals[0] ?? null,
      wt: vals[1] ?? null,
      forty: vals[2] ?? null,
      bench: vals[3] ?? null,
      vertical: vals[4] ?? null,
      broad: vals[5] != null ? parseBroadRaw(vals[5]) : null,
      shuttle: vals[10] ?? null,
      cone: vals[11] ?? null,
    };
  }
  return result;
}

// broad_in in combine-data.ts is stored as e.g. 905, 1000, 1011 — same FFII format?
// Actually looking at the raw data: "900", "1004", "1005" etc.
// These look like 2023 format: 1004 = 10'04" = 124 in, 905 = 9'05" = 113 in
function parseBroadRaw(v) {
  if (v === null || v === undefined) return null;
  const s = String(Math.round(v));
  if (s.length === 3) {
    const ft = parseInt(s[0]);
    const inch = parseInt(s.slice(1, 3));
    return ft * 12 + inch;
  }
  if (s.length === 4) {
    const ft = parseInt(s.slice(0, 2));
    const inch = parseInt(s.slice(2, 4));
    return ft * 12 + inch;
  }
  // fallback: treat as raw inches if small number
  if (v < 200) return v;
  return null;
}

// ── Position Grouping ─────────────────────────────────────────────────────────
function posGroup(pos) {
  if (!pos) return "unk";
  const p = String(pos).toUpperCase().trim();
  if (["QB"].includes(p)) return "qb";
  if (["RB", "WR", "TE", "FB", "HB"].includes(p)) return "skill";
  if (["OT", "OG", "C", "OL", "T", "G", "IOL", "IL"].includes(p)) return "oline";
  if (["DE", "DT", "NT", "DL", "EDGE", "RUSH"].includes(p)) return "dline";
  if (["LB", "ILB", "OLB", "MLB"].includes(p)) return "lb";
  if (["CB", "DB", "CORNERBACK", "S", "SS", "FS"].includes(p)) return "db";
  if (["K"].includes(p)) return "k";
  if (["P"].includes(p)) return "p";
  if (["LS"].includes(p)) return "ls";
  return "unk";
}

// ── Weighted Distance Computation ─────────────────────────────────────────────
// Weights per field (after scaling)
const WEIGHTS = {
  ht: 1.0,
  wt: 0.05,    // divide wt by 20 before distance
  forty: 3.0,
  vertical: 1.5,
  broad: 0.08, // divide broad by 10 before distance
  bench: 0.3,
  cone: 2.0,
  shuttle: 2.0,
};

// Scale a value for distance comparison
function scaleField(field, val) {
  if (val === null || val === undefined) return null;
  if (field === "wt") return val / 20;
  if (field === "broad") return val / 10;
  return val;
}

function computeSimilarity(current, historical) {
  const fields = ["ht", "wt", "forty", "vertical", "broad", "bench", "cone", "shuttle"];
  let sumWeightedSq = 0;
  let totalWeight = 0;
  let overlappingFields = 0;

  for (const field of fields) {
    const cv = current[field];
    const hv = historical[field];
    if (cv === null || cv === undefined || hv === null || hv === undefined) continue;

    const cs = scaleField(field, cv);
    const hs = scaleField(field, hv);
    const w = WEIGHTS[field];
    const diff = cs - hs;
    sumWeightedSq += w * diff * diff;
    totalWeight += w;
    overlappingFields++;
  }

  if (overlappingFields < 2) return null; // not enough overlap

  // Normalize distance to 0-1 range and convert to similarity
  // Use average weighted squared diff per weight unit
  const avgWeightedSq = sumWeightedSq / totalWeight;
  // Convert to similarity: sim = 1 / (1 + sqrt(avgWeightedSq))
  const dist = Math.sqrt(avgWeightedSq);
  const similarity = 1 / (1 + dist);
  return similarity;
}

// ── Normalize historical record ───────────────────────────────────────────────
function normalizeRecord(r) {
  return {
    name: r.name,
    pos: r.pos,
    school: r.school,
    year: r.year,
    ht: r.ht ?? null,
    wt: r.wt ?? null,
    forty: r.forty ?? null,
    vertical: r.vertical ?? null,
    broad: r.broad ?? null,
    bench: r.bench ?? null,
    cone: r.cone ?? null,
    shuttle: r.shuttle ?? null,
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log("=== Building NFL Combine Historical Database ===\n");

  // 1. Parse all historical data
  console.log("Parsing data sources...");
  const archiveRecords = parseArchiveCSVs();
  const records2023 = parse2023CSVs();
  const records2025 = parse2025xlsx();

  const allHistorical = [...archiveRecords, ...records2023, ...records2025].map(normalizeRecord);
  console.log(`\nTotal historical records: ${allHistorical.length}`);

  // 2. Write historical-combine.json
  fs.writeFileSync(OUT_HISTORICAL, JSON.stringify({ prospects: allHistorical }, null, 2));
  console.log(`\nWrote ${OUT_HISTORICAL}`);

  // 3. Load prospects and combine-data
  const prospectsRaw = JSON.parse(fs.readFileSync("/tmp/prospects.json", "utf8"));
  const combineData = parseCombineDataTS();

  console.log(`\nLoaded ${prospectsRaw.length} prospects`);
  console.log(`Loaded ${Object.keys(combineData).length} combine entries`);

  // 4. Build group index for historical prospects
  const groupIndex = {};
  for (const rec of allHistorical) {
    const g = posGroup(rec.pos);
    if (!groupIndex[g]) groupIndex[g] = [];
    groupIndex[g].push(rec);
  }
  for (const [g, recs] of Object.entries(groupIndex)) {
    console.log(`  ${g}: ${recs.length} historical`);
  }

  // 5. Match each prospect
  console.log("\nMatching prospects...");
  const matches = {};
  let matched = 0;
  let noData = 0;
  let noGroup = 0;

  for (const [id, name, pos, school] of prospectsRaw) {
    // Look up combine data by normalized name
    const key = name.toLowerCase()
      .replace(/\bj[rR]\b\.?/g, "")
      .replace(/\b(ii|iii|iv|v)\b/gi, "")
      .replace(/[^a-z ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Try multiple key variations
    const keyVariants = [
      key,
      name.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim(),
      // strip suffixes
      name.toLowerCase().replace(/\s+(jr|sr|ii|iii|iv|v)\.?$/i, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim(),
    ];

    let currentData = null;
    for (const kv of keyVariants) {
      if (combineData[kv]) { currentData = combineData[kv]; break; }
    }

    if (!currentData) {
      // Also try removing periods and apostrophes
      const altKey = name.toLowerCase().replace(/['.]/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
      if (combineData[altKey]) currentData = combineData[altKey];
    }

    if (!currentData) {
      // Fuzzy fallback: normalize hyphens to space, replace multiple spaces
      const fuzzyKey = name.toLowerCase().replace(/-/g, " ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
      // Try partial match: look for combine key that starts-with first+last name
      const parts = fuzzyKey.split(" ").filter((p) => p.length > 1);
      if (parts.length >= 2) {
        const first = parts[0];
        const last = parts[parts.length - 1];
        for (const ck of Object.keys(combineData)) {
          if (ck.startsWith(first) && ck.includes(last)) {
            currentData = combineData[ck];
            break;
          }
        }
      }
    }

    const current = currentData || { ht: null, wt: null, forty: null, vertical: null, broad: null, bench: null, cone: null, shuttle: null };

    // Check if we have any measurable data at all
    const hasAnyData = Object.values(current).some((v) => v !== null);

    if (!hasAnyData) {
      noData++;
    }

    // Get historical group
    const group = posGroup(pos);
    const candidates = groupIndex[group] || [];

    if (candidates.length === 0) {
      noGroup++;
    }

    // Find top 3 matches
    const scored = [];
    for (const hist of candidates) {
      const sim = computeSimilarity(current, hist);
      if (sim !== null) {
        scored.push({ ...hist, similarity: sim });
      }
    }

    // Sort by similarity descending, take top 3
    scored.sort((a, b) => b.similarity - a.similarity);
    const top3 = scored.slice(0, 3).map((r) => ({
      name: r.name,
      pos: r.pos,
      school: r.school,
      year: r.year,
      ht: r.ht,
      wt: r.wt,
      forty: r.forty,
      vertical: r.vertical,
      broad: r.broad,
      bench: r.bench,
      cone: r.cone,
      shuttle: r.shuttle,
      similarity: Math.round(r.similarity * 10000) / 10000,
    }));

    matches[String(id)] = top3;
    if (top3.length > 0) matched++;
  }

  console.log(`\nResults:`);
  console.log(`  Prospects with matches: ${matched}/${prospectsRaw.length}`);
  console.log(`  Prospects with no combine data: ${noData}`);
  console.log(`  Prospects with no historical group: ${noGroup}`);

  // 6. Write combine-matches.json
  fs.writeFileSync(OUT_MATCHES, JSON.stringify(matches, null, 2));
  console.log(`\nWrote ${OUT_MATCHES}`);

  // Print a few samples
  console.log("\n=== Sample Matches ===");
  for (const [id, name, pos] of prospectsRaw.slice(0, 3)) {
    console.log(`\n[${id}] ${name} (${pos}):`);
    const m = matches[String(id)];
    if (m && m.length) {
      for (const hit of m) {
        console.log(`  → ${hit.name} (${hit.pos}, ${hit.year}) sim=${hit.similarity}`);
      }
    } else {
      console.log("  → No matches found");
    }
  }

  console.log("\n=== Done ===");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
