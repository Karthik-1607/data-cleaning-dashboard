import React, { useState } from "react";

const COLS = ["id","name","age","gender","city","department","salary","performanceScore","joiningDate"];

export default function DataTable({ rawData, cleanData, mode }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const PER = 12;
  const data = mode === "raw" ? rawData : cleanData;

  const filtered = data.filter(r =>
    COLS.some(c => String(r[c] ?? "").toLowerCase().includes(search.toLowerCase()))
  );
  const pages = Math.ceil(filtered.length / PER);
  const rows = filtered.slice(page * PER, page * PER + PER);

  function cellClass(col, val) {
    if (val === null || val === undefined || val === "") return "cell-null";
    if (col === "salary" && Number(val) < 0) return "cell-bad";
    if (col === "age" && Number(val) > 100) return "cell-bad";
    if (col === "performanceScore" && Number(val) > 100) return "cell-bad";
    return "";
  }

  function display(val) {
    if (val === null || val === undefined || val === "") return <span className="null-badge">NULL</span>;
    return String(val);
  }

  return (
    <div className="table-wrap">
      <div className="table-toolbar">
        <input className="search-input" placeholder="Search…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }} />
        <span className="row-count">{filtered.length} rows</span>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>{COLS.map(c => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {COLS.map(c => (
                  <td key={c} className={cellClass(c, r[c])}>{display(r[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pagination">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span>{page + 1} / {pages}</span>
          <button disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
