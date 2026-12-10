"""
ResQ-Net Dynamic Road Network & Hydrodynamic Impedance Engine.
Computes real-time road traversability, water depth on segments, and edge impedances
parameterized by multi-class vehicle clearance limits.
"""
from typing import Dict, List, Tuple, Any, Optional
import math
import networkx as nx
from shapely.geometry import Point, LineString

from backend.app.config import VEHICLE_FLEET_PROFILES, VehicleSpecification
from backend.app.geospatial.disaster_zone import DisasterZoneRegistry


class DynamicRoadNetworkEngine:
    """
    Maintains the disaster theater's road network topology.
    Dynamically recalculates edge impedances as water levels rise or recede.
    """

    def __init__(self, zone: DisasterZoneRegistry):
        self.zone = zone
        # Make a deep copy of base road graph
        self.graph: nx.DiGraph = self.zone.road_graph.copy()
        self.current_water_rise_m: float = 0.0

    def recalculate_flood_state(self, water_rise_meters: float) -> Dict[str, Any]:
        """
        Updates the water depth on all road segments based on current water rise above normal baseline.
        Returns aggregate road network health telemetry.
        """
        self.current_water_rise_m = water_rise_meters
        base_river_level = getattr(self.zone, "base_river_level_m", 25.0)
        current_flood_crest = base_river_level + water_rise_meters

        total_edges = 0
        submerged_edges = 0
        fording_edges = 0
        dry_edges = 0
        max_depth = 0.0

        for u, v, data in self.graph.edges(data=True):
            total_edges += 1
            avg_elev = data["avg_elevation_m"]

            # Edge water depth: how far flood crest exceeds road elevation
            if current_flood_crest > avg_elev:
                # Water depth in meters
                depth = round(current_flood_crest - avg_elev, 2)
            else:
                depth = 0.0

            data["water_depth_meters"] = depth
            data["is_submerged"] = depth > 0.0
            max_depth = max(max_depth, depth)

            if depth == 0.0:
                dry_edges += 1
            elif depth <= 0.5:
                fording_edges += 1
            else:
                submerged_edges += 1

        return {
            "water_rise_meters": water_rise_meters,
            "flood_crest_elevation_m": current_flood_crest,
            "total_road_segments": total_edges,
            "dry_segments": dry_edges,
            "fording_segments": fording_edges,
            "submerged_segments": submerged_edges,
            "max_water_depth_on_roads_m": max_depth,
            "network_connectivity_ratio": round((dry_edges + fording_edges) / max(1, total_edges), 3)
        }

    def get_edge_traversal_cost(
        self,
        u: str,
        v: str,
        vehicle_spec: VehicleSpecification
    ) -> Optional[float]:
        """
        Calculates the traversal travel time in seconds for a specific vehicle.
        Returns None if edge is physically impassable for this vehicle class.
        """
        if not self.graph.has_edge(u, v):
            return None

        edge_data = self.graph[u][v]
        depth = edge_data["water_depth_meters"]
        dist_m = edge_data["distance_meters"]
        base_speed_kmh = edge_data["base_speed_kmh"]

        # 1. Boat special handling:
        if vehicle_spec.vehicle_type == "amphibious_boat":
            if depth < vehicle_spec.min_water_depth_meters:
                # On dry pavement or shallow mud, boat slows down significantly (skids / portage)
                speed_kmh = vehicle_spec.base_speed_kmh
            else:
                # In water, boat moves at full water speed
                speed_kmh = vehicle_spec.water_speed_kmh
            travel_time_sec = dist_m / (speed_kmh * (1000.0 / 3600.0))
            return travel_time_sec

        # 2. Wheeled vehicles (Ambulance, 4x4 Truck, NDRF Heavy Transporter):
        if depth > vehicle_spec.max_water_clearance_meters:
            # Water exceeds vehicle clearance — edge is completely BLOCKED / IMPASSABLE
            return None

        if depth <= 0.0:
            # Completely dry asphalt
            speed_kmh = min(base_speed_kmh, vehicle_spec.base_speed_kmh)
        else:
            # Fording water: drag penalty proportional to water depth relative to vehicle clearance
            drag_ratio = min(0.85, depth / vehicle_spec.max_water_clearance_meters)
            effective_speed = base_speed_kmh * (1.0 - (0.65 * drag_ratio))
            speed_kmh = max(6.0, min(effective_speed, vehicle_spec.base_speed_kmh))

        travel_time_sec = dist_m / (speed_kmh * (1000.0 / 3600.0))
        return travel_time_sec

    def export_geojson(self, vehicle_type: str = "high_clearance_4x4") -> Dict[str, Any]:
        """
        Exports the entire road network as a GeoJSON FeatureCollection with dynamic status attributes.
        Used by the frontend Leaflet tactical map.
        """
        spec = VEHICLE_FLEET_PROFILES.get(vehicle_type, VEHICLE_FLEET_PROFILES["high_clearance_4x4"])
        features = []

        seen_edges = set()
        for u, v, data in self.graph.edges(data=True):
            edge_key = tuple(sorted([u, v]))
            if edge_key in seen_edges:
                continue
            seen_edges.add(edge_key)

            u_node = self.graph.nodes[u]
            v_node = self.graph.nodes[v]
            depth = data["water_depth_meters"]
            cost = self.get_edge_traversal_cost(u, v, spec)

            if cost is None:
                status = "IMPASSABLE"
                status_color = "#ef4444"  # Red
            elif depth > 0.0:
                status = "FORDING"
                status_color = "#f59e0b"  # Amber
            else:
                status = "CLEAR"
                status_color = "#10b981"  # Emerald Green

            coords = [
                [u_node["lon"], u_node["lat"]],
                [v_node["lon"], v_node["lat"]]
            ]

            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": coords
                },
                "properties": {
                    "from_node": u,
                    "to_node": v,
                    "road_type": data["road_type"],
                    "distance_meters": round(data["distance_meters"], 1),
                    "water_depth_meters": depth,
                    "avg_elevation_m": round(data["avg_elevation_m"], 1),
                    "traversable": cost is not None,
                    "status": status,
                    "color": status_color,
                    "estimated_travel_sec": round(cost, 1) if cost else None
                }
            })

        return {
            "type": "FeatureCollection",
            "features": features
        }
