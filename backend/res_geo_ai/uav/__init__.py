"""UAV module: real YOLO11s detection, flight planning, and pipeline."""
from uav.night_vision import transform_to_night_vision, preprocess_for_detection
from uav.victim_detector import (
    detect_victims_in_frame,
    detect_victims_batch,
    draw_uav_annotations,
    load_uav_detector,
)
from uav.flight_planner import plan_uav_mission, generate_spiral_path
from uav.pipeline import run_uav_pipeline
