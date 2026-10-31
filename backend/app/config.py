"""
ResQ-Net: AI-Powered Disaster Survivor Localization & Rescue Prioritization
System Configuration & Hyperparameters
"""
from dataclasses import dataclass
from typing import Dict, List, Tuple


@dataclass(frozen=True)
class VehicleSpecification:
    """Operational profile and water clearance constraints for rescue vehicles."""
    vehicle_type: str
    display_name: str
    max_water_clearance_meters: float  # Maximum water depth the vehicle can safely traverse
    min_water_depth_meters: float      # Minimum water depth (e.g., boats cannot run on dry land)
    base_speed_kmh: float              # Speed on dry pavement
    water_speed_kmh: float             # Speed in navigable water
    passenger_capacity: int            # Evacuation capacity per trip
    icon: str


VEHICLE_FLEET_PROFILES: Dict[str, VehicleSpecification] = {
    "amphibious_boat": VehicleSpecification(
        vehicle_type="amphibious_boat",
        display_name="Amphibious Rescue Boat",
        max_water_clearance_meters=5.0,
        min_water_depth_meters=0.15,
        base_speed_kmh=18.0,
        water_speed_kmh=35.0,
        passenger_capacity=8,
        icon="boat"
    ),
    "high_clearance_4x4": VehicleSpecification(
        vehicle_type="high_clearance_4x4",
        display_name="High-Clearance 4x4 Truck",
        max_water_clearance_meters=0.85,
        min_water_depth_meters=0.0,
        base_speed_kmh=55.0,
        water_speed_kmh=12.0,
        passenger_capacity=6,
        icon="truck"
    ),
    "heavy_rescue_transporter": VehicleSpecification(
        vehicle_type="heavy_rescue_transporter",
        display_name="Heavy Rescue Transporter (NDRF)",
        max_water_clearance_meters=1.20,
        min_water_depth_meters=0.0,
        base_speed_kmh=45.0,
        water_speed_kmh=8.0,
        passenger_capacity=18,
        icon="shield"
    ),
    "standard_ambulance": VehicleSpecification(
        vehicle_type="standard_ambulance",
        display_name="Standard Emergency Ambulance",
        max_water_clearance_meters=0.25,
        min_water_depth_meters=0.0,
        base_speed_kmh=75.0,
        water_speed_kmh=0.0,
        passenger_capacity=3,
        icon="cross"
    ),
}

# TOPSIS Multi-Criteria Decision Weights for Humanitarian Triage
# Criteria: [Stranded Population, Submersion Risk, Vulnerability Index, Isolation Time, Access Impedance]
TOPSIS_CRITERIA_WEIGHTS: Dict[str, float] = {
    "stranded_count": 0.32,
    "submersion_risk": 0.26,
    "vulnerability_index": 0.20,
    "isolation_hours": 0.14,
    "access_distance_penalty": 0.08
}

# Triage Urgency Thresholds (0 - 100 Scale)
TRIAGE_P1_CRITICAL_THRESHOLD = 70.0  # Immediate rescue (Red)
TRIAGE_P2_URGENT_THRESHOLD = 45.0    # Urgent rescue (Amber)
# Below 45.0 = Delayed rescue (Green / P3)

# Simulation Bounding Box: Delta River City (Center: 20.4625° N, 85.8828° E)
MAP_BOUNDS = {
    "min_lat": 20.4300,
    "max_lat": 20.4950,
    "min_lon": 85.8350,
    "max_lon": 85.9250,
    "center_lat": 20.4625,
    "center_lon": 85.8800
}
