"""Satellite module: tessellation, real SegFormer-B3 segmentation, flood detection and SigLIP validation."""
from satellite.tessellation import build_valid_tileset
from satellite.segformer import (
    INFRA_CLASS_IDS,
    SEGFORMER_MODEL_ID,
    WATER_CLASS_IDS,
    load_segformer,
)
from satellite.flood_detection import batch_detect_floods, select_high_risk_regions
from satellite.flood_validation import (
    FLOOD_CLS_MODEL_ID,
    load_xception_validator,
    validate_flood_candidates,
)
from satellite.pipeline import run_satellite_pipeline
