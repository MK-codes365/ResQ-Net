"""UAV detection pipeline running real YOLO11s on extracted aerial flood footage."""

import json
import logging
import os
from typing import Dict, List, Optional

import cv2
import numpy as np

from configs.config import ResGeoAIConfig
from uav.flight_planner import plan_uav_mission
from uav.victim_detector import (
    detect_victims_in_frame,
    draw_uav_annotations,
    load_uav_detector,
)
from utils.io import save_json

logger = logging.getLogger("res_geo_ai.uav")


def _load_real_sortie_records(
    region: Dict,
    output_dir: str,
    uav_cfg,
    uav_frames_dir: Optional[str] = None,
    sortie_frames_by_tile: Optional[Dict[str, List[Dict]]] = None,
) -> List[Dict]:
    """Load real extracted UAV frame paths & waypoints from sortie manifest or directory."""
    tile_id = region["tile_id"]

    if sortie_frames_by_tile and tile_id in sortie_frames_by_tile:
        return sortie_frames_by_tile[tile_id]

    candidate_dirs = []
    if uav_frames_dir:
        candidate_dirs.append(os.path.join(uav_frames_dir, tile_id))
    candidate_dirs.append(os.path.join(os.path.dirname(output_dir), "uav_frames", tile_id))
    candidate_dirs.append(os.path.join(output_dir, "uav_frames", tile_id))

    for tile_dir in candidate_dirs:
        manifest_path = os.path.join(tile_dir, "manifest.json")
        if os.path.exists(manifest_path):
            with open(manifest_path, "r", encoding="utf-8") as f:
                raw = json.load(f)
            records = raw if isinstance(raw, list) else raw.get("frames", [])
            valid = [r for r in records if r.get("frame_path") and os.path.exists(r["frame_path"])]
            if valid:
                return valid

        if os.path.isdir(tile_dir):
            img_files = sorted(
                os.path.join(tile_dir, fn)
                for fn in os.listdir(tile_dir)
                if fn.lower().endswith((".png", ".jpg", ".jpeg"))
                and "_annotated" not in fn.lower()
            )
            if img_files:
                mission = plan_uav_mission(region, uav_cfg)
                waypoints = mission["waypoints"]
                records = []
                for idx, fp in enumerate(img_files):
                    wp = waypoints[min(idx, len(waypoints) - 1)]
                    records.append({
                        "frame_path": fp,
                        "source_video": os.path.basename(fp),
                        "source_frame_idx": idx,
                        "waypoint": wp,
                    })
                return records

    return []


def run_uav_pipeline(
    cfg: ResGeoAIConfig,
    flood_regions: List[Dict],
    output_dir: str,
    uav_frames_dir: Optional[str] = None,
    sortie_frames_by_tile: Optional[Dict[str, List[Dict]]] = None,
) -> List[Dict]:
    """Deploy UAV sorties to validated flood regions and run real YOLO11s victim detection."""
    if not flood_regions:
        logger.warning("No flood regions to deploy UAVs to.")
        return []

    model = load_uav_detector(getattr(cfg.uav, "weights_path", None), device=cfg.device)
    all_victim_detections: List[Dict] = []

    for region in flood_regions:
        tile_id = region["tile_id"]
        records = _load_real_sortie_records(
            region=region,
            output_dir=output_dir,
            uav_cfg=cfg.uav,
            uav_frames_dir=uav_frames_dir,
            sortie_frames_by_tile=sortie_frames_by_tile,
        )
        if not records:
            logger.warning(f"No real UAV frames available for flood sector {tile_id}; skipping.")
            continue

        annotated_dir = os.path.join(output_dir, "uav_annotated", tile_id)
        os.makedirs(annotated_dir, exist_ok=True)

        tile_det_count = 0
        for idx, rec in enumerate(records):
            frame_path = rec["frame_path"]
            frame_bgr = cv2.imread(frame_path)
            if frame_bgr is None:
                logger.warning(f"Unreadable UAV frame {frame_path}")
                continue

            frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
            wp = rec["waypoint"]
            dets = detect_victims_in_frame(
                model=model,
                frame_rgb=frame_rgb,
                uav_cfg=cfg.uav,
                imaging_mode="optical",
                device=cfg.device,
            )

            source_video = rec.get("source_video", os.path.basename(frame_path))
            source_idx = rec.get("source_frame_idx", idx)
            annotated_path = os.path.join(annotated_dir, f"sortie_{idx:03d}_annotated.png")
            header = f"{tile_id} | {source_video} f#{source_idx} | ALT {wp.get('altitude', 100.0):.0f}m | DETS: {len(dets)}"
            draw_uav_annotations(frame_rgb, dets, annotated_path, header_text=header)

            for d in dets:
                d["region_id"] = tile_id
                d["frame_index"] = idx
                d["waypoint"] = wp
                d["source_frame_path"] = frame_path
                d["annotated_frame_path"] = annotated_path
                d["source_video"] = f"{source_video} (frame {source_idx})"
                d["sensor_mode"] = "Real Aerial Optical UAV Feed"
                tile_det_count += 1

            all_victim_detections.extend(dets)

        logger.info(
            f"UAV sortie on sector {tile_id}: processed {len(records)} real frames -> {tile_det_count} human victims detected"
        )

    save_path = os.path.join(output_dir, "uav_victim_detections.json")
    save_json(all_victim_detections, save_path)
    logger.info(f"UAV pipeline complete: {len(all_victim_detections)} total real victim detections -> {save_path}")
    return all_victim_detections
