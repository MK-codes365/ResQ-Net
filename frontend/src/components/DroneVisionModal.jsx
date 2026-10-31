import React, { useEffect, useState } from "react";
import { X, Crosshair, AlertCircle } from "lucide-react";
import { fetchDroneFrame } from "../services/api";

export default function DroneVisionModal({ clusterId, onClose }) {
  const [frameData, setFrameData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!clusterId) return;
    setLoading(true);
    fetchDroneFrame(clusterId)
      .then((data) => {
        setFrameData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [clusterId]);

  if (!clusterId) return null;

  return (
    <div className="modal-overlay" onClick={onClose} id="modal-drone-vision">
      <div
        className="modal-box modal-tactical-frame"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "840px" }}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <Crosshair size={18} color="#06b6d4" />
            <span style={{ fontWeight: 800, fontSize: "0.95rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              UAV Aerial Optical & Thermal Night-Vision Inspector
            </span>
            <span className="badge badge-cyan">SORTIE FEED</span>
          </div>
          <button
            onClick={onClose}
            className="btn-modal-close"
            id="btn-close-modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {loading && (
            <div style={{ textAlign: "center", padding: "3rem", color: "#94a3b8", fontFamily: "var(--font-mono)" }}>
              <div className="loading-radar-ring"></div>
              <div>Retrieving live UAV thermal telemetry stream...</div>
            </div>
          )}

          {error && (
            <div style={{ color: "#ef4444", padding: "1.5rem", textAlign: "center", fontFamily: "var(--font-mono)" }}>
              <AlertCircle size={28} style={{ margin: "0 auto 0.5rem" }} />
              <div>Failed to stream UAV drone frame: {error}</div>
            </div>
          )}

          {frameData && (
            <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "1.2rem" }}>
              {/* Drone Frame Image with Military HUD Reticle Overlay */}
              <div className="uav-frame-wrapper">
                <img
                  src={frameData.image_base64}
                  alt="UAV Aerial Observation"
                  className="uav-frame-img"
                />

                {/* Tactical HUD Overlay Lines */}
                <div className="uav-hud-top-left">
                  <span>LIVE UAV OPTICAL/FLIR • 30 FPS</span>
                  <span className="mono-sub">ALT: 45.2m AGL • GIMBAL: -45°</span>
                </div>

                <div className="uav-hud-top-right">
                  <span className="pulse-dot-red"></span>
                  <span>REC • NIGHT MODE</span>
                </div>

                {/* Reticle Crosshair in Center */}
                <div className="uav-hud-center-crosshair">
                  <Crosshair size={32} color="rgba(6, 182, 212, 0.5)" />
                </div>

                <div className="uav-hud-bottom-right">
                  <span>VFNET DETECTIONS: CONF 0.864</span>
                  <span className="mono-sub">TARGET: PERSON (STRANDED)</span>
                </div>
              </div>

              {/* Neural Network & Sensor Diagnostics */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                <div className="tactical-spec-box">
                  <div className="spec-row">
                    <span className="spec-label">COMPUTER VISION MODEL</span>
                    <span className="spec-val stat-cyan">{frameData.model}</span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-label">IMAGING SENSOR MODALITY</span>
                    <span className="spec-val">{frameData.sensor_mode}</span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-label">CLASSIFICATION RESULT</span>
                    <span className="spec-val stat-amber">{frameData.detected_class}</span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-label">CAMERA RESOLUTION</span>
                    <span className="spec-val">{frameData.resolution} Raw Tile</span>
                  </div>
                </div>

                <div className="tactical-spec-box" style={{ borderLeft: "3px solid #10b981" }}>
                  <div className="spec-row">
                    <span className="spec-label">GPS COVARIANCE BOUNDS</span>
                    <span className="spec-val stat-emerald">{frameData.gps_accuracy}</span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-label">FILTER ALGORITHM</span>
                    <span className="spec-val">6-DOF Extended Kalman</span>
                  </div>
                  <div className="spec-row">
                    <span className="spec-label">INVERSE PROJECTION</span>
                    <span className="spec-val mono-dim">P_ground = K⁻¹ · [u, v, 1]ᵀ</span>
                  </div>
                </div>

                <div style={{ fontSize: "0.74rem", color: "#94a3b8", lineHeight: "1.4", padding: "0 4px" }}>
                  Autonomous Archimedean spiral flight planner ensures dense overlapping passes over candidate flood centroids flagged by satellite SegFormer.
                </div>

                <button
                  className="btn-secondary"
                  onClick={onClose}
                  style={{ marginTop: "auto", width: "100%", justifyContent: "center" }}
                >
                  Close Vision Telemetry
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
