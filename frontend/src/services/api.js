/**
 * ResQ-Net API Client
 * Connects the React GIS interface to the FastAPI Tactical Backend.
 */
const RAW_API_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").trim().replace(/\/+$/, "");
export const API_BASE = RAW_API_URL.endsWith("/api/v1/mission")
  ? RAW_API_URL
  : `${RAW_API_URL}/api/v1/mission`;

export async function fetchMissionStatus() {
  const res = await fetch(`${API_BASE}/status`);
  if (!res.ok) throw new Error("Failed to fetch mission status");
  return res.json();
}

export async function fetchTriageQueue() {
  const res = await fetch(`${API_BASE}/triage-queue`);
  if (!res.ok) throw new Error("Failed to fetch triage queue");
  return res.json();
}

export async function fetchRoadNetwork(vehicleType = "high_clearance_4x4") {
  const res = await fetch(`${API_BASE}/road-network?vehicle_type=${vehicleType}`);
  if (!res.ok) throw new Error("Failed to fetch road network");
  return res.json();
}

export async function fetchClustersGeoJSON() {
  const res = await fetch(`${API_BASE}/clusters-geojson`);
  if (!res.ok) throw new Error("Failed to fetch clusters geojson");
  return res.json();
}

export async function fetchFloodZonesGeoJSON() {
  const res = await fetch(`${API_BASE}/flood-zones-geojson`);
  if (!res.ok) throw new Error("Failed to fetch flood zones geojson");
  return res.json();
}

export async function simulateWaterRise(waterLevelRiseM) {
  const res = await fetch(`${API_BASE}/simulate-water-rise`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ water_level_rise_m: parseFloat(waterLevelRiseM) }),
  });
  if (!res.ok) throw new Error("Failed to simulate water rise");
  return res.json();
}

export async function dispatchFleet(maxMissions = 4) {
  const res = await fetch(`${API_BASE}/dispatch-fleet`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ max_missions: parseInt(maxMissions) }),
  });
  if (!res.ok) throw new Error("Failed to dispatch rescue fleet");
  return res.json();
}

export async function evacuateCluster(clusterId, count = null) {
  const res = await fetch(`${API_BASE}/evacuate-cluster`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cluster_id: clusterId, evacuated_count: count }),
  });
  if (!res.ok) throw new Error("Failed to evacuate cluster");
  return res.json();
}

export async function runDualModalityDetection() {
  const res = await fetch(`${API_BASE}/run-detection`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to run detection cycle");
  return res.json();
}

export async function fetchDroneFrame(clusterId) {
  const res = await fetch(`${API_BASE}/drone-frame/${clusterId}`);
  if (!res.ok) throw new Error("Failed to fetch drone vision frame");
  return res.json();
}
