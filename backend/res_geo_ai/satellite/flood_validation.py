"""Real pretrained SigLIP Flood vs. Non-Flood classification validator."""

import threading
from typing import Dict, List, Tuple
import numpy as np
from PIL import Image
import torch
from transformers import AutoImageProcessor, AutoModelForImageClassification

FLOOD_CLS_MODEL_ID = "prithivMLmods/Flood-Image-Detection"

_CLS_LOCK = threading.Lock()
_CACHED_VALIDATOR = None


def load_xception_validator(
    weights_path: str = FLOOD_CLS_MODEL_ID,
    device: str = "cpu"
) -> Tuple[AutoImageProcessor, AutoModelForImageClassification]:
    """
    Loads and caches the real pretrained Flood-Image-Detection model from HuggingFace Hub
    (replacing untrained placeholder weights).
    """
    global _CACHED_VALIDATOR
    target_device = "cuda" if (device == "cuda" and torch.cuda.is_available()) else "cpu"
    model_id = FLOOD_CLS_MODEL_ID if (not weights_path or weights_path.endswith((".pth", ".h5"))) else weights_path

    with _CLS_LOCK:
        if _CACHED_VALIDATOR is None or _CACHED_VALIDATOR[2] != target_device:
            processor = AutoImageProcessor.from_pretrained(model_id)
            model = AutoModelForImageClassification.from_pretrained(model_id).to(target_device).eval()
            _CACHED_VALIDATOR = (processor, model, target_device)

    return _CACHED_VALIDATOR[0], _CACHED_VALIDATOR[1]


def validate_flood_candidates(
    model_bundle: Tuple,
    candidates: List[Dict],
    candidate_images: List[np.ndarray],
    conf_threshold: float = 0.65,
    device: str = "cpu"
) -> List[Dict]:
    """
    Scores each candidate flood sector's reconnaissance image using the pretrained
    SigLIP Flood-Image-Detection classifier and retains confirmed flooded sectors.
    """
    processor, model = model_bundle
    model_device = next(model.parameters()).device
    validated = []

    for cand, img in zip(candidates, candidate_images):
        pil_img = Image.fromarray(img).convert("RGB")
        inputs = processor(images=pil_img, return_tensors="pt")
        inputs = {k: v.to(model_device) for k, v in inputs.items()}
        with torch.no_grad():
            probs = torch.softmax(model(**inputs).logits, dim=1)[0]
            # Label 0 = 'Flooded Scene', Label 1 = 'Non Flooded'
            flood_score = float(probs[0].item())

        cand["validation_score"] = round(flood_score, 4)
        cand["validated"] = flood_score >= conf_threshold
        if cand["validated"]:
            validated.append(cand)

    return validated
