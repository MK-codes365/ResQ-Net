"""
ResQ-Net: AI-Powered Disaster Survivor Localization & Rescue Prioritization.
FastAPI Backend Application exposing the complete real-time tactical REST API.
"""
import os
import sys
import base64
from typing import Dict, List, Any, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Add current workspace root to sys.path
root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

from backend.app.pipeline.mission_orchestrator import MissionOrchestrator
from backend.app.config import VEHICLE_FLEET_PROFILES


# Initialize FastAPI app
app = FastAPI(
    title="ResQ-Net Tactical Emergency Intelligence API",
    description="Dual-modality satellite/UAV victim localization, dynamic road impedance routing, and TOPSIS rescue triage",
    version="1.0.0"
)

# Enable CORS for frontend web client
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Orchestrator instance
orchestrator = MissionOrchestrator(data_dir=os.path.join(root_dir, "data", "live_mission"))


# Request / Response Schemas
class WaterRiseSimulationRequest(BaseModel):
    water_level_rise_m: float = Field(..., ge=0.0, le=5.0, description="Water rise in meters above normal river baseline")


class FleetDispatchRequest(BaseModel):
    max_missions: int = Field(default=4, ge=1, le=10, description="Maximum number of vehicle missions to dispatch")


class EvacuationRequest(BaseModel):
    cluster_id: str
    evacuated_count: Optional[int] = None


@app.get("/")
def root():
    return {
        "service": "ResQ-Net Emergency Intelligence Engine",
        "status": "OPERATIONAL",
        "api_docs": "/docs",
        "version": "1.0.0"
    }


@app.get("/api/v1/mission/status")
def get_mission_status():
    """Returns high-level mission telemetry, fleet profiles, and triage summary."""
    return orchestrator.get_mission_status()


@app.get("/api/v1/mission/triage-queue")
def get_triage_queue():
    """Returns all localized survivor clusters ranked by TOPSIS Survivor Urgency Score."""
    ranked = orchestrator.priority_queue.get_ranked_list()
    # If queue is empty (e.g. all evacuated), fallback to triage_results
    if not ranked:
        ranked = orchestrator.triage_results
    return [
        {
            "rank": r.rank,
            "cluster_id": r.cluster_id,
            "name": r.name,
            "lat": r.lat,
            "lon": r.lon,
            "urgency_score": r.urgency_score,
            "triage_level": r.triage_level,
            "badge_color": r.triage_badge_color,
            "stranded_count": r.stranded_count,
            "water_depth_meters": r.water_depth_meters,
            "vulnerability_ratio": r.vulnerability_ratio,
            "isolation_hours": r.isolation_hours,
            "access_distance_meters": r.access_distance_meters,
            "separation_ideal_best": r.separation_ideal_best,
            "separation_ideal_worst": r.separation_ideal_worst,
            "is_evacuated": r.is_evacuated
        }
        for r in ranked
    ]


@app.get("/api/v1/mission/road-network")
def get_road_network(vehicle_type: str = Query(default="high_clearance_4x4")):
    """Returns GeoJSON road network with dynamic flood impedance for selected vehicle class."""
    if vehicle_type not in VEHICLE_FLEET_PROFILES:
        vehicle_type = "high_clearance_4x4"
    return orchestrator.road_engine.export_geojson(vehicle_type=vehicle_type)


@app.get("/api/v1/mission/clusters-geojson")
def get_clusters_geojson():
    """Returns GeoJSON FeatureCollection of survivor clusters for map rendering."""
    features = []
    for r in orchestrator.triage_results:
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [r.lon, r.lat]
            },
            "properties": {
                "cluster_id": r.cluster_id,
                "name": r.name,
                "rank": r.rank,
                "urgency_score": r.urgency_score,
                "triage_level": r.triage_level,
                "badge_color": r.triage_badge_color,
                "stranded_count": r.stranded_count,
                "water_depth_meters": r.water_depth_meters,
                "vulnerability_ratio": r.vulnerability_ratio,
                "isolation_hours": r.isolation_hours,
                "is_evacuated": r.is_evacuated
            }
        })
    return {
        "type": "FeatureCollection",
        "features": features
    }


@app.get("/api/v1/mission/flood-zones-geojson")
def get_flood_zones_geojson():
    """Returns GeoJSON FeatureCollection of river basin, flood inundation extent, and buildings."""
    return orchestrator.zone.export_flood_and_water_geojson(water_rise_m=orchestrator.water_level_rise_m)


@app.post("/api/v1/mission/simulate-water-rise")
def simulate_water_rise(payload: WaterRiseSimulationRequest):
    """Simulates dynamic water level change, recalculating road impedances and TOPSIS scores."""
    result = orchestrator.simulate_water_rise(payload.water_level_rise_m)
    return {
        "status": "UPDATED",
        "telemetry": result
    }


@app.post("/api/v1/mission/dispatch-fleet")
def dispatch_fleet(payload: FleetDispatchRequest):
    """Executes CVRPTW multi-vehicle fleet dispatch matching units to prioritized clusters."""
    missions = orchestrator.dispatch_rescue_fleet(max_missions=payload.max_missions)
    return {
        "status": "DISPATCH_ACTIVE",
        "missions_count": len(missions),
        "missions": missions
    }


@app.post("/api/v1/mission/evacuate-cluster")
def evacuate_cluster(payload: EvacuationRequest):
    """Records rescued individuals, updates survivor status, and sifts priority queue."""
    result = orchestrator.execute_evacuation(payload.cluster_id, payload.evacuated_count)
    if not result.get("success", False):
        raise HTTPException(status_code=404, detail=result.get("error", "Evacuation failed"))
    return result


@app.post("/api/v1/mission/run-detection")
def trigger_dual_modality_detection():
    """Re-runs real SegFormer-B3 + Flood-SigLIP + YOLO11s + Kalman GPS + TOPSIS."""
    summary = orchestrator.run_full_detection_cycle()
    return {
        "status": "DETECTION_CYCLE_COMPLETE",
        "summary": summary
    }


@app.get("/api/v1/mission/drone-frame/{cluster_id}")
def get_drone_frame(cluster_id: str):
    """Returns real YOLO11s-annotated UAV video frame and live telemetry for the cluster."""
    telemetry = orchestrator.cluster_telemetry.get(cluster_id)
    if not telemetry:
        raise HTTPException(status_code=404, detail=f"No live UAV telemetry available for {cluster_id}")

    frame_file = telemetry.get("annotated_frame_path") or telemetry.get("source_frame_path")
    frame_file = orchestrator._resolve_data_path(frame_file) if frame_file else ""
    if not frame_file or not os.path.exists(frame_file):
        raise HTTPException(status_code=404, detail="Annotated UAV frame not found on disk")

    with open(frame_file, "rb") as f:
        encoded = base64.b64encode(f.read()).decode("utf-8")

    return {
        "cluster_id": cluster_id,
        "landmark_name": telemetry.get("landmark_name", ""),
        "sector_id": telemetry.get("sector_id", ""),
        "image_base64": f"data:image/png;base64,{encoded}",
        "resolution": telemetry.get("resolution", "1280x720"),
        "sensor_mode": telemetry.get("sensor_mode", "Real Aerial Optical UAV Feed"),
        "model": telemetry.get("model", "YOLO11s + SegFormer-B3 + FloodSigLIP"),
        "detected_class": telemetry.get("detected_class", "Person (Flood Victim)"),
        "detections_count": telemetry.get("detections_count", 0),
        "avg_confidence": telemetry.get("avg_confidence", 0.0),
        "max_confidence": telemetry.get("max_confidence", 0.0),
        "avg_fused_score": telemetry.get("avg_fused_score", 0.0),
        "altitude_m": telemetry.get("altitude_m", 0.0),
        "source_feed": telemetry.get("source_video", ""),
        "gps_accuracy": telemetry.get("gps_accuracy", ""),
        "filter_algorithm": telemetry.get("filter_algorithm", "6-DOF Linear Kalman + Haversine"),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True, app_dir=root_dir)
