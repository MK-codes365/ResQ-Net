"""Real pretrained SegFormer-B3 semantic segmentation loader (ADE20K water & infrastructure)."""

import threading
from typing import Tuple
import torch
from transformers import AutoImageProcessor, SegformerForSemanticSegmentation

SEGFORMER_MODEL_ID = "nvidia/segformer-b3-finetuned-ade-512-512"

# ADE20K class indices relevant to flood inundation and urban infrastructure
WATER_CLASS_IDS = (21, 26, 60, 128)         # water, sea, river, lake
INFRA_CLASS_IDS = (1, 6, 11, 25, 48, 52, 61)  # building, road, sidewalk, house, skyscraper, path, bridge

_MODEL_LOCK = threading.Lock()
_CACHED_SEGFORMER = None


def load_segformer(
    weights_path: str = SEGFORMER_MODEL_ID,
    num_classes: int = 150,
    device: str = "cpu"
) -> Tuple[AutoImageProcessor, SegformerForSemanticSegmentation]:
    """
    Loads and caches the pretrained SegFormer-B3 model from HuggingFace Hub.
    Returns (image_processor, model) ready for eval inference.
    """
    global _CACHED_SEGFORMER
    target_device = "cuda" if (device == "cuda" and torch.cuda.is_available()) else "cpu"
    model_id = SEGFORMER_MODEL_ID if (not weights_path or weights_path.endswith(".pth")) else weights_path

    with _MODEL_LOCK:
        if _CACHED_SEGFORMER is None or _CACHED_SEGFORMER[2] != target_device:
            processor = AutoImageProcessor.from_pretrained(model_id)
            model = SegformerForSemanticSegmentation.from_pretrained(model_id).to(target_device).eval()
            _CACHED_SEGFORMER = (processor, model, target_device)

    return _CACHED_SEGFORMER[0], _CACHED_SEGFORMER[1]
