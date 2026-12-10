"""Orchestrates real satellite flood segmentation (SegFormer-B3) and flood validation."""

import json
import os
from typing import Dict, List, Optional
import cv2
import numpy as np

from configs.config import ResGeoAIConfig
from satellite.tessellation import get_tile_centroid
from satellite.segformer import load_segformer
from satellite.flood_detection import batch_detect_floods, select_high_risk_regions
from satellite.flood_validation import load_xception_validator, validate_flood_candidates
from utils.io import save_json
from utils.logger import get_logger

logger = get_logger(__name__)


def load_real_satellite_tiles(data_dir: str) -> tuple[List[Dict], List[np.ndarray]]:
    """Loads genuine Esri satellite tiles and exact WGS84 bounding boxes from satellite_tiles_index.json."""
    index_path = os.path.join(data_dir, "satellite_tiles_index.json")
    if not os.path.exists(index_path):
        raise FileNotFoundError(f"Satellite tiles index not found at {index_path}")

    with open(index_path, "r", encoding="utf-8") as f:
        tile_metas = json.load(f).get("tiles", [])

    if not tile_metas:
        raise RuntimeError(f"No satellite tiles listed in {index_path}")

    images = []
    for meta in tile_metas:
        img_path = meta["file"]
        if not os.path.exists(img_path):
            raise FileNotFoundError(f"Satellite tile image missing: {img_path}")
        bgr = cv2.imread(img_path)
        if bgr is None:
            raise RuntimeError(f"Failed to decode satellite image: {img_path}")
        images.append(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))

    return tile_metas, images


def run_satellite_pipeline(
    cfg: ResGeoAIConfig,
    region_geojson: str,
    output_dir: str,
    candidate_recon_images: Optional[Dict[str, np.ndarray]] = None,
) -> List[Dict]:
    """
    Real satellite-to-aerial flood verification pipeline:
    1. SegFormer-B3 segments real Esri orbital tiles for water channels & urban infrastructure
    2. Real Flood-Image-Detection classifier validates candidate sectors
    """
    data_dir = os.path.dirname(region_geojson)
    logger.info(f"Loading real orbital satellite tiles from: {data_dir}")
    tiles, tile_images = load_real_satellite_tiles(data_dir)
    logger.info(f"Loaded real satellite tiles: {len(tiles)}")

    # 1. SegFormer-B3 Flood & Infrastructure Segmentation
    logger.info("Running pretrained SegFormer-B3 (ADE20K) segmentation...")
    segformer = load_segformer(device=cfg.device)
    detection_results = batch_detect_floods(
        segformer,
        tile_images,
        tiles,
        flood_threshold=0.25,
        device=cfg.device,
    )

    candidates = select_high_risk_regions(detection_results, coverage_threshold=4.0)
    logger.info(f"SegFormer water/infrastructure candidate tiles: {len(candidates)} -> {[c['tile_id'] for c in candidates]}")
    if not candidates:
        return []

    # 2. Validate candidate inundation zones using real aerial flood reconnaissance imagery
    logger.info("Validating candidate sectors with pretrained Flood-Image-Detection (SigLIP)...")
    validator = load_xception_validator(device=cfg.device)
    cand_imgs = []
    for c in candidates:
        tid = c["tile_id"]
        if candidate_recon_images and tid in candidate_recon_images:
            cand_imgs.append(candidate_recon_images[tid])
        else:
            cand_imgs.append(tile_images[tiles.index(next(t for t in tiles if t["id"] == tid))])

    validated_regions = validate_flood_candidates(
        validator,
        candidates,
        cand_imgs,
        conf_threshold=0.65,
        device=cfg.device,
    )

    deploy_regions = []
    for region in validated_regions:
        bx = region["bbox"]
        region["centroid"] = get_tile_centroid({"xmin": bx[0], "xmax": bx[2], "ymin": bx[1], "ymax": bx[3]})
        region["deploy_uav"] = True
        deploy_regions.append({
            "tile_id": region["tile_id"],
            "bbox": region["bbox"],
            "centroid": region["centroid"],
            "flood_coverage": region["flood_coverage"],
            "infra_coverage": region.get("infra_coverage", 0.0),
            "infra_overlap": region["infra_overlap"],
            "validation_score": region["validation_score"],
            "validated": region["validated"],
            "deploy_uav": True,
        })

    logger.info(f"Validated flood sectors for UAV reconnaissance: {len(deploy_regions)}")
    os.makedirs(output_dir, exist_ok=True)
    save_json(deploy_regions, os.path.join(output_dir, "flood_regions.json"))
    return deploy_regions
