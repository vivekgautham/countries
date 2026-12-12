import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HERITAGE_2026_URL =
  "https://static.heritage.org/index/data/2026/2026_indexofeconomicfreedom_data.xlsx";
const QOG_JAN26_URL = "https://www.qogdata.pol.gu.se/data/qog_std_cs_jan26.csv";
const IMF_GOV_EXP_URL =
  "https://www.imf.org/external/datamapper/api/v1/G_X_G01_GDP_PT";

const OUTPUT_PATH = path.resolve(__dirname, "../src/data/economicSystem.json");
const COUNTRIES_PATH = path.resolve(__dirname, "../src/data/countries.json");

/**
 * Formal single-party Marxist-Leninist states per CIA World Factbook &
 * Bjørnskov-Rode Regime Data (QoG `br_com = 1`).
 */
const MARXIST_LENINIST_ISO3 = new Set(["PRK", "CUB", "CHN", "VNM", "LAO"]);

/**
 * Direct Heritage 2026 country name (lowercased, normalized quotes) -> ISO2 code
 * for names that differ from `countries.json`.
 */
const HERITAGE_NAME_TO_ISO2 = {
  "the bahamas": "BS",
  burma: "MM",
  "cabo verde": "CV",
  "democratic republic of congo": "CD",
  "republic of congo": "CG",
  "côte d'ivoire": "CI",
  "czech republic": "CZ",
  "the gambia": "GM",
  "kyrgyz republic": "KG",
  pakistan: "PK",
  turkey: "TR",
  kosovo: "XK",
  taiwan: "TW",
  "south korea": "KR",
  "north korea": "KP",
  russia: "RU",
  "united states": "US",
  "united kingdom": "GB",
  eswatini: "SZ",
  "são tomé and príncipe": "ST",
  "timor-leste": "TL",
  "brunei darussalam": "BN",
  "slovak republic": "SK",
  "saint lucia": "LC",
  "saint vincent and the grenadines": "VC",
  "bosnia and herzegovina": "BA",
  "trinidad and tobago": "TT",
  "papua new guinea": "PG",
  "central african republic": "CF",
  "dominican republic": "DO",
  "equatorial guinea": "GQ",
  "solomon islands": "SB",
  "united arab emirates": "AE",
};

/**
 * IMF DataMapper uses a few non-ISO3 codes (e.g. UVK for Kosovo).
 */
const ISO2_TO_IMF_CODE = {
  XK: "UVK",
};

/**
 * Minimal zero-dependency ZIP archive reader (sufficient for standard .xlsx files).
 */
function unzipEntries(buf) {
  const entries = {};
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid XLSX/ZIP archive: EOCD signature not found");
  }

  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const cdEntries = buf.readUInt16LE(eocdOffset + 10);

  let pos = cdOffset;
  for (let i = 0; i < cdEntries; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localHeaderOffset = buf.readUInt32LE(pos + 42);
    const name = buf.toString("utf8", pos + 46, pos + 46 + nameLen);
    pos += 46 + nameLen + extraLen + commentLen;

    const lNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const lExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compressed = buf.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      entries[name] = compressed;
    } else if (method === 8) {
      entries[name] = zlib.inflateRawSync(compressed);
    }
  }

  return entries;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function parseHeritageXlsx(buf) {
  const entries = unzipEntries(buf);
  const ssXml = entries["xl/sharedStrings.xml"].toString("utf8");
  const strings = [];
  for (const m of ssXml.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g)) {
    const texts = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) =>
      decodeXmlEntities(t[1]),
    );
    strings.push(texts.join(""));
  }

  const sheetXml = entries["xl/worksheets/sheet1.xml"].toString("utf8");
  const rows = [];
  for (const rm of sheetXml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = {};
    for (const cm of rm[1].matchAll(/<c\s+([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attrs = cm[1];
      const refM = attrs.match(/r="([A-Z]+)\d+"/);
      if (!refM) continue;
      const col = refM[1];
      const tM = attrs.match(/t="([^"]+)"/);
      const vM = cm[2].match(/<v>([\s\S]*?)<\/v>/);
      if (!vM) continue;
      let val = vM[1];
      if (tM && tM[1] === "s") {
        val = strings[Number(val)];
      }
      cells[col] = val;
    }
    rows.push(cells);
  }
  return rows;
}

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function parseNum(val) {
  if (
    val === undefined ||
    val === null ||
    val === "" ||
    val === "N/A" ||
    val === "NA"
  ) {
    return null;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function normalizeName(name) {
  return name.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
}

function clamp(v, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v));
}

function scaleLinear(v, minVal, maxVal) {
  return clamp(((v - minVal) / (maxVal - minVal)) * 100);
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function classifySystem({
  capitalism,
  socialism,
  communism,
  isMarxistLeninist,
  isCommunistRegime,
}) {
  if (isMarxistLeninist) {
    if (capitalism < 20) return "Totalitarian Command Economy";
    if (capitalism < 40) return "Socialist Command State";
    return "Market-Socialist Communist State";
  }
  if (isCommunistRegime) {
    return "State-Controlled Socialist Economy";
  }
  if (capitalism >= 72 && socialism >= 62) {
    return "Social Market Capitalism";
  }
  if (capitalism >= 72 && socialism < 38) {
    return "Free-Market Capitalism";
  }
  if (capitalism >= 68) {
    return "Mixed Market Capitalism";
  }
  if (communism >= 22 && capitalism < 45) {
    return "State-Dominated Economy";
  }
  if (socialism >= 60) {
    return "Social Welfare Mixed Economy";
  }
  if (capitalism >= 52) {
    return "Mixed Market Economy";
  }
  return "State-Regulated Developing Economy";
}

async function main() {
  console.log("Fetching verified economic system datasets...");

  const [heritageRes, qogRes, imfRes] = await Promise.all([
    fetch(HERITAGE_2026_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CountriesAtlas/1.0)",
      },
    }),
    fetch(QOG_JAN26_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CountriesAtlas/1.0)",
      },
    }),
    fetch(IMF_GOV_EXP_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CountriesAtlas/1.0)",
      },
    }),
  ]);

  if (!heritageRes.ok) {
    throw new Error(`Heritage fetch failed: ${heritageRes.status}`);
  }
  if (!qogRes.ok) {
    throw new Error(`QoG fetch failed: ${qogRes.status}`);
  }
  if (!imfRes.ok) {
    throw new Error(`IMF fetch failed: ${imfRes.status}`);
  }

  const countries = JSON.parse(fs.readFileSync(COUNTRIES_PATH, "utf8"));
  const nameToIso2 = new Map();
  for (const c of countries) {
    if (c.name) nameToIso2.set(normalizeName(c.name), c.code.toUpperCase());
    if (c.officialName) {
      nameToIso2.set(normalizeName(c.officialName), c.code.toUpperCase());
    }
  }

  // 1. Parse Heritage Foundation 2026 Index of Economic Freedom
  const heritageBuf = Buffer.from(await heritageRes.arrayBuffer());
  const heritageRows = parseHeritageXlsx(heritageBuf);
  const heritageByIso2 = new Map();
  let heritageUnmatched = [];

  for (const r of heritageRows.slice(2)) {
    if (!r.A) continue;
    const normName = normalizeName(r.A);
    const iso2 = HERITAGE_NAME_TO_ISO2[normName] || nameToIso2.get(normName);
    if (!iso2) {
      heritageUnmatched.push(r.A);
      continue;
    }
    heritageByIso2.set(iso2, {
      overall: parseNum(r.C),
      propertyRights: parseNum(r.D),
      taxBurden: parseNum(r.G),
      govSpending: parseNum(r.H),
      businessFreedom: parseNum(r.J),
      tradeFreedom: parseNum(r.M),
      investmentFreedom: parseNum(r.N),
      financialFreedom: parseNum(r.O),
    });
  }
  console.log(
    `Parsed Heritage 2026: ${heritageByIso2.size} matched` +
      (heritageUnmatched.length
        ? ` (unmatched: ${heritageUnmatched.join(", ")})`
        : ""),
  );

  // 2. Parse University of Gothenburg QoG Standard Cross-Section (Jan 2026)
  const qogText = await qogRes.text();
  const qogLines = qogText.split(/\r?\n/).filter(Boolean);
  const qogHeaders = parseCsvLine(qogLines[0]);
  const colIdx = (name) => qogHeaders.indexOf(name);

  const qogByIso3 = new Map();
  for (let i = 1; i < qogLines.length; i++) {
    const vals = parseCsvLine(qogLines[i]);
    const iso3 = vals[colIdx("ccodealp")]?.trim().toUpperCase();
    if (!iso3) continue;
    qogByIso3.set(iso3, {
      fi_index: parseNum(vals[colIdx("fi_index")]),
      fi_legprop: parseNum(vals[colIdx("fi_legprop")]),
      br_com: parseNum(vals[colIdx("br_com")]),
      ictd_taxinsc: parseNum(vals[colIdx("ictd_taxinsc")]),
      wdi_dgovhexp: parseNum(vals[colIdx("wdi_dgovhexp")]),
      wdi_chexppgdp: parseNum(vals[colIdx("wdi_chexppgdp")]),
      vdem_egal: parseNum(vals[colIdx("vdem_egal")]),
      vdem_libdem: parseNum(vals[colIdx("vdem_libdem")]),
    });
  }
  console.log(`Parsed QoG Jan 2026: ${qogByIso3.size} countries`);

  // 3. Parse IMF General Government Total Expenditure (% of GDP)
  const imfJson = await imfRes.json();
  const imfExpMap = imfJson?.values?.G_X_G01_GDP_PT || {};
  const getImfExp = (iso2, iso3) => {
    const key = ISO2_TO_IMF_CODE[iso2] || iso3;
    const series = key ? imfExpMap[key] : null;
    if (!series) return null;
    const years = Object.keys(series)
      .map(Number)
      .filter((y) => y <= 2025 && Number.isFinite(series[y]))
      .sort((a, b) => b - a);
    if (!years.length) return null;
    return { val: series[years[0]], year: years[0] };
  };

  // 4. Compute composite independent 0-100 scores for every country
  const output = {};

  for (const c of countries) {
    const iso2 = c.code.toUpperCase();
    const iso3 = c.code3 ? c.code3.toUpperCase() : "";
    const h = heritageByIso2.get(iso2) || null;
    const q = (iso3 && qogByIso3.get(iso3)) || null;
    const imf = getImfExp(iso2, iso3);

    // --- A. CAPITALISM (0-100) ---
    // Blend of Heritage 2026 market pillars (Property, Business, Trade, Investment, Financial)
    // + Heritage Overall + Fraser Institute EFW (fi_index * 10).
    const marketPillars = h
      ? [
          h.propertyRights,
          h.businessFreedom,
          h.tradeFreedom,
          h.investmentFreedom,
          h.financialFreedom,
        ].filter((x) => x !== null)
      : [];
    const hMarket = marketPillars.length
      ? marketPillars.reduce((a, b) => a + b, 0) / marketPillars.length
      : null;
    const hCap =
      hMarket !== null && h?.overall !== null
        ? 0.65 * hMarket + 0.35 * h.overall
        : (h?.overall ?? hMarket);
    const fCap = q?.fi_index != null ? q.fi_index * 10 : null;

    let capitalismRaw = null;
    if (hCap !== null && fCap !== null) {
      capitalismRaw = 0.55 * hCap + 0.45 * fCap;
    } else {
      capitalismRaw = hCap ?? fCap;
    }

    // --- B. SOCIALISM (0-100) ---
    // Measures public welfare state, social redistribution, and public sector share:
    // 1. IMF General Government Expenditure % GDP (fallback: 100 - Heritage Gov Spending)
    // 2. ICTD/UNU-WIDER Total Tax & Social Contributions % GDP (fallback: 100 - Heritage Tax Burden)
    // 3. World Bank Public Share of Total Health Spending (%)
    // 4. V-Dem Egalitarian Component (equal public access to health, education, welfare)
    const socParts = [];
    const addSoc = (val, weight) => {
      if (val !== null && val !== undefined && Number.isFinite(val)) {
        socParts.push([val, weight]);
      }
    };

    if (imf) {
      addSoc(scaleLinear(imf.val, 12, 58), 0.38);
    } else if (h?.govSpending != null) {
      addSoc(clamp(100 - h.govSpending), 0.38);
    }

    if (q?.ictd_taxinsc != null) {
      addSoc(scaleLinear(q.ictd_taxinsc, 6, 48), 0.28);
    } else if (h?.taxBurden != null) {
      addSoc(clamp(100 - h.taxBurden), 0.28);
    }

    let publicHealthSharePct = null;
    if (
      q?.wdi_dgovhexp != null &&
      q?.wdi_chexppgdp != null &&
      q.wdi_chexppgdp > 0
    ) {
      publicHealthSharePct = clamp(
        (q.wdi_dgovhexp / q.wdi_chexppgdp) * 100,
        0,
        100,
      );
      addSoc(scaleLinear(publicHealthSharePct, 25, 90), 0.17);
    }

    if (q?.vdem_egal != null) {
      addSoc(clamp(q.vdem_egal * 100), 0.17);
    }

    const socialismRaw = socParts.length
      ? socParts.reduce((acc, [v, w]) => acc + v * w, 0) /
        socParts.reduce((acc, [, w]) => acc + w, 0)
      : null;

    // --- C. COMMUNISM (0-100) ---
    // Measures Marxist-Leninist single-party governance (Bjørnskov-Rode br_com & CIA Factbook)
    // combined with direct state command/ownership over property, business, investment, and finance.
    const ctrlPillars = h
      ? [
          h.propertyRights,
          h.businessFreedom,
          h.investmentFreedom,
          h.financialFreedom,
        ].filter((x) => x !== null)
      : [];
    const stateControl = ctrlPillars.length
      ? 100 - ctrlPillars.reduce((a, b) => a + b, 0) / ctrlPillars.length
      : q?.fi_legprop != null
        ? 100 - q.fi_legprop * 10
        : null;

    const isMarxistLeninist = MARXIST_LENINIST_ISO3.has(iso3);
    const isCommunistRegime = isMarxistLeninist || q?.br_com === 1;

    let communismRaw = null;
    if (stateControl !== null) {
      if (isMarxistLeninist) {
        communismRaw = clamp(50 + 0.5 * stateControl);
      } else if (isCommunistRegime) {
        communismRaw = clamp(30 + 0.45 * stateControl);
      } else {
        let base = stateControl * 0.18;
        // Closed authoritarian command economies without formal ML party (e.g. Eritrea, Turkmenistan)
        if (
          q?.vdem_libdem != null &&
          q.vdem_libdem < 0.12 &&
          stateControl >= 70
        ) {
          base += (stateControl - 65) * 0.45;
        }
        communismRaw = clamp(base);
      }
    }

    if (
      capitalismRaw === null ||
      socialismRaw === null ||
      communismRaw === null
    ) {
      continue;
    }

    const capitalism = Math.round(clamp(capitalismRaw));
    const socialism = Math.round(clamp(socialismRaw));
    const communism = Math.round(clamp(communismRaw));

    const metrics = {};
    const sources = [];

    if (h) {
      if (h.overall != null) metrics.heritageScore = round1(h.overall);
      if (h.propertyRights != null) {
        metrics.heritagePropertyRights = round1(h.propertyRights);
      }
      sources.push("Heritage Foundation (2026)");
    }
    if (q?.fi_index != null) {
      metrics.fraserScore = round2(q.fi_index);
      sources.push("Fraser Institute EFW via QoG (2026)");
    }
    if (imf) {
      metrics.govExpenditurePctGdp = round1(imf.val);
      metrics.govExpenditureYear = imf.year;
      sources.push(`IMF WEO (${imf.year})`);
    }
    if (q?.ictd_taxinsc != null) {
      metrics.taxRevenuePctGdp = round1(q.ictd_taxinsc);
      sources.push("ICTD/UNU-WIDER via QoG");
    }
    if (publicHealthSharePct != null) {
      metrics.publicHealthSharePct = Math.round(publicHealthSharePct);
    }
    if (q?.vdem_egal != null) {
      metrics.vdemEgalitarian = round2(q.vdem_egal);
      sources.push("V-Dem / Bjørnskov-Rode (QoG 2026)");
    } else if (q?.br_com != null) {
      sources.push("Bjørnskov-Rode Regime Data (QoG 2026)");
    }
    if (isCommunistRegime) metrics.isCommunistRegime = true;
    if (isMarxistLeninist) metrics.isMarxistLeninist = true;

    output[iso2] = {
      capitalism,
      socialism,
      communism,
      classification: classifySystem({
        capitalism,
        socialism,
        communism,
        isMarxistLeninist,
        isCommunistRegime,
      }),
      dataYear: 2026,
      metrics,
      sources,
    };
  }

  // Sort keys alphabetically for clean git diffs
  const sortedOutput = {};
  for (const key of Object.keys(output).sort()) {
    sortedOutput[key] = output[key];
  }

  fs.writeFileSync(
    OUTPUT_PATH,
    `${JSON.stringify(sortedOutput, null, 2)}\n`,
    "utf8",
  );
  console.log(
    `Wrote ${Object.keys(sortedOutput).length} countries to ${OUTPUT_PATH}`,
  );
}

main().catch((err) => {
  console.error("Error updating economic system data:", err);
  process.exit(1);
});
