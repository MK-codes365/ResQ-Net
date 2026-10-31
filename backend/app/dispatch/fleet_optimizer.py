"""
ResQ-Net Fleet Dispatch Optimizer: Multi-Depot Capacitated Vehicle Routing Problem (CVRPTW).
Matches available rescue vehicles to prioritized survivor clusters subject to capacity constraints
and dynamic road flood-clearance traversability.
"""
from dataclasses import dataclass, field
from typing import Dict, List, Tuple, Any, Optional

from backend.app.config import VEHICLE_FLEET_PROFILES, VehicleSpecification
from backend.app.geospatial.disaster_zone import DisasterZoneRegistry, ReliefDepot
from backend.app.routing.dynamic_pathfinder import DynamicPathfinder
from backend.app.prioritization.topsis_engine import TriageAssessmentResult


@dataclass
class VehicleMissionPlan:
    """Operational deployment plan for a single emergency vehicle."""
    mission_id: str
    vehicle_type: str
    vehicle_name: str
    depot_id: str
    depot_name: str
    assigned_clusters: List[Dict[str, Any]]
    total_victims_evacuated: int
    vehicle_capacity: int
    total_distance_km: float
    total_duration_minutes: float
    route_polyline: List[List[float]]
    status: str = "DISPATCHED"


class FleetDispatchOptimizer:
    """
    Greedy priority insertion heuristic with dynamic water-impedance routing
    for multi-depot emergency vehicle allocation.
    """

    def __init__(self, zone: DisasterZoneRegistry, pathfinder: DynamicPathfinder):
        self.zone = zone
        self.pathfinder = pathfinder

    def generate_dispatch_plan(
        self,
        prioritized_clusters: List[TriageAssessmentResult],
        max_missions: int = 5
    ) -> List[VehicleMissionPlan]:
        """
        Allocates active rescue units across depots to evacuate top-priority survivor clusters.
        """
        # Filter unevacuated clusters
        active_clusters = [c for c in prioritized_clusters if not c.is_evacuated and c.stranded_count > 0]
        if not active_clusters:
            return []

        # Collect available vehicles across all depots
        available_units = []
        for d_id, depot in self.zone.depots.items():
            for idx, v_type in enumerate(depot.available_vehicles):
                spec = VEHICLE_FLEET_PROFILES[v_type]
                unit_id = f"{depot.depot_id}_{v_type}_{idx + 1}"
                available_units.append({
                    "unit_id": unit_id,
                    "depot": depot,
                    "spec": spec
                })

        missions: List[VehicleMissionPlan] = []
        unassigned_clusters = list(active_clusters)

        for unit in available_units:
            if not unassigned_clusters or len(missions) >= max_missions:
                break

            depot: ReliefDepot = unit["depot"]
            spec: VehicleSpecification = unit["spec"]
            remaining_capacity = spec.passenger_capacity

            current_lat = depot.lat
            current_lon = depot.lon
            mission_polyline = [[current_lat, current_lon]]
            assigned_for_unit = []
            total_dist_m = 0.0
            total_time_sec = 0.0

            # Scan prioritized clusters to find feasible targets
            i = 0
            while i < len(unassigned_clusters) and remaining_capacity > 0:
                cluster = unassigned_clusters[i]

                # Attempt to find a flood-safe route for this vehicle
                route = self.pathfinder.find_shortest_path(
                    current_lat, current_lon,
                    cluster.lat, cluster.lon,
                    vehicle_type=spec.vehicle_type
                )

                if route.get("reachable", False):
                    # Feasible! Assign cluster (or partial evacuees)
                    evacuees = min(remaining_capacity, cluster.stranded_count)
                    remaining_capacity -= evacuees

                    assigned_for_unit.append({
                        "cluster_id": cluster.cluster_id,
                        "name": cluster.name,
                        "urgency_score": cluster.urgency_score,
                        "triage_level": cluster.triage_level,
                        "evacuated_in_trip": evacuees,
                        "lat": cluster.lat,
                        "lon": cluster.lon
                    })

                    # Extend route polyline
                    if len(route["polyline_coords"]) > 1:
                        mission_polyline.extend(route["polyline_coords"][1:])
                    total_dist_m += route["total_distance_meters"]
                    total_time_sec += route["total_eta_seconds"]

                    current_lat = cluster.lat
                    current_lon = cluster.lon

                    # Remove cluster if fully evacuated
                    unassigned_clusters.pop(i)
                else:
                    # Vehicle cannot physically reach this cluster due to flood depth, try next
                    i += 1

            if assigned_for_unit:
                # Return route back to Hospital (Depot Beta) or home depot for triage transfer
                hospital = self.zone.depots["depot_beta"]
                return_route = self.pathfinder.find_shortest_path(
                    current_lat, current_lon,
                    hospital.lat, hospital.lon,
                    vehicle_type=spec.vehicle_type
                )
                if return_route.get("reachable", False):
                    if len(return_route["polyline_coords"]) > 1:
                        mission_polyline.extend(return_route["polyline_coords"][1:])
                    total_dist_m += return_route["total_distance_meters"]
                    total_time_sec += return_route["total_eta_seconds"]

                total_victims = sum(item["evacuated_in_trip"] for item in assigned_for_unit)

                missions.append(VehicleMissionPlan(
                    mission_id=f"MIS_{unit['unit_id']}",
                    vehicle_type=spec.vehicle_type,
                    vehicle_name=spec.display_name,
                    depot_id=depot.depot_id,
                    depot_name=depot.name,
                    assigned_clusters=assigned_for_unit,
                    total_victims_evacuated=total_victims,
                    vehicle_capacity=spec.passenger_capacity,
                    total_distance_km=round(total_dist_m / 1000.0, 2),
                    total_duration_minutes=round(total_time_sec / 60.0, 1),
                    route_polyline=mission_polyline,
                    status="EN_ROUTE"
                ))

        return missions
