import React, { useState, useMemo, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, LineChart, Line,
  ResponsiveContainer, Legend
} from "recharts";
import { Upload, RefreshCw, Download, Database, ShieldCheck, AlertTriangle, FileSearch, Table2 } from "lucide-react";
import { generateDirtyData } from "./data/dirtyData";
import { parseFile, exportToCSV, fmt } from "./utils/fileParser";
import { cleanData, profileData, getSalaryByDept, getAgeDistribution, getGenderBreakdown, getMissingByColumn, getScoreDistribution } from "./utils/cleaner";
import AuditLog from "./components/AuditLog";
import DataTable from "./components/DataTable";
import "./App.css";

const PALETTE = ["#6366f1","#22d3ee","#f59e0b","#10b981","#f43f5e","#a78bfa","#fb923c"];

export default function App() {
  const [rawData, setRawData] = useState(() => generateDirtyData(200));
  const [fileLabel, setFileLabel] = useState("Built-in: 215 dirty records generated");
  const [dragging, setDragging] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [tableMode, setTableMode] = useState("raw");

  const rawProfile = useMemo(() => profileData(rawData), [rawData]);
  const { cleaned, log, stats } = useMemo(() => cleanData(rawData), [rawData]);
  const cleanProfile = useMemo(() => profileData(cleaned), [cleaned]);

  const salaryByDept = useMemo(() => getSalaryByDept(cleaned), [cleaned]);
  const ageDist = useMemo(() => getAgeDistribution(cleaned), [cleaned]);
  const genderBreakdown = useMemo(() => getGenderBreakdown(cleaned), [cleaned]);
  const missingByCol = useMemo(() => getMissingByColumn(rawProfile), [rawProfile]);
  const scoreDist = useMemo(() => getScoreDistribution(cleaned), [cleaned]);

  const handleFile = useCallback(async (file) => {
    setFileLoading(true); setFileError("");
    try {
      const parsed = await parseFile(file);
      if (!parsed.length) throw new Error("No valid rows.");
      setRawData(parsed);
      setFileLabel(`${file.name} (${parsed.length} rows)`);
    } catch (e) { setFileError(e.message); }
    finally { setFileLoading(false); }
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const reloadDummy = () => {
    const d = generateDirtyData(200);
    setRawData(d);
    setFileLabel(`Built-in: ${d.length} dirty records generated`);
    setFileError("");
  };

  const KPICard = ({ label, value, sub, icon: Icon, color }) => (
    <div className="kpi-card" style={{ "--accent": color }}>
      <div className="kpi-icon"><Icon size={19} /></div>
      <div className="kpi-body">
        <span className="kpi-label">{label}</span>
        <span className="kpi-value">{value}</span>
        {sub && <span className="kpi-sub">{sub}</span>}
      </div>
    </div>
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="custom-tooltip">
        <p className="tt-label">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: <b>{typeof p.value === "number" && p.value > 999 ? fmt(p.value) : p.value}</b></p>
        ))}
      </div>
    );
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo"><Database size={21} />CleanFlow</div>
          <span className="file-label">{fileLabel}</span>
        </div>
        <nav className="tabs">
          {[
            { id: "overview", icon: <ShieldCheck size={13} />, label: "Overview" },
            { id: "profile",  icon: <FileSearch size={13} />, label: "Profile" },
            { id: "report",   icon: <AlertTriangle size={13} />, label: "Report" },
            { id: "table",    icon: <Table2 size={13} />, label: "Data" },
          ].map(t => (
            <button key={t.id} className={activeTab === t.id ? "tab active" : "tab"} onClick={() => setActiveTab(t.id)}>
              {t.icon}{t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* UPLOAD */}
      <div className={`upload-zone ${dragging ? "drag-over" : ""}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}>
        <Upload size={14} />
        <span>Drop CSV / Excel or</span>
        <label className="upload-btn">Browse<input type="file" accept=".csv,.xlsx,.xls" hidden onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); }} /></label>
        <button className="icon-btn" onClick={reloadDummy}><RefreshCw size={12} /> Reload Demo</button>
        <button className="icon-btn export" onClick={() => exportToCSV(cleaned, "cleaned_data.csv")}><Download size={12} /> Export Clean CSV</button>
        {fileLoading && <span className="loading-dot">Processing…</span>}
        {fileError && <span className="err">{fileError}</span>}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div>
          <section className="kpi-row">
            <KPICard label="Raw Records" value={stats.originalCount.toLocaleString()} icon={Database} color="#6366f1" />
            <KPICard label="Clean Records" value={stats.cleanedCount.toLocaleString()} sub={`-${stats.dupRemoved} duplicates`} icon={ShieldCheck} color="#10b981" />
            <KPICard label="Issues Fixed" value={stats.totalIssues.toLocaleString()} sub="across all steps" icon={AlertTriangle} color="#f59e0b" />
            <KPICard label="Outliers Capped" value={stats.outliersCapped.toLocaleString()} sub="IQR method" icon={AlertTriangle} color="#f43f5e" />
          </section>

          <div className="charts-grid">
            <div className="chart-card wide">
              <h3>Missing Values by Column — Before Cleaning</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={missingByCol}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
                  <XAxis dataKey="col" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="missing" name="Missing" fill="#f43f5e" radius={[4,4,0,0]} />
                  <Bar dataKey="pct" name="Missing %" fill="#f59e0b" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h3>Issues Fixed by Type</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={[
                      { name: "Null/String Fix", value: stats.nullFixed },
                      { name: "Duplicates", value: stats.dupRemoved },
                      { name: "Missing Filled", value: stats.missingFilled },
                      { name: "Outliers Capped", value: stats.outliersCapped },
                      { name: "Rows Dropped", value: stats.dropped },
                    ].filter(d => d.value > 0)}
                    dataKey="value" nameKey="name" cx="50%" cy="50%"
                    outerRadius={85} label={({ name, percent }) => `${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                    {PALETTE.map((c, i) => <Cell key={i} fill={c} />)}
                  </Pie>
                  <Tooltip />
                  <Legend formatter={v => <span style={{ fontSize: 11 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h3>Gender Distribution (Clean)</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={genderBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                    {genderBreakdown.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === "profile" && (
        <div>
          <div className="profile-toggle">
            <button className={tableMode === "raw" ? "toggle-btn active" : "toggle-btn"} onClick={() => setTableMode("raw")}>Raw Profile</button>
            <button className={tableMode === "clean" ? "toggle-btn active" : "toggle-btn"} onClick={() => setTableMode("clean")}>Clean Profile</button>
          </div>
          <div className="profile-grid">
            {Object.values(tableMode === "raw" ? rawProfile : cleanProfile).filter(p => p.col !== "id").map(p => (
              <div key={p.col} className="profile-card">
                <div className="profile-col">{p.col}</div>
                <div className="profile-stats">
                  <Stat label="Total" val={p.total} />
                  <Stat label="Missing" val={p.missing} highlight={p.missing > 0 ? "warn" : ""} />
                  <Stat label="Missing %" val={`${p.missingPct}%`} highlight={parseFloat(p.missingPct) > 5 ? "warn" : ""} />
                  <Stat label="Unique" val={p.unique} />
                  {p.isNumeric && <>
                    <Stat label="Min" val={p.min} />
                    <Stat label="Max" val={p.max} />
                    <Stat label="Mean" val={p.mean} />
                    <Stat label="Median" val={p.median} />
                  </>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPORT TAB */}
      {activeTab === "report" && (
        <div>
          <AuditLog log={log} />
          <div className="charts-grid" style={{ marginTop: 20 }}>
            <div className="chart-card">
              <h3>Avg Salary by Department (Clean)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={salaryByDept} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => fmt(v)} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} width={90} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Bar dataKey="avgSalary" name="Avg Salary" radius={[0,4,4,0]}>
                    {salaryByDept.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h3>Age Distribution (Clean)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={ageDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
                  <XAxis dataKey="range" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Count" fill="#22d3ee" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card wide">
              <h3>Performance Score Distribution (Clean)</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={scoreDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
                  <XAxis dataKey="range" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Employees" fill="#10b981" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* DATA TAB */}
      {activeTab === "table" && (
        <div className="table-section">
          <div className="table-mode-toggle">
            <button className={tableMode === "raw" ? "toggle-btn active warn" : "toggle-btn"} onClick={() => setTableMode("raw")}>Raw Data ({rawData.length})</button>
            <button className={tableMode === "clean" ? "toggle-btn active" : "toggle-btn"} onClick={() => setTableMode("clean")}>Clean Data ({cleaned.length})</button>
          </div>
          <DataTable rawData={rawData} cleanData={cleaned} mode={tableMode} />
        </div>
      )}

      <footer className="footer">
        CleanFlow · Data Cleaning & Reporting · React + Recharts · {new Date().getFullYear()}
      </footer>
    </div>
  );
}

function Stat({ label, val, highlight }) {
  return (
    <div className={`p-stat ${highlight || ""}`}>
      <span className="p-stat-label">{label}</span>
      <span className="p-stat-val">{val}</span>
    </div>
  );
}
