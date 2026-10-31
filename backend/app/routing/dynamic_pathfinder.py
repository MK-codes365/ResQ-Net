"""
ResQ-Net Dynamic A* & Dijkstra Pathfinding Engine.
Calculates optimal, flood-safe evacuation routes adhering to vehicle clearance limits.
"""
from typing import Dict, List, Tuple, Any, Optional
import math
import heapq
import networkx as nx

from backend.app.config import VEHICLE_FLEET_PROFILES, VehicleSpecification
from backend.app.routing.road_network import DynamicRoadNetworkEngine


class DynamicPathfinder:
    """
    Executes constrained shortest-path search over dynamically inundated road topologies.
    """

    def __init__(self, road_engine: DynamicRoadNetworkEngine):
        self.road_engine = road_engine
        self.graph = road_engine.graph

    def _find_nearest_node(self, lat: float, lon: float) -> str:
        """Finds the topologically closest road graph node to arbitrary GPS coordinates."""
        best_node = None
        min_dist = float("inf")

        for n, data in self.graph.nodes(data=True):
            d = self.road_engine.zone._haversine(lat, lon, data["lat"], data["lon"])
            if d < min_dist:
                min_dist = d
                best_node = n

        return best_node

    def find_shortest_path(
        self,
        start_lat: float,
        start_lon: float,
        end_lat: float,
        end_lon: float,
        vehicle_type: str = "high_clearance_4x4"
    ) -> Dict[str, Any]:
        """
        Executes Dynamic A* pathfinding between two GPS coordinates for a specified vehicle.
        Returns complete route trajectory, total distance, ETA, and segment water conditions.
        """
        spec = VEHICLE_FLEET_PROFILES.get(vehicle_type, VEHICLE_FLEET_PROFILES["high_clearance_4x4"])
        start_node = self._find_nearest_node(start_lat, start_lon)
        end_node = self._find_nearest_node(end_lat, end_lon)

        if not start_node or not end_node:
            return {"success": False, "error": "Road network node lookup failed."}

        if start_node == end_node:
            start_data = self.graph.nodes[start_node]
            return {
                "success": True,
                "reachable": True,
                "total_distance_meters": 0.0,
                "total_eta_seconds": 0.0,
                "total_eta_minutes": 0.0,
                "traversed_nodes": [start_node],
                "polyline_coords": [[start_data["lat"], start_data["lon"]]],
                "turn_by_turn": []
            }

        # Dynamic A* Priority Queue: entries are (f_score, g_score, current_node, path)
        open_set = []
        max_speed_ms = (spec.water_speed_kmh if spec.vehicle_type == "amphibious_boat" else spec.base_speed_kmh) * (1000.0 / 3600.0)

        end_node_data = self.graph.nodes[end_node]
        initial_h = self.road_engine.zone._haversine(
            self.graph.nodes[start_node]["lat"], self.graph.nodes[start_node]["lon"],
            end_node_data["lat"], end_node_data["lon"]
        ) / max_speed_ms

        heapq.heappush(open_set, (initial_h, 0.0, start_node, [start_node]))
        g_scores = {start_node: 0.0}
        visited = set()

        while open_set:
            f_score, current_g, current_node, path = heapq.heappop(open_set)

            if current_node in visited:
                continue
            visited.add(current_node)

            if current_node == end_node:
                # Target reached! Reconstruct detailed route
                return self._build_route_result(path, current_g, spec, start_lat, start_lon, end_lat, end_lon)

            # Expand neighbors
            for neighbor in self.graph.neighbors(current_node):
                if neighbor in visited:
                    continue

                edge_cost = self.road_engine.get_edge_traversal_cost(current_node, neighbor, spec)
                if edge_cost is None:
                    # Impassable for this vehicle clearance limit
                    continue

                tentative_g = current_g + edge_cost

                if neighbor not in g_scores or tentative_g < g_scores[neighbor]:
                    g_scores[neighbor] = tentative_g
                    # Haversine heuristic
                    neighbor_data = self.graph.nodes[neighbor]
                    h_score = self.road_engine.zone._haversine(
                        neighbor_data["lat"], neighbor_data["lon"],
                        end_node_data["lat"], end_node_data["lon"]
                    ) / max_speed_ms

                    heapq.heappush(open_set, (tentative_g + h_score, tentative_g, neighbor, path + [neighbor]))

        # Path not found — vehicle cannot reach destination due to flood blockage
        return {
            "success": True,
            "reachable": False,
            "error": f"Destination inaccessible for {spec.display_name}. Road segments submerged beyond clearance threshold ({spec.max_water_clearance_meters}m).",
            "start_node": start_node,
            "end_node": end_node,
            "vehicle_type": vehicle_type,
            "polyline_coords": []
        }

    def _build_route_result(
        self,
        node_path: List[str],
        total_time_sec: float,
        spec: VehicleSpecification,
        start_lat: float,
        start_lon: float,
        end_lat: float,
        end_lon: float
    ) -> Dict[str, Any]:
        """Assembles rich turn-by-turn route telemetry and GPS polyline."""
        polyline = [[start_lat, start_lon]]
        total_distance_m = 0.0
        segments = []

        for i in range(len(node_path) - 1):
            u = node_path[i]
            v = node_path[i + 1]
            u_data = self.graph.nodes[u]
            v_data = self.graph.nodes[v]
            edge_data = self.graph[u][v]

            polyline.append([v_data["lat"], v_data["lon"]])
            dist = edge_data["distance_meters"]
            total_distance_m += dist
            depth = edge_data["water_depth_meters"]

            step_desc = f"Proceed from {u_data['name']} to {v_data['name']} along {edge_data['road_type'].replace('_', ' ').title()}"
            if depth > 0.0:
                step_desc += f" [CAUTION: Fording water depth {depth}m]"

            segments.append({
                "from_node": u,
                "to_node": v,
                "instruction": step_desc,
                "distance_meters": round(dist, 1),
                "water_depth_meters": depth,
                "road_type": edge_data["road_type"],
                "is_flooded": depth > 0.0
            })

        # Append final destination point
        polyline.append([end_lat, end_lon])

        return {
            "success": True,
            "reachable": True,
            "vehicle_type": spec.vehicle_type,
            "vehicle_name": spec.display_name,
            "total_distance_meters": round(total_distance_m, 1),
            "total_eta_seconds": round(total_time_sec, 1),
            "total_eta_minutes": round(total_time_sec / 60.0, 1),
            "traversed_nodes": node_path,
            "polyline_coords": polyline,
            "turn_by_turn": segments
        }
