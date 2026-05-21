# CleanFlow — Data Cleaning & Reporting Automation

Automated data cleaning pipeline with visual reporting. Built with React + Vite + Recharts. Runs entirely in the browser — no backend needed.

---

## Features

| Feature | Detail |
|---|---|
| **Dirty Data Generator** | 215 records with intentional nulls, duplicates, outliers, inconsistent strings |
| **Step 1 — Normalize** | Fix null-like strings (NULL, N/A, empty), trim whitespace, title-case |
| **Step 2 — Duplicates** | Detect and remove duplicate rows by composite key |
| **Step 3 — Missing Values** | Numeric → median fill; String → mode fill |
| **Step 4 — Outliers** | IQR (1.5× rule) — cap salary, age, performance score |
| **Step 5 — Drop Invalid** | Remove unresolvable rows |
| **Audit Log** | Full step-by-step cleaning report with counts |
| **Data Profiler** | Per-column stats: missing %, unique, min, max, mean, median |
| **Before/After Toggle** | Raw vs Clean view on Profile and Data tabs |
| **Export** | Download cleaned data as CSV |
| **Charts** | Missing by column, issues by type, salary/dept, age dist, score dist, gender |

---

## Tech Stack

- **React 18** + **Vite**
- **Recharts** — charts
- **PapaParse** — CSV parsing + export
- **SheetJS** — Excel parsing
- **Lucide React** — icons

---

## Getting Started

```bash
git clone https://github.com/YOUR_USERNAME/data-cleaning-dashboard.git
cd data-cleaning-dashboard
npm install
npm run dev
```

Open http://localhost:5173

---

## Tabs

| Tab | Content |
|---|---|
| Overview | KPIs, missing values chart, issues pie, gender breakdown |
| Profile | Per-column statistics, raw vs clean toggle |
| Report | Audit log + salary/dept, age distribution, score distribution |
| Data | Raw and clean data table with search |

---

## Cleaning Pipeline (cleaner.js)

```
Raw Data
  → Normalize strings & null-like values
  → Remove duplicates (composite key)
  → Fill missing values (median / mode)
  → Cap outliers (IQR 1.5× rule)
  → Drop unresolvable rows
  → Clean Data + Audit Log
```

---

## Project Structure

```
data-cleaning-dashboard/
├── src/
│   ├── components/
│   │   ├── AuditLog.jsx
│   │   └── DataTable.jsx
│   ├── data/
│   │   └── dirtyData.js      # Dirty data generator
│   ├── utils/
│   │   ├── cleaner.js        # Full cleaning pipeline
│   │   └── fileParser.js
│   ├── App.jsx
│   └── App.css
├── index.html
└── package.json
```

---

## License

MIT
