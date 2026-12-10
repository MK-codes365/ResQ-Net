"""Real SegFormer-B3 satellite flood water & infrastructure segmentation inference."""

from typing import Dict, List, Tuple
import numpy as np
from PIL import Image
import torch

from satellite.segformer import INFRA_CLASS_IDS, WATER_CLASS_IDS


def compute_flood_coverage(prob_map: np.ndarray, threshold: float = 0.15) -> float:
    """Calculates percentage of pixels with predicted water probability above threshold."""
    flood_mask = prob_map > threshold
    return float(flood_mask.sum()) / float(flood_mask.size) * 100.0


def detect_infrastructure_overlap(flood_mask: np.ndarray, seg_map: np.ndarray) -> bool:
    """Checks whether water regions intersect or border urban buildings, roads, or bridges."""
    infra_mask = np.isin(seg_map, INFRA_CLASS_IDS)
    if not infra_mask.any():
        return False
    # Check direct boundary adjacency via 3x3 morphological dilation of water mask
    import cv2
    dilated_water = cv2.dilate(flood_mask.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    overlap = np.logical_and(dilated_water, infra_mask)
    return bool(overlap.sum() > 0)


def run_flood_detection_on_tile(
    model_bundle: Tuple,
    tile_img: np.ndarray,
    tile_meta: Dict,
    flood_threshold: float = 0.25,
    device: str = "cpu",
    target_size: int = 512,
) -> Dict:
    """Runs genuine SegFormer-B3 forward pass on an RGB orbital satellite tile."""
    processor, model = model_bundle
    model_device = next(model.parameters()).device

    pil_img = Image.fromarray(tile_img).convert("RGB")
    inputs = processor(images=pil_img, return_tensors="pt")
    inputs = {k: v.to(model_device) for k, v in inputs.items()}

    with torch.no_grad():
        logits = model(**inputs).logits  # [1, 150, H/4, W/4]
        probs = torch.softmax(logits, dim=1)
        water_prob_tensor = probs[0, list(WATER_CLASS_IDS), :, :].sum(dim=0)
        seg_map = logits.argmax(dim=1).squeeze(0).cpu().numpy()
        flood_prob = water_prob_tensor.cpu().numpy()

    # Include argmax water classes directly in binary mask as well
    argmax_water = np.isin(seg_map, WATER_CLASS_IDS)
    flood_mask = np.logical_or(argmax_water, flood_prob > flood_threshold)
    coverage = round(float(flood_mask.sum()) / float(flood_mask.size) * 100.0, 2)
    infra_overlap = detect_infrastructure_overlap(flood_mask, seg_map)
    infra_pct = round(float(np.isin(seg_map, INFRA_CLASS_IDS).mean() * 100.0), 2)

    return {
        "tile_id": tile_meta["id"],
        "bbox": tile_meta["bbox"],
        "flood_coverage": coverage,
        "infra_coverage": infra_pct,
        "infra_overlap": infra_overlap,
        "flood_mask": flood_mask,
        "seg_map": seg_map,
        "flood_prob_map": flood_prob,
        "is_candidate": coverage >= 4.0 and (infra_overlap or coverage >= 12.0),
    }


def batch_detect_floods(
    model_bundle: Tuple,
    tile_images: List[np.ndarray],
    tile_metas: List[Dict],
    flood_threshold: float = 0.25,
    device: str = "cpu",
    target_size: int = 512,
) -> List[Dict]:
    """Processes all valid satellite tiles through SegFormer-B3."""
    return [
        run_flood_detection_on_tile(model_bundle, img, meta, flood_threshold, device, target_size=target_size)
        for img, meta in zip(tile_images, tile_metas)
    ]


def select_high_risk_regions(detection_results: List[Dict], coverage_threshold: float = 4.0) -> List[Dict]:
    """Selects tiles with genuine SegFormer water presence bordering urban corridors or major rivers."""
    return [
        r for r in detection_results
        if r["flood_coverage"] >= coverage_threshold and (r["infra_overlap"] or r["flood_coverage"] >= 10.0)
    ]
