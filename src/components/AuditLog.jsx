import React from "react";
import { CheckCircle, Trash2, AlertTriangle, RefreshCw, XCircle } from "lucide-react";

const TYPE_META = {
  normalize: { icon: RefreshCw, color: "#22d3ee", bg: "rgba(34,211,238,.1)" },
  duplicate: { icon: Trash2, color: "#f59e0b", bg: "rgba(245,158,11,.1)" },
  missing:   { icon: CheckCircle, color: "#10b981", bg: "rgba(16,185,129,.1)" },
  outlier:   { icon: AlertTriangle, color: "#f43f5e", bg: "rgba(244,63,94,.1)" },
  drop:      { icon: XCircle, color: "#94a3b8", bg: "rgba(148,163,184,.1)" },
};

export default function AuditLog({ log }) {
  return (
    <div className="audit-log">
      <h3>Cleaning Audit Log</h3>
      <div className="audit-steps">
        {log.map((entry, i) => {
          const meta = TYPE_META[entry.type] || TYPE_META.normalize;
          const Icon = meta.icon;
          return (
            <div key={i} className="audit-step" style={{ "--step-color": meta.color, "--step-bg": meta.bg }}>
              <div className="audit-icon"><Icon size={16} /></div>
              <div className="audit-body">
                <div className="audit-step-name">Step {i + 1}: {entry.step}</div>
                <div className="audit-detail">{entry.detail}</div>
              </div>
              <div className="audit-affected">{entry.affected}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
