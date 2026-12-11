"""
ResQ-Net Master Mission Orchestrator (Real GIS + Real Pretrained AI Telemetry).
Coordinates Satellite SegFormer-B3, Flood-Image-Detection SigLIP, YOLO11s UAV Detection,
WGS84 Kalman Localization, Hydrodynamic OSM+SRTM Routing, TOPSIS Triage, and Fleet Dispatch.
"""

import importlib.util
import json
import logging
import os
import sys
from typing import Any, Dict, List, Optional

# Ensure res_geo_ai is importable cleanly when full vision stack is installed
_APP_PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
_REPO_ROOT = os.path.abspath(os.path.join(_APP_PIPELINE_DIR, "..", "..", ".."))
res_geo_ai_path = os.path.join(_REPO_ROOT, "backend", "res_geo_ai")
if res_geo_ai_path not in sys.path:
    sys.path.insert(0, res_geo_ai_path)

from backend.app.config import VEHICLE_FLEET_PROFILES
from backend.app.dispatch.fleet_optimizer import FleetDispatchOptimizer, VehicleMissionPlan
from backend.app.geospatial.disaster_zone import DisasterZoneRegistry
from backend.app.geospatial.satellite_imagery_engine import RemoteSensingImageryEngine
from backend.app.prioritization.priority_queue import IndexedMaxPriorityQueue
from backend.app.prioritization.topsis_engine import (
    SurvivorClusterProfile,
    TOPSISTriageEngine,
    TriageAssessmentResult,
)
from backend.app.routing.dynamic_pathfinder import DynamicPathfinder
from backend.app.routing.road_network import DynamicRoadNetworkEngine

logger = logging.getLogger("resq_net.orchestrator")


class MissionOrchestrator:
    """Central coordinator wiring real GIS, real CV pipelines, and humanitarian dispatch."""

    def __init__(self, data_dir: str = "data/live_mission"):
        self.data_dir = (
            data_dir
            if os.path.isabs(data_dir)
            else os.path.abspath(os.path.join(_REPO_ROOT, data_dir))
        )
        os.makedirs(self.data_dir, exist_ok=True)
        self.videos_dir = os.path.join(_REPO_ROOT, "frontend", "public", "videos")

        # 1. Core Real Geospatial & Routing Engines (OSM + SRTM 30m DEM)
        self.zone = DisasterZoneRegistry(data_dir=self.data_dir)
        self.road_engine = DynamicRoadNetworkEngine(self.zone)
        self.pathfinder = DynamicPathfinder(self.road_engine)
        self.imagery_engine = RemoteSensingImageryEngine(self.zone, data_dir=self.data_dir)

        # 2. Prioritization & Fleet Dispatch Engines
        self.topsis_engine = TOPSISTriageEngine()
        self.priority_queue = IndexedMaxPriorityQueue()
        self.dispatch_optimizer = FleetDispatchOptimizer(self.zone, self.pathfinder)

        # 3. Live Mission State
        self.water_level_rise_m: float = 1.8
        self.geojson_path: str = ""
        self.tiles_meta: List[Dict[str, Any]] = []
        self.flood_regions: List[Dict[str, Any]] = []
        self.uav_detections: List[Dict[str, Any]] = []
        self.gps_clusters: List[Dict[str, Any]] = []
        self.survivor_profiles: Dict[str, SurvivorClusterProfile] = {}
        self.cluster_telemetry: Dict[str, Dict[str, Any]] = {}
        self.triage_results: List[TriageAssessmentResult] = []
        self.active_missions: List[VehicleMissionPlan] = []
        self.total_evacuated_counter: int = 0

        # 4. Track output directory and optional full AI config
        self.outputs_dir = os.path.join(self.data_dir, "outputs")
        os.makedirs(self.outputs_dir, exist_ok=True)
        self.geo_cfg = None
        if self._can_run_full_vision_stack():
            from configs.config import load_config

            config_path = os.path.join(res_geo_ai_path, "configs", "default.yaml")
            self.geo_cfg = load_config(config_path)
            self.geo_cfg.output_dir = self.outputs_dir
            self.geo_cfg.device = "cpu"

        # Initialize real tiles, flood state, and vision telemetry
        self.bootstrap_scenario()

    def _resolve_data_path(self, raw_path: str) -> str:
        """Resolve Windows or Unix asset paths cleanly relative to active self.data_dir."""
        if not raw_path:
            return ""
        if os.path.exists(raw_path):
            return os.path.abspath(raw_path)

        normalized = raw_path.replace("\\", "/")
        for marker in ("data/live_mission/", "outputs/", "uav_frames/"):
            idx = normalized.lower().find(marker)
            if idx != -1:
                suffix = normalized[idx + len("data/live_mission/"):] if marker == "data/live_mission/" else normalized[idx:]
                candidate = os.path.join(self.data_dir, *suffix.split("/"))
                if os.path.exists(candidate):
                    return os.path.abspath(candidate)
        return raw_path

    def _can_run_full_vision_stack(self) -> bool:
        """Return True only when full PyTorch/Transformers/YOLO stack & weights are enabled."""
        if os.getenv("RENDER", "").lower() == "true":
            return False
        if os.getenv("RESQNET_CLOUD_LITE", "").lower() in ("1", "true", "yes"):
            return False

        yolo_weights = os.path.join(res_geo_ai_path, "saved_models", "yolo11s.pt")
        if not os.path.exists(yolo_weights):
            return False

        return all(
            importlib.util.find_spec(pkg) is not None
            for pkg in ("torch", "transformers", "ultralytics", "cv2")
        )

    def _load_precomputed_ai_telemetry(self) -> Dict[str, Any]:
        """Load verified AI outputs from disk so lightweight cloud deployments stay under 512MB RAM."""
        regions_path = os.path.join(self.outputs_dir, "flood_regions.json")
        dets_path = os.path.join(self.outputs_dir, "uav_victim_detections.json")
        clusters_path = os.path.join(self.outputs_dir, "gps_clusters.json")

        with open(regions_path, "r", encoding="utf-8") as f:
            self.flood_regions = json.load(f)
        with open(dets_path, "r", encoding="utf-8") as f:
            self.uav_detections = json.load(f)
        with open(clusters_path, "r", encoding="utf-8") as f:
            raw_clusters = json.load(f)

        self.gps_clusters = []
        for cl in raw_clusters:
            item = dict(cl)
            item["source_frame_path"] = self._resolve_data_path(item.get("source_frame_path", ""))
            item["annotated_frame_path"] = self._resolve_data_path(item.get("annotated_frame_path", ""))
            self.gps_clusters.append(item)

        self._build_survivor_profiles_from_detections()
        self.run_triage_prioritization()

        return {
            "mode": "lightweight_verified_cache",
            "validated_flood_sectors": len(self.flood_regions),
            "uav_victim_detections": len(self.uav_detections),
            "localized_clusters": len(self.gps_clusters),
            "triage_clusters_ranked": len(self.triage_results),
        }

    def bootstrap_scenario(self) -> None:
        """Load cached real Esri orbital tiles, apply initial river crest, and run real AI."""
        logger.info("Bootstrapping real Cuttack Mahanadi scenario (OSM + SRTM + Esri)...")
        self.geojson_path, self.tiles_meta = self.imagery_engine.ensure_real_satellite_tiles(zoom=14)
        self.road_engine.recalculate_flood_state(self.water_level_rise_m)
        self.run_full_detection_cycle()

    def _load_candidate_recon_previews(self) -> Dict[str, Any]:
        """Extract real preview frames from flood/non-flood UAV videos for sector gating."""
        sector_video_map = {
            "tile_0_1": ("vid3.mp4", 150),  # Urban flooded victims -> positive validation
            "tile_1_0": ("vid4.mp4", 75),   # Flooded riverfront survivors -> positive validation
            "tile_1_1": ("vid1.mp4", 60),   # Flooded rescue channel -> positive validation
            "tile_0_2": ("vid2.mp4", 60),   # Dry/non-flooded check -> negative rejection
            "tile_0_0": ("vid5.mp4", 60),
            "tile_1_2": ("vid5.mp4", 60),
        }
        previews: Dict[str, Any] = {}
        if not os.path.isdir(self.videos_dir):
            return previews

        import cv2

        for tile_id, (video_name, frame_idx) in sector_video_map.items():
            vpath = os.path.join(self.videos_dir, video_name)
            if not os.path.exists(vpath):
                continue
            cap = cv2.VideoCapture(vpath)
            if not cap.isOpened():
                continue
            total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
            target = min(frame_idx, max(0, total - 1)) if total > 0 else frame_idx
            cap.set(cv2.CAP_PROP_POS_FRAMES, target)
            ok, bgr = cap.read()
            cap.release()
            if ok and bgr is not None:
                previews[tile_id] = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        return previews

    def _assign_flood_corridor_waypoints(
        self,
        sortie_frames: Dict[str, List[Dict[str, Any]]],
        flood_regions: List[Dict[str, Any]],
    ) -> None:
        """Align extracted sortie frames to distinct real OSM road nodes along flooded elevations."""
        base_level = getattr(self.zone, "base_river_level_m", 25.0)
        flood_crest = base_level + self.water_level_rise_m
        region_by_id = {r["tile_id"]: r for r in flood_regions}

        for tile_id, records in sortie_frames.items():
            region = region_by_id.get(tile_id)
            if not region or not records:
                continue
            xmin, ymin, xmax, ymax = region["bbox"]

            candidates = []
            for _, data in self.zone.road_graph.nodes(data=True):
                nlat, nlon = float(data["lat"]), float(data["lon"])
                elev = float(data.get("elevation_meters", self.zone.get_elevation_at_coords(nlat, nlon)))
                if ymin <= nlat <= ymax and xmin <= nlon <= xmax and 23.0 <= elev <= 32.0:
                    depth = flood_crest - elev
                    # Prioritize genuinely flooded or near-crest road segments (0.2m .. 3.0m)
                    score = abs(depth - 1.2) if depth > 0.1 else (3.0 - depth)
                    candidates.append((score, nlat, nlon, elev))

            candidates.sort(key=lambda item: item[0])
            selected: List[tuple] = []
            for _, nlat, nlon, elev in candidates:
                if all(self.zone._haversine(nlat, nlon, sl, slo) >= 240.0 for sl, slo, _ in selected):
                    selected.append((nlat, nlon, elev))
                    if len(selected) >= len(records):
                        break

            if not selected:
                continue

            for idx, rec in enumerate(records):
                nlat, nlon, _ = selected[idx % len(selected)]
                rec["waypoint"]["x"] = float(nlon)
                rec["waypoint"]["y"] = float(nlat)

    def run_full_detection_cycle(self) -> Dict[str, Any]:
        """
        Execute real end-to-end multimodal pipeline:
        SegFormer-B3 (Esri) -> SigLIP Flood Validator -> YOLO11s (UAV video) -> GPS Kalman -> TOPSIS.
        """
        outputs_dir = self.outputs_dir
        os.makedirs(outputs_dir, exist_ok=True)

        if not self._can_run_full_vision_stack():
            logger.info("Lightweight cloud runtime active: loading verified AI detection outputs from disk.")
            return self._load_precomputed_ai_telemetry()

        import cv2
        from configs.config import load_config
        from fusion.pipeline import run_fusion_pipeline
        from gps.localization import run_gps_localization
        from satellite.pipeline import run_satellite_pipeline
        from uav.pipeline import run_uav_pipeline

        if self.geo_cfg is None:
            config_path = os.path.join(res_geo_ai_path, "configs", "default.yaml")
            self.geo_cfg = load_config(config_path)
            self.geo_cfg.output_dir = outputs_dir
            self.geo_cfg.device = "cpu"

        if not self.geojson_path or not os.path.exists(self.geojson_path):
            self.geojson_path, self.tiles_meta = self.imagery_engine.ensure_real_satellite_tiles(zoom=14)

        recon_previews = self._load_candidate_recon_previews()

        # 1. Real Satellite Segmentation + Real Aerial Flood Validation (zero fallback)
        self.flood_regions = run_satellite_pipeline(
            self.geo_cfg,
            self.geojson_path,
            outputs_dir,
            candidate_recon_images=recon_previews,
        )

        if not self.flood_regions:
            logger.warning("Zero flood sectors validated; clearing downstream clusters.")
            self.uav_detections = []
            self.gps_clusters = []
            self.survivor_profiles.clear()
            self.cluster_telemetry.clear()
            self.triage_results = []
            self.priority_queue = IndexedMaxPriorityQueue()
            return {
                "validated_flood_sectors": 0,
                "uav_victim_detections": 0,
                "localized_clusters": 0,
                "triage_clusters_ranked": 0,
            }

        # 2. Extract Real UAV Sortie Frames for Validated Sectors
        sortie_frames = self.imagery_engine.extract_real_uav_sortie_frames(self.flood_regions)
        self._assign_flood_corridor_waypoints(sortie_frames, self.flood_regions)

        # 3. Run Real YOLO11s Detector on Extracted Frames
        uav_frames_dir = os.path.join(self.data_dir, "uav_frames")
        self.uav_detections = run_uav_pipeline(
            self.geo_cfg,
            self.flood_regions,
            outputs_dir,
            uav_frames_dir=uav_frames_dir,
            sortie_frames_by_tile=sortie_frames,
        )

        # 4. Multimodal Bayesian Fusion & WGS84 Kalman Spatial Clustering
        fused = run_fusion_pipeline(self.geo_cfg, self.flood_regions, self.uav_detections)
        self.gps_clusters = run_gps_localization(self.geo_cfg, fused, outputs_dir)

        # 5. Convert Authentic Localized Clusters into TOPSIS Triage Profiles
        self._build_survivor_profiles_from_detections()

        # 6. Rank Triage Queue
        self.run_triage_prioritization()

        return {
            "validated_flood_sectors": len(self.flood_regions),
            "uav_victim_detections": len(self.uav_detections),
            "localized_clusters": len(self.gps_clusters),
            "triage_clusters_ranked": len(self.triage_results),
        }

    def _build_survivor_profiles_from_detections(self) -> None:
        """Build survivor profiles and telemetry strictly from localized AI detections."""
        self.survivor_profiles.clear()
        self.cluster_telemetry.clear()

        if not self.gps_clusters:
            return

        base_river_level = getattr(self.zone, "base_river_level_m", 25.0)
        current_flood_crest = base_river_level + self.water_level_rise_m
        depots = list(self.zone.depots.values())
        name_counts: Dict[str, int] = {}

        for idx, c in enumerate(self.gps_clusters, start=1):
            cluster_id = f"CLU_{idx:02d}"
            lat = float(c["lat"])
            lon = float(c["lon"])

            ground_elev = self.zone.get_elevation_at_coords(lat, lon)
            depth = max(0.0, round(current_flood_crest - ground_elev, 2))
            stranded = max(1, int(c.get("num_detections", 1)))

            landmark = self.zone.get_nearest_landmark_name(lat, lon)
            name_counts[landmark] = name_counts.get(landmark, 0) + 1
            display_name = (
                landmark if name_counts[landmark] == 1 else f"{landmark} Sector-{name_counts[landmark]}"
            )

            access_dist = min(
                (self.zone._haversine(lat, lon, d.lat, d.lon) for d in depots),
                default=800.0,
            )

            # Deterministic vulnerability & isolation metrics derived from physical flood depth & distance
            vuln_ratio = min(
                0.92,
                round(0.28 + 0.16 * min(depth, 2.5) + 0.03 * min(stranded, 8), 2),
            )
            isolation_hrs = round(
                2.0 + depth * 1.35 + (access_dist / 2200.0),
                1,
            )

            structural_floors = 2 if ground_elev >= 27.0 else 1

            self.survivor_profiles[cluster_id] = SurvivorClusterProfile(
                cluster_id=cluster_id,
                name=display_name,
                lat=lat,
                lon=lon,
                stranded_count=stranded,
                water_depth_meters=depth,
                vulnerability_ratio=vuln_ratio,
                isolation_hours=isolation_hrs,
                access_distance_meters=round(access_dist, 1),
                structural_floors=structural_floors,
                is_evacuated=False,
            )

            self.cluster_telemetry[cluster_id] = {
                "cluster_id": cluster_id,
                "landmark_name": display_name,
                "sector_id": c.get("region_id", ""),
                "annotated_frame_path": c.get("annotated_frame_path", ""),
                "source_frame_path": c.get("source_frame_path", ""),
                "source_video": c.get("source_video", "Live UAV Video Feed"),
                "resolution": c.get("resolution", "1280x720"),
                "sensor_mode": c.get("sensor_mode", "Real Aerial Optical UAV Feed"),
                "model": "YOLO11s + SegFormer-B3 + FloodSigLIP",
                "detected_class": f"Person ({stranded} localized)",
                "detections_count": stranded,
                "avg_confidence": round(float(c.get("avg_confidence", 0.0)), 3),
                "max_confidence": round(float(c.get("max_confidence", 0.0)), 3),
                "avg_fused_score": round(float(c.get("avg_fused_score", 0.0)), 3),
                "altitude_m": round(float(c.get("altitude_m", 80.0)), 1),
                "gps_accuracy": f"±{round(float(c.get('avg_error_m', 2.0)), 1)}m (Kalman Smoothed)",
                "filter_algorithm": "6-DOF Linear Kalman + Haversine",
            }

    def run_triage_prioritization(self) -> List[TriageAssessmentResult]:
        """Compute TOPSIS scores across live clusters and update indexed max-heap."""
        profiles = list(self.survivor_profiles.values())
        self.triage_results = self.topsis_engine.evaluate_clusters(profiles)

        self.priority_queue = IndexedMaxPriorityQueue()
        for res in self.triage_results:
            if not res.is_evacuated:
                self.priority_queue.insert_or_update(res.cluster_id, res.urgency_score, res)
        return self.triage_results

    def simulate_water_rise(self, new_water_rise_m: float) -> Dict[str, Any]:
        """Re-compute OSM road inundation depths & DEM cluster submersion for a new crest."""
        self.water_level_rise_m = round(float(new_water_rise_m), 2)
        road_telemetry = self.road_engine.recalculate_flood_state(self.water_level_rise_m)

        base_river_level = getattr(self.zone, "base_river_level_m", 25.0)
        current_flood_crest = base_river_level + self.water_level_rise_m

        for profile in self.survivor_profiles.values():
            ground_elev = self.zone.get_elevation_at_coords(profile.lat, profile.lon)
            profile.water_depth_meters = max(0.0, round(current_flood_crest - ground_elev, 2))

        self.run_triage_prioritization()
        self.active_missions = []

        return {
            "success": True,
            "new_water_rise_m": self.water_level_rise_m,
            "flood_crest_elevation_m": round(current_flood_crest, 2),
            "road_network_telemetry": road_telemetry,
            "triage_clusters_updated": len(self.triage_results),
            "critical_p1_count": sum(
                1 for r in self.triage_results if r.triage_level == "P1_IMMEDIATE" and not r.is_evacuated
            ),
        }

    def dispatch_rescue_fleet(self, max_missions: int = 4) -> List[Dict[str, Any]]:
        """Solve multi-depot vehicle dispatch against current dynamic road network."""
        missions = self.dispatch_optimizer.generate_dispatch_plan(
            self.triage_results,
            max_missions=max_missions,
        )
        self.active_missions = missions

        return [
            {
                "mission_id": m.mission_id,
                "vehicle_type": m.vehicle_type,
                "vehicle_name": m.vehicle_name,
                "depot_id": m.depot_id,
                "depot_name": m.depot_name,
                "assigned_clusters": m.assigned_clusters,
                "total_victims_evacuated": m.total_victims_evacuated,
                "vehicle_capacity": m.vehicle_capacity,
                "total_distance_km": m.total_distance_km,
                "total_duration_minutes": m.total_duration_minutes,
                "route_polyline": m.route_polyline,
                "status": m.status,
            }
            for m in missions
        ]

    def execute_evacuation(self, cluster_id: str, evacuated_count: Optional[int] = None) -> Dict[str, Any]:
        """Mark victims evacuated and dynamically update TOPSIS max-heap."""
        profile = self.survivor_profiles.get(cluster_id)
        if not profile:
            return {"success": False, "error": f"Cluster {cluster_id} not found"}

        if evacuated_count is None or evacuated_count >= profile.stranded_count:
            evacuated_now = profile.stranded_count
            profile.stranded_count = 0
            profile.is_evacuated = True
        else:
            evacuated_now = int(evacuated_count)
            profile.stranded_count = max(0, profile.stranded_count - evacuated_now)

        self.total_evacuated_counter += evacuated_now
        self.run_triage_prioritization()

        return {
            "success": True,
            "cluster_id": cluster_id,
            "evacuated_now": evacuated_now,
            "remaining_stranded": profile.stranded_count,
            "is_evacuated": profile.is_evacuated,
            "total_evacuated_so_far": self.total_evacuated_counter,
        }

    def get_mission_status(self) -> Dict[str, Any]:
        """Return live telemetry snapshot consumed by the tactical dashboard HUD."""
        total_stranded = sum(
            c.stranded_count for c in self.survivor_profiles.values() if not c.is_evacuated
        )
        p1_cases = sum(
            1 for r in self.triage_results if r.triage_level == "P1_IMMEDIATE" and not r.is_evacuated
        )
        p2_cases = sum(
            1 for r in self.triage_results if r.triage_level == "P2_URGENT" and not r.is_evacuated
        )
        p3_cases = sum(
            1 for r in self.triage_results if r.triage_level == "P3_DELAYED" and not r.is_evacuated
        )

        top_target = self.priority_queue.peek_max()
        top_target_dict = (
            {
                "cluster_id": top_target.cluster_id,
                "name": top_target.name,
                "urgency_score": top_target.urgency_score,
                "triage_level": top_target.triage_level,
                "stranded_count": top_target.stranded_count,
                "water_depth_meters": top_target.water_depth_meters,
                "vulnerability_ratio": top_target.vulnerability_ratio,
            }
            if top_target
            else None
        )

        vehicle_specs = [
            {
                "type": v_key,
                "name": spec.display_name,
                "max_clearance_m": spec.max_water_clearance_meters,
                "speed_kmh": spec.base_speed_kmh,
                "capacity": spec.passenger_capacity,
            }
            for v_key, spec in VEHICLE_FLEET_PROFILES.items()
        ]

        depots_list = [
            {
                "depot_id": d.depot_id,
                "name": d.name,
                "lat": d.lat,
                "lon": d.lon,
                "elevation_meters": d.elevation_meters,
                "depot_type": d.depot_type,
                "available_vehicles": d.available_vehicles,
            }
            for d in self.zone.depots.values()
        ]

        return {
            "mission_theater": "Cuttack-Mahanadi Real GIS Flood Zone",
            "water_level_rise_meters": self.water_level_rise_m,
            "base_river_level_m": getattr(self.zone, "base_river_level_m", 25.0),
            "total_stranded_victims": total_stranded,
            "total_rescued_victims": self.total_evacuated_counter,
            "active_missions_count": len(self.active_missions),
            "triage_summary": {
                "p1_critical_immediate": p1_cases,
                "p2_urgent": p2_cases,
                "p3_delayed": p3_cases,
                "total_active_clusters": p1_cases + p2_cases + p3_cases,
            },
            "top_priority_target": top_target_dict,
            "vehicle_fleet_specs": vehicle_specs,
            "depots": depots_list,
            "pipeline_telemetry": {
                "validated_sectors": len(self.flood_regions),
                "uav_detections": len(self.uav_detections),
                "localized_clusters": len(self.gps_clusters),
                "osm_road_segments": self.zone.road_graph.number_of_edges(),
            },
        }
