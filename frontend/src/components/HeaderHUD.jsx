import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Radio,
  ArrowLeft,
  Wifi,
  Satellite,
  Volume2,
  VolumeX
} from "lucide-react";

export default function HeaderHUD({
  status,
  onTriggerDetection,
  isDetecting,
  onReturnHome
}) {
  const [zuluTime, setZuluTime] = useState("");
  const [localTime, setLocalTime] = useState("");
  const [alarmMuted, setAlarmMuted] = useState(false);

  useEffect(() => {
    const updateClocks = () => {
      const now = new Date();
      // Zulu (UTC) Time formatted as HH:MM:SS Z
      const zHours = String(now.getUTCHours()).padStart(2, "0");
      const zMinutes = String(now.getUTCMinutes()).padStart(2, "0");
      const zSeconds = String(now.getUTCSeconds()).padStart(2, "0");
      setZuluTime(`${zHours}:${zMinutes}:${zSeconds}Z`);

      // Local IST Time
      const lHours = String(now.getHours()).padStart(2, "0");
      const lMinutes = String(now.getMinutes()).padStart(2, "0");
      const lSeconds = String(now.getSeconds()).padStart(2, "0");
      setLocalTime(`${lHours}:${lMinutes}:${lSeconds} IST`);
    };

    updateClocks();
    const interval = setInterval(updateClocks, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!status) return null;

  const {
    mission_theater,
    water_level_rise_meters,
    total_stranded_victims,
    total_rescued_victims,
    active_missions_count,
    triage_summary,
  } = status;

  return (
    <header className="header-bar" id="tactical-header-hud">
      {/* Brand & Theater Command Identification */}
      <div className="brand-section">
        {onReturnHome && (
          <button
            onClick={onReturnHome}
            className="btn-back-home"
            title="Return to System Landing Page"
            id="btn-hud-return-home"
          >
            <ArrowLeft size={16} />
            <span>Landing Page</span>
          </button>
        )}

        <div className="brand-icon">
          <ShieldAlert size={20} color="#ffffff" />
        </div>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h1 className="brand-title">ResQ-Net</h1>
            <span className="hud-badge-defense">C2 TACTICAL HUD</span>
          </div>
          <div className="brand-subtitle">
            THEATER: {mission_theater.toUpperCase()} • SECTOR-04
          </div>
        </div>
      </div>

      {/* Military Clocks & Comm Telemetry */}
      <div className="hud-telemetry-cluster">
        <div className="military-clock-box">
          <div className="clock-item">
            <span className="clock-label">ZULU (UTC)</span>
            <span className="clock-value">{zuluTime || "00:00:00Z"}</span>
          </div>
          <div className="clock-divider"></div>
          <div className="clock-item">
            <span className="clock-label">LOCAL MISSION</span>
            <span className="clock-value">{localTime || "00:00:00 IST"}</span>
          </div>
        </div>

        <div className="comm-status-box">
          <div className="comm-item">
            <Wifi size={12} color="#10b981" />
            <span>UHF MESH: 99.4%</span>
          </div>
          <div className="comm-item">
            <Satellite size={12} color="#06b6d4" />
            <span>SENTINEL-2 LINKED</span>
          </div>
        </div>
      </div>

      {/* Real-Time Operational Figures */}
      <div className="hud-metrics">
        <div className="hud-stat-box" id="hud-water-level">
          <span className="hud-stat-label">Flood Crest Delta</span>
          <span className="hud-stat-value stat-cyan">
            +{water_level_rise_meters.toFixed(2)}m
          </span>
        </div>

        <div className="hud-stat-box" id="hud-stranded-count">
          <span className="hud-stat-label">Stranded Victims</span>
          <span className="hud-stat-value stat-amber">
            {total_stranded_victims}
          </span>
        </div>

        <div className="hud-stat-box" id="hud-rescued-count">
          <span className="hud-stat-label">Evacuated (Safe)</span>
          <span className="hud-stat-value stat-emerald">
            {total_rescued_victims}
          </span>
        </div>

        <div className="hud-stat-box" id="hud-critical-p1" style={{ borderLeftColor: "#ef4444" }}>
          <span className="hud-stat-label" style={{ color: "#f87171" }}>P1 Critical Red</span>
          <span className="hud-stat-value stat-rose">
            {triage_summary?.p1_critical_immediate || 0} Targets
          </span>
        </div>

        <div className="hud-stat-box" id="hud-active-sorties">
          <span className="hud-stat-label">Active Missions</span>
          <span className="hud-stat-value stat-cyan">
            {active_missions_count} Sorties
          </span>
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button
            className="btn-tactical-icon"
            onClick={() => setAlarmMuted(!alarmMuted)}
            title={alarmMuted ? "Unmute Tactical Beacon" : "Mute Tactical Beacon"}
            id="btn-toggle-beacon"
          >
            {alarmMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            className="btn-primary"
            style={{ width: "auto", padding: "0.55rem 1.1rem" }}
            onClick={onTriggerDetection}
            disabled={isDetecting}
            id="btn-re-run-detection"
          >
            <Radio size={16} className={isDetecting ? "animate-spin" : ""} />
            {isDetecting ? "Running SegFormer + VFNet..." : "Execute Vision Scan"}
          </button>
        </div>
      </div>
    </header>
  );
}
