import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertOctagon,
  Crosshair
} from "lucide-react";

export default function TriageTable({
  clusters,
  onSelectCluster,
  onOpenDroneModal,
  onEvacuateCluster,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [filterMode, setFilterMode] = useState("ALL");

  if (!clusters || clusters.length === 0) return null;

  const filteredClusters = clusters.filter((c) => {
    if (filterMode === "ALL") return true;
    if (filterMode === "P1") return c.triage_level === "P1_IMMEDIATE" && !c.is_evacuated;
    if (filterMode === "P2") return c.triage_level === "P2_URGENT" && !c.is_evacuated;
    if (filterMode === "P3") return c.triage_level === "P3_DELAYED" && !c.is_evacuated;
    if (filterMode === "EVACUATED") return c.is_evacuated;
    return true;
  });

  const p1Count = clusters.filter((c) => c.triage_level === "P1_IMMEDIATE" && !c.is_evacuated).length;
  const p2Count = clusters.filter((c) => c.triage_level === "P2_URGENT" && !c.is_evacuated).length;
  const p3Count = clusters.filter((c) => c.triage_level === "P3_DELAYED" && !c.is_evacuated).length;
  const evacCount = clusters.filter((c) => c.is_evacuated).length;

  return (
    <div
      className="bottom-dock"
      id="triage-bottom-dock"
      style={{
        transform: isCollapsed ? "translateY(calc(100% - 44px))" : "translateY(0)",
      }}
    >
      <div className="dock-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <AlertOctagon size={16} color="#ef4444" />
            <span style={{ fontWeight: 800, fontSize: "0.85rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              TOPSIS Priority Queue (Indexed Max-Heap)
            </span>
          </div>

          {/* Tactical Filter Chips */}
          <div className="table-filter-group">
            <button
              className={`filter-chip ${filterMode === "ALL" ? "active" : ""}`}
              onClick={() => setFilterMode("ALL")}
            >
              All [{clusters.length}]
            </button>
            <button
              className={`filter-chip chip-p1 ${filterMode === "P1" ? "active" : ""}`}
              onClick={() => setFilterMode("P1")}
            >
              <span className="dot-p1"></span> P1 Immediate [{p1Count}]
            </button>
            <button
              className={`filter-chip chip-p2 ${filterMode === "P2" ? "active" : ""}`}
              onClick={() => setFilterMode("P2")}
            >
              P2 Urgent [{p2Count}]
            </button>
            <button
              className={`filter-chip chip-p3 ${filterMode === "P3" ? "active" : ""}`}
              onClick={() => setFilterMode("P3")}
            >
              P3 Delayed [{p3Count}]
            </button>
            {evacCount > 0 && (
              <button
                className={`filter-chip chip-evac ${filterMode === "EVACUATED" ? "active" : ""}`}
                onClick={() => setFilterMode("EVACUATED")}
              >
                Evacuated [{evacCount}]
              </button>
            )}
          </div>
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="btn-secondary"
          style={{ width: "auto", padding: "0.25rem 0.75rem", fontSize: "0.75rem" }}
          id="btn-toggle-triage-dock"
        >
          {isCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{isCollapsed ? "Expand Priority Queue" : "Collapse"}</span>
        </button>
      </div>

      <div className="dock-content">
        <table className="triage-table" id="table-triage-targets">
          <thead>
            <tr>
              <th>HEAP RANK</th>
              <th>TARGET SETTLEMENT</th>
              <th>GPS COORDINATES</th>
              <th>TRIAGE LEVEL</th>
              <th>URGENCY SCORE (SUS)</th>
              <th>VICTIMS STRANDED</th>
              <th>FLOOD DEPTH</th>
              <th>VULNERABILITY</th>
              <th>ISOLATION</th>
              <th>ROAD DIST</th>
              <th>TACTICAL ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredClusters.map((c) => {
              const badgeClass =
                c.triage_level === "P1_IMMEDIATE"
                  ? "badge-p1"
                  : c.triage_level === "P2_URGENT"
                  ? "badge-p2"
                  : "badge-p3";

              return (
                <tr
                  key={c.cluster_id}
                  className={c.triage_level === "P1_IMMEDIATE" && !c.is_evacuated ? "row-p1-critical" : ""}
                  style={{
                    opacity: c.is_evacuated ? 0.45 : 1,
                  }}
                >
                  <td style={{ fontFamily: "var(--font-mono)", fontWeight: 800 }}>
                    <span className="rank-indicator">#{c.rank}</span>
                  </td>
                  <td>
                    <span
                      style={{ fontWeight: 700, color: "#38bdf8", cursor: "pointer" }}
                      onClick={() => onSelectCluster(c.cluster_id)}
                      title="Click to focus on map"
                    >
                      {c.name}
                    </span>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "#94a3b8" }}>
                    {c.lat?.toFixed(4)}°N, {c.lon?.toFixed(4)}°E
                  </td>
                  <td>
                    <span className={`badge ${badgeClass}`}>
                      {c.is_evacuated ? "EVACUATED" : c.triage_level.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div className="score-meter-bg">
                        <div
                          className="score-meter-fill"
                          style={{
                            width: `${Math.min(100, Math.max(0, c.urgency_score))}%`,
                            background:
                              c.urgency_score >= 80
                                ? "linear-gradient(90deg, #ef4444, #f87171)"
                                : c.urgency_score >= 55
                                ? "linear-gradient(90deg, #f59e0b, #fbbf24)"
                                : "linear-gradient(90deg, #10b981, #34d399)",
                          }}
                        />
                      </div>
                      <span className="score-value">{c.urgency_score}</span>
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: "#f59e0b" }}>
                    {c.stranded_count}
                  </td>
                  <td style={{ color: "#38bdf8" }}>
                    +{c.water_depth_meters}m
                  </td>
                  <td>
                    {((c.vulnerability_ratio || 0.5) * 100).toFixed(0)}%
                  </td>
                  <td>
                    {c.isolation_hours} hrs
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem" }}>
                    {c.access_distance_meters || 120}m
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        className="btn-action-vision"
                        onClick={() => onOpenDroneModal(c.cluster_id)}
                        title="View UAV Thermal Detection"
                      >
                        <Crosshair size={12} />
                        <span>Vision</span>
                      </button>

                      {!c.is_evacuated ? (
                        <button
                          className="btn-action-evac"
                          onClick={() => onEvacuateCluster(c.cluster_id)}
                          title="Record Evacuation Sortie"
                        >
                          <CheckCircle2 size={12} />
                          <span>Evacuate</span>
                        </button>
                      ) : (
                        <span className="evac-complete-badge">Safe</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
