// ── Data Cleaning Pipeline ──

const NULL_STRINGS = new Set(["null","none","n/a","na","#n/a","","undefined","nan","-"]);

function isNullLike(val) {
  if (val === null || val === undefined) return true;
  return NULL_STRINGS.has(String(val).trim().toLowerCase());
}

function normalizeString(val) {
  if (isNullLike(val)) return null;
  return String(val).trim().toLowerCase().replace(/\s+/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

function iqrBounds(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  return { lower: q1 - 1.5 * iqr, upper: q3 + 1.5 * iqr };
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function mode(values) {
  const freq = {};
  values.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0];
}

// ── Profile raw data ──
export function profileData(rows) {
  if (!rows.length) return {};
  const cols = Object.keys(rows[0]);
  const profile = {};

  cols.forEach(col => {
    const vals = rows.map(r => r[col]);
    const missing = vals.filter(v => isNullLike(v)).length;
    const nonNull = vals.filter(v => !isNullLike(v));
    const numeric = nonNull.map(v => Number(v)).filter(v => !isNaN(v));
    const isNum = numeric.length > nonNull.length * 0.7;

    profile[col] = {
      col,
      total: vals.length,
      missing,
      missingPct: ((missing / vals.length) * 100).toFixed(1),
      unique: new Set(nonNull.map(v => String(v).trim().toLowerCase())).size,
      isNumeric: isNum,
      ...(isNum && numeric.length ? {
        min: Math.min(...numeric),
        max: Math.max(...numeric),
        mean: parseFloat((numeric.reduce((a, b) => a + b, 0) / numeric.length).toFixed(2)),
        median: parseFloat(median(numeric).toFixed(2)),
      } : {}),
    };
  });

  return profile;
}

// ── Main cleaning pipeline ──
export function cleanData(rows) {
  const log = [];
  let data = rows.map(r => ({ ...r }));
  const originalCount = data.length;

  // Step 1 — Normalize strings + null-like values
  const stringCols = ["name", "gender", "city", "department", "joiningDate"];
  let nullFixed = 0;
  data = data.map(row => {
    const r = { ...row };
    stringCols.forEach(col => {
      if (col in r) {
        const orig = r[col];
        const norm = normalizeString(orig);
        if (norm !== orig) nullFixed++;
        r[col] = norm;
      }
    });
    // Also null-ify numeric nulls
    ["age","salary","performanceScore"].forEach(col => {
      if (col in r && isNullLike(r[col])) { r[col] = null; nullFixed++; }
    });
    return r;
  });
  log.push({ step: "Normalize Strings & Nulls", detail: `Fixed ${nullFixed} null-like / inconsistent values`, affected: nullFixed, type: "normalize" });

  // Step 2 — Remove duplicates (by name + department + joiningDate)
  const seen = new Set();
  const beforeDup = data.length;
  data = data.filter(row => {
    const key = `${row.name}|${row.department}|${row.joiningDate}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const dupRemoved = beforeDup - data.length;
  log.push({ step: "Remove Duplicates", detail: `Removed ${dupRemoved} duplicate rows`, affected: dupRemoved, type: "duplicate" });

  // Step 3 — Handle missing values
  // Numeric: fill with median; String: fill with mode
  const numCols = ["age","salary","performanceScore"];
  const strFillCols = ["gender","city","department"];
  let missingFilled = 0;

  numCols.forEach(col => {
    const vals = data.map(r => r[col]).filter(v => v !== null && !isNaN(Number(v))).map(Number);
    const med = median(vals);
    data = data.map(r => {
      if (r[col] === null || isNaN(Number(r[col]))) { missingFilled++; return { ...r, [col]: parseFloat(med.toFixed(2)) }; }
      return r;
    });
  });

  strFillCols.forEach(col => {
    const vals = data.map(r => r[col]).filter(v => v !== null && v !== "");
    const mod = mode(vals);
    data = data.map(r => {
      if (!r[col]) { missingFilled++; return { ...r, [col]: mod || "Unknown" }; }
      return r;
    });
  });

  // Fill missing name
  data = data.map((r, i) => {
    if (!r.name) { missingFilled++; return { ...r, name: `Customer ${i + 1}` }; }
    return r;
  });

  log.push({ step: "Fill Missing Values", detail: `Filled ${missingFilled} missing values (numeric→median, string→mode)`, affected: missingFilled, type: "missing" });

  // Step 4 — Outlier detection & capping (IQR)
  let outliersCapped = 0;
  numCols.forEach(col => {
    const vals = data.map(r => Number(r[col])).filter(v => !isNaN(v));
    const { lower, upper } = iqrBounds(vals);
    data = data.map(r => {
      const v = Number(r[col]);
      if (!isNaN(v) && (v < lower || v > upper)) {
        outliersCapped++;
        return { ...r, [col]: parseFloat(Math.max(lower, Math.min(upper, v)).toFixed(2)) };
      }
      return r;
    });
  });
  log.push({ step: "Cap Outliers (IQR)", detail: `Capped ${outliersCapped} outliers using 1.5×IQR rule`, affected: outliersCapped, type: "outlier" });

  // Step 5 — Drop rows still missing critical fields
  const beforeDrop = data.length;
  data = data.filter(r => r.name && r.salary > 0);
  const dropped = beforeDrop - data.length;
  if (dropped > 0) log.push({ step: "Drop Invalid Rows", detail: `Dropped ${dropped} rows with unresolvable missing critical fields`, affected: dropped, type: "drop" });

  const totalIssues = dupRemoved + missingFilled + outliersCapped + dropped + nullFixed;

  return {
    cleaned: data,
    log,
    stats: {
      originalCount,
      cleanedCount: data.length,
      dupRemoved,
      missingFilled,
      outliersCapped,
      nullFixed,
      dropped,
      totalIssues,
    },
  };
}

// ── Aggregations for charts ──
export function getSalaryByDept(data) {
  const map = {};
  data.forEach(r => {
    if (!map[r.department]) map[r.department] = { dept: r.department, total: 0, count: 0 };
    map[r.department].total += Number(r.salary) || 0;
    map[r.department].count++;
  });
  return Object.values(map)
    .map(d => ({ name: d.dept, avgSalary: Math.round(d.total / d.count), count: d.count }))
    .sort((a, b) => b.avgSalary - a.avgSalary);
}

export function getAgeDistribution(data) {
  const buckets = { "18-25": 0, "26-35": 0, "36-45": 0, "46-55": 0, "56+": 0 };
  data.forEach(r => {
    const a = Number(r.age);
    if (a <= 25) buckets["18-25"]++;
    else if (a <= 35) buckets["26-35"]++;
    else if (a <= 45) buckets["36-45"]++;
    else if (a <= 55) buckets["46-55"]++;
    else buckets["56+"]++;
  });
  return Object.entries(buckets).map(([range, count]) => ({ range, count }));
}

export function getGenderBreakdown(data) {
  const map = {};
  data.forEach(r => {
    const g = r.gender || "Unknown";
    map[g] = (map[g] || 0) + 1;
  });
  return Object.entries(map).map(([name, value]) => ({ name, value }));
}

export function getMissingByColumn(profile) {
  return Object.values(profile)
    .filter(p => p.col !== "id")
    .map(p => ({ col: p.col, missing: p.missing, pct: parseFloat(p.missingPct) }))
    .sort((a, b) => b.missing - a.missing);
}

export function getScoreDistribution(data) {
  const buckets = { "0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0 };
  data.forEach(r => {
    const s = Number(r.performanceScore);
    if (s <= 20) buckets["0-20"]++;
    else if (s <= 40) buckets["21-40"]++;
    else if (s <= 60) buckets["41-60"]++;
    else if (s <= 80) buckets["61-80"]++;
    else buckets["81-100"]++;
  });
  return Object.entries(buckets).map(([range, count]) => ({ range, count }));
}
