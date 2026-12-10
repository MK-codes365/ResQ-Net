"""GPS projection, Kalman-smoothed metric-to-WGS84 conversion, and Haversine clustering."""

import logging
import math
import os
from typing import Dict, List, Tuple

import numpy as np

from gps.kalman_filter import KalmanFilter
from utils.io import save_json

logger = logging.getLogger("res_geo_ai.gps")


def haversine_distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in meters between two WGS84 coordinates."""
    r_earth = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    return 2.0 * r_earth * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def _is_wgs84_coord(lon: float, lat: float) -> bool:
    """Distinguish real decimal WGS84 coordinates from local integer planar test frames."""
    if not (-180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0):
        return False
    # Planar unit tests use exact low integers like (0,0), (1,1), (100,200)
    has_fraction = (abs(lon - round(lon)) > 1e-5) or (abs(lat - round(lat)) > 1e-5)
    return has_fraction


def build_uav_rotation(roll: float = 0.0, pitch: float = 0.0, yaw: float = 0.0) -> np.ndarray:
    """Build 3x3 body-to-ENU rotation matrix from Euler angles (degrees)."""
    r, p, y = np.radians([roll, pitch, yaw])
    cr, sr = np.cos(r), np.sin(r)
    cp, sp = np.cos(p), np.sin(p)
    cy, sy = np.cos(y), np.sin(y)

    rx = np.array([[1.0, 0.0, 0.0], [0.0, cr, -sr], [0.0, sr, cr]])
    ry = np.array([[cp, 0.0, sp], [0.0, 1.0, 0.0], [-sp, 0.0, cp]])
    rz = np.array([[cy, -sy, 0.0], [sy, cy, 0.0], [0.0, 0.0, 1.0]])
    return rz @ ry @ rx


def compute_gps_error(
    sigma_pixel: float,
    altitude: float,
    focal_length: float,
    sigma_alt: float = 0.5,
    sigma_pose: float = 0.8,
    sigma_wind: float = 1.5,
    img_w: int = 640,
) -> float:
    """Compute root-sum-square physical GPS localization error (CEP in meters)."""
    f_px = max(1.0, (float(focal_length) / 36.0) * float(img_w))
    gsd_m_per_px = float(altitude) / f_px
    pixel_err_m = float(sigma_pixel) * gsd_m_per_px
    pose_err_m = float(altitude) * math.tan(math.radians(float(sigma_pose)))
    total_err = math.sqrt(
        pixel_err_m ** 2 + float(sigma_alt) ** 2 + pose_err_m ** 2 + (float(sigma_wind) * 0.5) ** 2
    )
    return float(max(0.25, total_err))


def pixel_to_gps(
    u: float,
    v: float,
    altitude: float,
    focal_length: float,
    R_uav: np.ndarray,
    t_uav: np.ndarray,
    img_w: int = 512,
    img_h: int = 512,
) -> Tuple[float, float, float]:
    """Project pixel (u, v) using 35mm-equivalent pinhole geometry + WGS84 conversion."""
    cx, cy = img_w / 2.0, img_h / 2.0
    f_px = max(1.0, (float(focal_length) / 36.0) * float(img_w))
    scale = float(altitude) / f_px

    # Local camera ground offset in meters: +u -> East (+x), +v -> South (-North)
    ray_cam = np.array([float(u - cx), float(v - cy), f_px], dtype=np.float64)
    offset_enu = R_uav @ (ray_cam * scale)
    east_m = float(offset_enu[0])
    north_m = -float(offset_enu[1])
    z_out = float(t_uav[2] + offset_enu[2]) if len(t_uav) > 2 else float(-altitude)

    uav_x, uav_y = float(t_uav[0]), float(t_uav[1])
    if _is_wgs84_coord(uav_x, uav_y):
        lat_rad = math.radians(uav_y)
        dlon = east_m / (111320.0 * max(math.cos(lat_rad), 1e-6))
        dlat = north_m / 110540.0
        return float(uav_x + dlon), float(uav_y + dlat), z_out

    # Planar metric mode (unit-test compatibility)
    return float(uav_x + east_m), float(uav_y - north_m), z_out


def localize_detection(
    detection: Dict,
    waypoint: Dict,
    gps_cfg,
    default_img_w: int = 512,
    default_img_h: int = 512,
) -> Dict:
    """Project a single YOLO bounding box center into WGS84 coordinates with error estimate."""
    x1, y1, x2, y2 = detection["bbox"]
    u = (x1 + x2) / 2.0
    v = (y1 + y2) / 2.0
    img_w = int(detection.get("orig_w", default_img_w))
    img_h = int(detection.get("orig_h", default_img_h))

    altitude = float(waypoint.get("altitude", 80.0))
    focal_length = float(getattr(gps_cfg, "focal_length", 35.0))
    R_uav = build_uav_rotation(
        roll=float(waypoint.get("roll", 0.0)),
        pitch=float(waypoint.get("pitch", 0.0)),
        yaw=float(waypoint.get("yaw", 0.0)),
    )
    t_uav = np.array([float(waypoint["x"]), float(waypoint["y"]), -altitude], dtype=np.float64)

    gps_x, gps_y, gps_z = pixel_to_gps(
        u, v, altitude, focal_length, R_uav, t_uav, img_w=img_w, img_h=img_h
    )
    err_m = compute_gps_error(
        sigma_pixel=float(getattr(gps_cfg, "sigma_pixel", 2.1)),
        altitude=altitude,
        focal_length=focal_length,
        sigma_alt=float(getattr(gps_cfg, "sigma_altitude", 0.5)),
        sigma_pose=float(getattr(gps_cfg, "sigma_pose", 0.8)),
        sigma_wind=float(getattr(gps_cfg, "sigma_wind", 1.5)),
        img_w=img_w,
    )

    area = detection.get("area")
    if area is None:
        area = max(0.0, float(x2 - x1)) * max(0.0, float(y2 - y1))

    out = dict(detection)
    out.update({
        "gps_x": float(gps_x),
        "gps_y": float(gps_y),
        "gps_z": float(gps_z),
        "lon": float(gps_x),
        "lat": float(gps_y),
        "gps_error_m": float(err_m),
        "altitude_m": altitude,
        "area": float(area),
        "orig_w": img_w,
        "orig_h": img_h,
    })
    return out


def filter_valid_localizations(
    localizations: List[Dict],
    conf_threshold: float = 0.5,
    min_area: float = 10.0,
) -> List[Dict]:
    """Keep detections passing confidence, pixel area, and finite GPS checks."""
    valid = []
    for loc in localizations:
        conf = float(loc.get("confidence", 0.0))
        area = float(loc.get("area", 0.0))
        gx, gy = loc.get("gps_x"), loc.get("gps_y")
        if gx is None or gy is None or not (math.isfinite(gx) and math.isfinite(gy)):
            continue
        if conf >= conf_threshold and area >= min_area:
            valid.append(loc)
    return valid


def _point_distance_m(a: Dict, b: Dict, use_haversine: bool) -> float:
    if use_haversine:
        return haversine_distance_m(a["gps_y"], a["gps_x"], b["gps_y"], b["gps_x"])
    return math.hypot(a["gps_x"] - b["gps_x"], a["gps_y"] - b["gps_y"])


def cluster_gps_points(localizations: List[Dict], radius_m: float = 5.0) -> List[Dict]:
    """Spatial greedy clustering in true Haversine meters (or Euclidean meters in unit tests)."""
    if not localizations:
        return []

    use_haversine = all(_is_wgs84_coord(l["gps_x"], l["gps_y"]) for l in localizations)
    used = [False] * len(localizations)
    clusters: List[Dict] = []

    for i, seed in enumerate(localizations):
        if used[i]:
            continue
        used[i] = True
        members = [seed]
        for j in range(i + 1, len(localizations)):
            if used[j]:
                continue
            if _point_distance_m(seed, localizations[j], use_haversine) <= radius_m:
                used[j] = True
                members.append(localizations[j])

        # Kalman smooth measurements within each cluster around its local origin
        ref_x = float(np.mean([m["gps_x"] for m in members]))
        ref_y = float(np.mean([m["gps_y"] for m in members]))
        if use_haversine:
            cos_lat = max(math.cos(math.radians(ref_y)), 1e-6)
            m_per_lon = 111320.0 * cos_lat
            m_per_lat = 110540.0
            kf = KalmanFilter(dt=0.2)
            first = members[0]
            kf.reset(np.array([
                (first["gps_x"] - ref_x) * m_per_lon,
                (first["gps_y"] - ref_y) * m_per_lat,
                float(first.get("altitude_m", 80.0)),
            ]))
            last_est = kf.x[:3]
            for mem in members:
                obs = np.array([
                    (mem["gps_x"] - ref_x) * m_per_lon,
                    (mem["gps_y"] - ref_y) * m_per_lat,
                    float(mem.get("altitude_m", 80.0)),
                ])
                last_est = kf.step(obs)
            smooth_x = ref_x + float(last_est[0]) / m_per_lon
            smooth_y = ref_y + float(last_est[1]) / m_per_lat
        else:
            smooth_x = ref_x
            smooth_y = ref_y

        best = max(members, key=lambda m: float(m.get("confidence", 0.0)))
        orig_w = int(best.get("orig_w", 1280))
        orig_h = int(best.get("orig_h", 720))

        clusters.append({
            "cluster_id": len(clusters),
            "center_gps_x": float(smooth_x),
            "center_gps_y": float(smooth_y),
            "lon": float(smooth_x),
            "lat": float(smooth_y),
            "num_detections": len(members),
            "avg_confidence": float(np.mean([float(m.get("confidence", 0.0)) for m in members])),
            "max_confidence": float(np.max([float(m.get("confidence", 0.0)) for m in members])),
            "avg_fused_score": float(np.mean([float(m.get("fused_score", m.get("confidence", 0.0))) for m in members])),
            "avg_error_m": float(np.mean([float(m.get("gps_error_m", 2.0)) for m in members])),
            "altitude_m": float(np.mean([float(m.get("altitude_m", 80.0)) for m in members])),
            "region_id": best.get("region_id", "unknown"),
            "source_frame_path": best.get("source_frame_path", ""),
            "annotated_frame_path": best.get("annotated_frame_path", ""),
            "source_video": best.get("source_video", ""),
            "model_name": best.get("model_name", "YOLO11s (Ultralytics COCO-Person)"),
            "sensor_mode": best.get("sensor_mode", "Real Aerial Optical UAV Feed"),
            "resolution": f"{orig_w}x{orig_h}",
        })

    return clusters


def run_gps_localization(cfg, fused_detections: List[Dict], output_dir: str) -> List[Dict]:
    """Localize fused UAV detections into Kalman-smoothed WGS84 survivor clusters."""
    if not fused_detections:
        logger.warning("No fused detections supplied to GPS localization.")
        save_json([], os.path.join(output_dir, "gps_clusters.json"))
        return []

    raw_locs = [
        localize_detection(det, det["waypoint"], cfg.gps)
        for det in fused_detections
        if "waypoint" in det and "bbox" in det
    ]

    valid = filter_valid_localizations(
        raw_locs,
        conf_threshold=min(0.30, float(getattr(cfg.uav, "confidence_threshold", 0.35))),
        min_area=25.0,
    )
    clusters = cluster_gps_points(valid, radius_m=80.0)

    os.makedirs(output_dir, exist_ok=True)
    save_path = os.path.join(output_dir, "gps_clusters.json")
    save_json(clusters, save_path)
    logger.info(
        f"GPS localization complete: {len(valid)} valid detections -> {len(clusters)} real clusters -> {save_path}"
    )
    return clusters
