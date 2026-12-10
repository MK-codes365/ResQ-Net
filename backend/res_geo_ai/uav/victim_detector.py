"""Real pretrained YOLO11s UAV aerial flood-victim detector (no mock weights)."""

import logging
import os
from typing import Dict, List, Optional

import cv2
import numpy as np
import torch
from ultralytics import YOLO

logger = logging.getLogger("res_geo_ai.uav.victim_detector")

# Kept for downstream class-index compatibility (0 == Person)
CLASS_LABELS = [
    "Person", "Car", "Bicycle", "OtherVehicle", "DontCare",
    "Boat", "LifeBuoy", "Surfboard", "Wood",
]

_DEFAULT_YOLO_PATH = os.path.abspath(
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "saved_models", "yolo11s.pt")
)
_YOLO_MODEL_CACHE: Dict[str, YOLO] = {}


def resolve_yolo_weights_path(weights_path: Optional[str] = None) -> str:
    """Resolve real pretrained yolo11s.pt path, raising if unavailable."""
    candidates = []
    if weights_path and str(weights_path).endswith(".pt") and os.path.exists(weights_path):
        candidates.append(weights_path)
    if os.path.exists(_DEFAULT_YOLO_PATH):
        candidates.append(_DEFAULT_YOLO_PATH)

    if not candidates:
        raise FileNotFoundError(
            f"Pretrained YOLO11s weights not found at '{_DEFAULT_YOLO_PATH}'."
        )
    return os.path.abspath(candidates[0])


def load_uav_detector(weights_path: Optional[str] = None, device: str = "cpu") -> YOLO:
    """Load and cache pretrained Ultralytics YOLO11s model."""
    resolved = resolve_yolo_weights_path(weights_path)
    cache_key = f"{resolved}::{device}"
    if cache_key not in _YOLO_MODEL_CACHE:
        logger.info(f"Loading pretrained YOLO11s weights from {resolved} on {device}")
        model = YOLO(resolved)
        _YOLO_MODEL_CACHE[cache_key] = model
    return _YOLO_MODEL_CACHE[cache_key]


def detect_victims_in_frame(
    model: YOLO,
    frame_rgb: np.ndarray,
    uav_cfg,
    imaging_mode: str = "optical",
    device: str = "cpu",
) -> List[Dict]:
    """Run real YOLO11s inference on a single RGB UAV frame and return COCO-Person boxes."""
    if frame_rgb is None or frame_rgb.size == 0:
        return []

    orig_h, orig_w = frame_rgb.shape[:2]
    conf_thresh = float(getattr(uav_cfg, "confidence_threshold", 0.35))
    iou_thresh = float(getattr(uav_cfg, "iou_threshold", 0.45))

    # Ultralytics expects BGR numpy arrays; convert explicitly from RGB.
    frame_bgr = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2BGR)
    results = model.predict(
        source=frame_bgr,
        conf=conf_thresh,
        iou=iou_thresh,
        classes=[0],  # COCO class 0: Person
        imgsz=640,
        device=device,
        verbose=False,
    )

    detections: List[Dict] = []
    if not results:
        return detections

    boxes = results[0].boxes
    if boxes is None or len(boxes) == 0:
        return detections

    xyxy_arr = boxes.xyxy.detach().cpu().numpy()
    conf_arr = boxes.conf.detach().cpu().numpy()

    for box, conf in zip(xyxy_arr, conf_arr):
        detections.append({
            "bbox": [float(box[0]), float(box[1]), float(box[2]), float(box[3])],
            "confidence": float(conf),
            "label": 0,
            "class_name": "Person",
            "orig_w": int(orig_w),
            "orig_h": int(orig_h),
            "model_name": "YOLO11s (Ultralytics COCO-Person)",
            "imaging_mode": imaging_mode,
        })

    return apply_nms(detections, iou_threshold=iou_thresh)


def detect_victims_batch(
    model: YOLO,
    frames: List[np.ndarray],
    waypoints: List[Dict],
    uav_cfg,
    device: str = "cpu",
    imaging_mode: str = "optical",
) -> List[Dict]:
    """Run YOLO11s inference across extracted UAV sortie frames paired with waypoints."""
    all_detections: List[Dict] = []
    for idx, (frame, wp) in enumerate(zip(frames, waypoints)):
        dets = detect_victims_in_frame(
            model=model,
            frame_rgb=frame,
            uav_cfg=uav_cfg,
            imaging_mode=imaging_mode,
            device=device,
        )
        for d in dets:
            d["frame_index"] = idx
            d["waypoint"] = wp
        all_detections.extend(dets)
    return all_detections


def draw_uav_annotations(
    frame_rgb: np.ndarray,
    detections: List[Dict],
    save_path: str,
    header_text: str = "",
) -> str:
    """Draw real bounding boxes & confidence overlays onto an RGB frame and save PNG."""
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    canvas = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2BGR)
    h, w = canvas.shape[:2]

    for idx, det in enumerate(detections, start=1):
        x1, y1, x2, y2 = [int(round(v)) for v in det["bbox"]]
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(w - 1, x2), min(h - 1, y2)
        conf = float(det.get("confidence", 0.0))

        # High-visibility tactical cyan-green box
        color = (130, 255, 60)
        cv2.rectangle(canvas, (x1, y1), (x2, y2), color, 2)

        label = f"PERSON #{idx} {conf:.2f}"
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
        ty = max(th + 6, y1)
        cv2.rectangle(canvas, (x1, ty - th - 6), (x1 + tw + 8, ty), (15, 25, 20), -1)
        cv2.putText(
            canvas,
            label,
            (x1 + 4, ty - 4),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            color,
            1,
            cv2.LINE_AA,
        )

    if header_text:
        cv2.rectangle(canvas, (8, 8), (min(w - 8, 680), 34), (12, 16, 22), -1)
        cv2.putText(
            canvas,
            header_text,
            (14, 26),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.52,
            (235, 245, 255),
            1,
            cv2.LINE_AA,
        )

    cv2.imwrite(save_path, canvas)
    return save_path


def apply_nms(detections: List[Dict], iou_threshold: float = 0.5) -> List[Dict]:
    """Apply Non-Maximum Suppression across detections."""
    if not detections:
        return []
    boxes = torch.tensor([d["bbox"] for d in detections], dtype=torch.float32)
    scores = torch.tensor([d["confidence"] for d in detections], dtype=torch.float32)
    x1, y1, x2, y2 = boxes[:, 0], boxes[:, 1], boxes[:, 2], boxes[:, 3]
    areas = (x2 - x1).clamp(min=0) * (y2 - y1).clamp(min=0)
    order = scores.argsort(descending=True)

    keep = []
    while order.numel() > 0:
        i = order[0].item()
        keep.append(i)
        if order.numel() == 1:
            break
        inter_x1 = x1[order[1:]].clamp(min=x1[i].item())
        inter_y1 = y1[order[1:]].clamp(min=y1[i].item())
        inter_x2 = x2[order[1:]].clamp(max=x2[i].item())
        inter_y2 = y2[order[1:]].clamp(max=y2[i].item())
        inter = (inter_x2 - inter_x1).clamp(0) * (inter_y2 - inter_y1).clamp(0)
        iou = inter / (areas[i] + areas[order[1:]] - inter + 1e-6)
        order = order[1:][iou <= iou_threshold]
    return [detections[k] for k in keep]
