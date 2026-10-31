import React, { useState } from "react";
import {
  Truck,
  Send,
  AlertTriangle,
  Crosshair,
  Droplets,
  Activity
} from "lucide-react";

export default function SimulationControls({
  status,
  selectedVehicle,
  onVehicleChange,
  onSimulateWaterRise,
  onDispatchFleet,
  isDispatching,
  onSelectCluster,
}) {
  const [sliderVal, setSliderVal] = useState(status?.water_level_rise_meters || 1.8);
  const topTarget = status?.top_priority_target;

  const handleSliderSubmit = (e) => {
    e.preventDefault();
    onSimulateWaterRise(parseFloat(sliderVal));
  };

  const handlePresetRise = (rise) => {
    setSliderVal(rise);
    onSimulateWaterRise(rise);
  };

  const activeProfile = status?.vehicle_fleet_specs?.find(
    (v) => v.type === selectedVehicle
  ) || {
    name: "High-Clearance 4x4 Truck",
    max_clearance_m: 0.8,
    speed_kmh: 45,
    capacity: 8,
  };

  return (
    <aside className="sidebar-panel" id="tactical-sidebar-panel">
      {/* 1. Tactical Hydrologic Simulation Engine */}
      <div className="section-card tactical-card-frame" id="card-flood-simulation">
        <div className="tactical-card-corner top-left"></div>
        <div className="tactical-card-corner top-right"></div>

        <div className="section-header">
          <span className="section-title">
            <Droplets size={16} color="#06b6d4" />
            Hydrodynamic Breach Engine
          </span>
          <span className="badge badge-cyan">DEM 30m Grid</span>
        </div>

        <form onSubmit={handleSliderSubmit}>
          <div className="control-group">
            <div className="control-label">
              <span className="label-dim">RIVER CREST RISE (Δh)</span>
              <span className="mono-readout stat-cyan">
                +{Number(sliderVal).toFixed(2)} m AGL
              </span>
            </div>

            <input
              type="range"
              min="0.0"
              max="4.0"
              step="0.1"
              value={sliderVal}
              onChange={(e) => setSliderVal(e.target.value)}
              className="range-slider"
              id="input-water-slider"
            />

            {/* Quick Tactical Preset Chips */}
            <div className="preset-chip-row">
              <button
                type="button"
                className={`btn-preset-chip ${Number(sliderVal) === 0 ? "active" : ""}`}
                onClick={() => handlePresetRise(0.0)}
              >
                0.0m Base
              </button>
              <button
                type="button"
                className={`btn-preset-chip ${Number(sliderVal) === 0.8 ? "active" : ""}`}
                onClick={() => handlePresetRise(0.8)}
              >
                +0.8m Low
              </button>
              <button
                type="button"
                className={`btn-preset-chip ${Number(sliderVal) === 1.8 ? "active" : ""}`}
                onClick={() => handlePresetRise(1.8)}
              >
                +1.8m Crest
              </button>
              <button
                type="button"
                className={`btn-preset-chip ${Number(sliderVal) === 2.5 ? "active" : ""}`}
                onClick={() => handlePresetRise(2.5)}
              >
                +2.5m Breach
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-secondary"
            style={{ width: "100%", justifyContent: "center" }}
            id="btn-simulate-rise"
          >
            <Activity size={14} />
            <span>Apply Dynamic Water Level</span>
          </button>
        </form>
      </div>

      {/* 2. Vehicle Traversability & Clearance Engine */}
      <div className="section-card tactical-card-frame" id="card-vehicle-clearance">
        <div className="tactical-card-corner top-left"></div>
        <div className="tactical-card-corner top-right"></div>

        <div className="section-header">
          <span className="section-title">
            <Truck size={16} color="#10b981" />
            Vehicle Traversability Filter
          </span>
          <span className="badge badge-emerald">Dynamic A*</span>
        </div>

        {/* Tactical Vehicle Switcher Tabs */}
        <div className="vehicle-tab-container">
          {status?.vehicle_fleet_specs?.map((v) => {
            const isSelected = v.type === selectedVehicle;
            return (
              <button
                key={v.type}
                className={`vehicle-tab-btn ${isSelected ? "selected" : ""}`}
                onClick={() => onVehicleChange(v.type)}
                id={`btn-vehicle-select-${v.type}`}
              >
                <span className="v-tab-name">{v.name}</span>
                <span className="v-tab-limit">Clearance: {v.max_clearance_m}m</span>
              </button>
            );
          })}
        </div>

        {/* Selected Vehicle Tactical Specifications Chip */}
        <div className="tactical-spec-box">
          <div className="spec-row">
            <span className="spec-label">WATER CLEARANCE LIMIT</span>
            <span className="spec-val stat-cyan">{activeProfile.max_clearance_m} meters</span>
          </div>
          <div className="spec-row">
            <span className="spec-label">BASE CRUISE VELOCITY</span>
            <span className="spec-val">{activeProfile.speed_kmh} km/h</span>
          </div>
          <div className="spec-row">
            <span className="spec-label">EVACUATION CAPACITY</span>
            <span className="spec-val stat-emerald">{activeProfile.capacity} Pax / Sortie</span>
          </div>
          <div className="spec-row">
            <span className="spec-label">GRAPH EDGE PRUNING</span>
            <span className="spec-val mono-dim">h(e) &gt; {activeProfile.max_clearance_m}m = ∞</span>
          </div>
        </div>

        <button
          className="btn-primary"
          onClick={onDispatchFleet}
          disabled={isDispatching}
          style={{ width: "100%", justifyContent: "center", marginTop: "0.9rem" }}
          id="btn-dispatch-fleet"
        >
          <Send size={16} />
          <span>{isDispatching ? "Solving CVRPTW Multi-Depot..." : "Solve & Dispatch Rescue Fleet"}</span>
        </button>
      </div>

      {/* 3. Top Priority Target Card (Heap Peek) */}
      {topTarget && (
        <div
          className="section-card tactical-card-frame alert-p1-card"
          id="card-top-priority"
        >
          <div className="section-header">
            <span className="section-title" style={{ color: "#f87171" }}>
              <AlertTriangle size={16} color="#ef4444" />
              Highest Urgent Target
            </span>
            <span className="badge badge-p1">HEAP ROOT #1</span>
          </div>

          <div className="top-target-name">{topTarget.name}</div>

          <div className="target-metrics-grid">
            <div className="t-metric-box">
              <span className="t-label">SURVIVOR URGENCY</span>
              <span className="t-val stat-rose">{topTarget.urgency_score} / 100</span>
            </div>
            <div className="t-metric-box">
              <span className="t-label">STRANDED PERSONS</span>
              <span className="t-val stat-amber">{topTarget.stranded_count} Evacuees</span>
            </div>
            <div className="t-metric-box">
              <span className="t-label">SURFACE SUBMERSION</span>
              <span className="t-val stat-cyan">+{topTarget.water_depth_meters}m</span>
            </div>
            <div className="t-metric-box">
              <span className="t-label">VULNERABILITY RATIO</span>
              <span className="t-val">{((topTarget.vulnerability_ratio || 0.6) * 100).toFixed(0)}% High Risk</span>
            </div>
          </div>

          <button
            className="btn-secondary"
            style={{ width: "100%", justifyContent: "center", fontSize: "0.78rem" }}
            onClick={() => onSelectCluster(topTarget.cluster_id)}
            id="btn-inspect-top-target"
          >
            <Crosshair size={14} />
            <span>Lock On Map & Inspect Sortie</span>
          </button>
        </div>
      )}
    </aside>
  );
}
