import React, { useEffect, useState, useCallback } from "react";
import LandingPage from "./components/LandingPage";
import HeaderHUD from "./components/HeaderHUD";
import SimulationControls from "./components/SimulationControls";
import TacticalMap from "./components/TacticalMap";
import TriageTable from "./components/TriageTable";
import DroneVisionModal from "./components/DroneVisionModal";

import {
  fetchMissionStatus,
  fetchTriageQueue,
  fetchRoadNetwork,
  fetchFloodZonesGeoJSON,
  simulateWaterRise,
  dispatchFleet,
  evacuateCluster,
  runDualModalityDetection,
} from "./services/api";

export default function App() {
  // Navigation mode: 'landing' or 'dashboard'
  const [viewMode, setViewMode] = useState(() => {
    return window.location.hash === "#dashboard" ? "dashboard" : "landing";
  });

  const [status, setStatus] = useState(null);
  const [triageQueue, setTriageQueue] = useState([]);
  const [roadGeoJSON, setRoadGeoJSON] = useState(null);
  const [floodGeoJSON, setFloodGeoJSON] = useState(null);
  const [missions, setMissions] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState("high_clearance_4x4");
  const [selectedClusterId, setSelectedClusterId] = useState(null);
  const [inspectingClusterId, setInspectingClusterId] = useState(null);

  const [_loading, setLoading] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [notification, setNotification] = useState(null);

  // Sync hash with viewMode
  const switchView = (mode) => {
    setViewMode(mode);
    window.location.hash = mode === "dashboard" ? "#dashboard" : "#landing";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Show transient toast alert
  const showToast = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Load mission data from FastAPI backend
  const loadMissionData = useCallback(async (vehicle = selectedVehicle) => {
    try {
      const [statusRes, queueRes, roadRes, floodRes] = await Promise.all([
        fetchMissionStatus(),
        fetchTriageQueue(),
        fetchRoadNetwork(vehicle),
        fetchFloodZonesGeoJSON(),
      ]);
      setStatus(statusRes);
      setTriageQueue(queueRes);
      setRoadGeoJSON(roadRes);
      setFloodGeoJSON(floodRes);
      setLoading(false);
    } catch (err) {
      console.warn("FastAPI backend connection error:", err);
      // Fallback graceful offline mode notification
      showToast("Offline mode / Backend connecting on http://localhost:8000...", "info");
      setLoading(false);
    }
  }, [selectedVehicle]);

  useEffect(() => {
    loadMissionData();
  }, [loadMissionData]);

  // Handle vehicle clearance switch
  const handleVehicleChange = async (vehicleType) => {
    setSelectedVehicle(vehicleType);
    try {
      const newRoads = await fetchRoadNetwork(vehicleType);
      setRoadGeoJSON(newRoads);
      showToast(`Road traversability impedance updated for ${vehicleType}.`);
    } catch {
      showToast("Error updating vehicle road impedance", "error");
    }
  };

  // Simulate water level rise
  const handleSimulateWaterRise = async (waterLevelRiseM) => {
    try {
      showToast(`Simulating flood crest change: water level +${waterLevelRiseM.toFixed(1)}m...`);
      await simulateWaterRise(waterLevelRiseM);
      await loadMissionData(selectedVehicle);
      showToast(`Water level updated. TOPSIS triage re-calculated.`, "success");
    } catch (err) {
      showToast(`Simulation failed: ${err.message}`, "error");
    }
  };

  // Solve and dispatch fleet
  const handleDispatchFleet = async () => {
    setIsDispatching(true);
    try {
      showToast("Solving Multi-Depot Capacitated Vehicle Routing Problem (CVRPTW)...");
      const res = await dispatchFleet(4);
      setMissions(res.missions);
      await loadMissionData(selectedVehicle);
      showToast(`Successfully dispatched ${res.missions_count} rescue sorties!`, "success");
    } catch (err) {
      showToast(`Dispatch solver failed: ${err.message}`, "error");
    } finally {
      setIsDispatching(false);
    }
  };

  // Execute evacuation of a cluster
  const handleEvacuateCluster = async (clusterId) => {
    try {
      const res = await evacuateCluster(clusterId);
      showToast(`Cluster evacuated! Total rescued: ${res.total_evacuated_so_far}`, "success");
      await loadMissionData(selectedVehicle);
    } catch (err) {
      showToast(`Evacuation failed: ${err.message}`, "error");
    }
  };

  // Trigger full dual-modality vision cycle
  const handleTriggerDetection = async () => {
    setIsDetecting(true);
    showToast("Executing SegFormer + VarifocalNet dual-modality detection cycle...");
    try {
      const res = await runDualModalityDetection();
      showToast(
        `Detection complete! Found ${res.summary.total_survivor_clusters} clusters with ${res.summary.critical_p1_count} critical P1 alerts.`,
        "success"
      );
      await loadMissionData(selectedVehicle);
    } catch (err) {
      showToast(`Detection cycle failed: ${err.message}`, "error");
    } finally {
      setIsDetecting(false);
    }
  };

  // Render Landing Page if in 'landing' view mode
  if (viewMode === "landing") {
    return (
      <div className="landing-page-root">
        <LandingPage onLaunchDashboard={() => switchView("dashboard")} />

        {/* Floating Transient Toast */}
        {notification && (
          <div className={`toast-notification toast-${notification.type}`}>
            {notification.message}
          </div>
        )}
      </div>
    );
  }

  // Otherwise, render full Tactical C2 Dashboard
  return (
    <div className="app-container tactical-c2-dashboard">
      {/* Top Telemetry Header HUD with Return Home Action */}
      <HeaderHUD
        status={status}
        onTriggerDetection={handleTriggerDetection}
        isDetecting={isDetecting}
        onReturnHome={() => switchView("landing")}
      />

      {/* Main Dashboard Grid Screen */}
      <div className="dashboard-grid">
        {/* Left Control Surface: Hydrodynamic Breach & Fleet Gating */}
        <SimulationControls
          status={status}
          selectedVehicle={selectedVehicle}
          onVehicleChange={handleVehicleChange}
          onSimulateWaterRise={handleSimulateWaterRise}
          onDispatchFleet={handleDispatchFleet}
          isDispatching={isDispatching}
          onSelectCluster={(id) => setSelectedClusterId(id)}
        />

        {/* Right Tactical Map Deck & Triage Priority Dock */}
        <div style={{ position: "relative", height: "100%", width: "100%", overflow: "hidden" }}>
          <TacticalMap
            roadGeoJSON={roadGeoJSON}
            floodGeoJSON={floodGeoJSON}
            clusters={triageQueue}
            depots={status?.depots}
            missions={missions}
            selectedClusterId={selectedClusterId}
            onSelectCluster={(id) => setSelectedClusterId(id)}
            onOpenDroneModal={(id) => setInspectingClusterId(id)}
            onEvacuateCluster={handleEvacuateCluster}
          />

          {/* Bottom Dock: Full TOPSIS Ranked Queue */}
          <TriageTable
            clusters={triageQueue}
            onSelectCluster={(id) => setSelectedClusterId(id)}
            onOpenDroneModal={(id) => setInspectingClusterId(id)}
            onEvacuateCluster={handleEvacuateCluster}
          />
        </div>
      </div>

      {/* UAV Drone Vision Inspection Modal */}
      {inspectingClusterId && (
        <DroneVisionModal
          clusterId={inspectingClusterId}
          onClose={() => setInspectingClusterId(null)}
        />
      )}

      {/* Floating Tactical Toast Notification */}
      {notification && (
        <div className={`toast-notification toast-${notification.type}`}>
          {notification.message}
        </div>
      )}
    </div>
  );
}
