"""
ResQ-Net Geospatial Engine: Disaster Zone Geometry, Elevation, and Infrastructure Topology.
Models the Mahanadi Delta Flood Basin with real topological road graphs, building footprints, and relief depots.
"""
from dataclasses import dataclass, field
from typing import Dict, List, Tuple, Any, Optional
import math
import numpy as np
import networkx as nx
from shapely.geometry import Point, Polygon, LineString, MultiPolygon
from shapely.strtree import STRtree


@dataclass
class ReliefDepot:
    """Designated emergency response staging base or hospital hub."""
    depot_id: str
    name: str
    lat: float
    lon: float
    elevation_meters: float
    depot_type: str  # "maritime_dock", "hospital_hub", "ndrf_staging"
    available_vehicles: List[str] = field(default_factory=list)


@dataclass
class BuildingZone:
    """Residential / commercial structural footprint with census population baseline."""
    building_id: str
    name: str
    polygon: Polygon
    centroid_lat: float
    centroid_lon: float
    base_population: int
    elevation_meters: float
    floors: int
    vulnerability_ratio: float  # Fraction of elderly, infants, or mobility-impaired residents


class DisasterZoneRegistry:
    """
    Central registry for disaster theater geography.
    Manages vector boundaries, digital elevation model (DEM), road graph, and relief depots.
    """

    def __init__(self):
        # Bounding Box: Mahanadi Delta Urban Flood Basin
        self.min_lat = 20.4450
        self.max_lat = 20.4920
        self.min_lon = 85.8450
        self.max_lon = 85.9150
        self.center_lat = (self.min_lat + self.max_lat) / 2.0
        self.center_lon = (self.min_lon + self.max_lon) / 2.0

        self.depots: Dict[str, ReliefDepot] = {}
        self.buildings: List[BuildingZone] = []
        self.river_channel: Polygon = None
        self.road_graph: nx.DiGraph = nx.DiGraph()
        self.road_strtree: Optional[STRtree] = None
        self.road_segments_meta: List[Dict[str, Any]] = []

        self._initialize_depots()
        self._initialize_river_channel()
        self._initialize_buildings()
        self._initialize_road_network()

    def _initialize_depots(self):
        """Initializes emergency relief depots and staging points."""
        self.depots = {
            "depot_alpha": ReliefDepot(
                depot_id="depot_alpha",
                name="NDRF Maritime Rescue Dock (Riverbank)",
                lat=20.4780,
                lon=85.8620,
                elevation_meters=24.5,
                depot_type="maritime_dock",
                available_vehicles=["amphibious_boat", "amphibious_boat", "high_clearance_4x4"]
            ),
            "depot_beta": ReliefDepot(
                depot_id="depot_beta",
                name="Central General Hospital & Trauma Center",
                lat=20.4850,
                lon=85.8980,
                elevation_meters=34.0,
                depot_type="hospital_hub",
                available_vehicles=["standard_ambulance", "standard_ambulance", "high_clearance_4x4"]
            ),
            "depot_gamma": ReliefDepot(
                depot_id="depot_gamma",
                name="Barabati High-Ground Staging Area",
                lat=20.4520,
                lon=85.8750,
                elevation_meters=31.2,
                depot_type="ndrf_staging",
                available_vehicles=["heavy_rescue_transporter", "high_clearance_4x4", "amphibious_boat"]
            ),
        }

    def _initialize_river_channel(self):
        """Constructs the meandering river boundary polygon cutting through the city."""
        # Meandering river corridor polygon
        river_coords = [
            (85.8450, 20.4720), (85.8600, 20.4735), (85.8750, 20.4710),
            (85.8900, 20.4680), (85.9050, 20.4640), (85.9150, 20.4610),
            (85.9150, 20.4570), (85.9020, 20.4600), (85.8850, 20.4640),
            (85.8700, 20.4665), (85.8550, 20.4680), (85.8450, 20.4670),
            (85.8450, 20.4720)
        ]
        self.river_channel = Polygon(river_coords)

    def _initialize_buildings(self):
        """Defines residential, institutional, and commercial building clusters."""
        clusters_def = [
            ("bldg_riverview_colony", "Riverview Lowland Colony", 20.4695, 85.8580, 16.5, 45, 1, 0.42),
            ("bldg_gandhi_nagar", "Gandhi Nagar Urban Ward", 20.4740, 85.8710, 19.8, 120, 2, 0.35),
            ("bldg_delta_slum_cluster", "Delta Bundh Settlement", 20.4660, 85.8640, 14.2, 85, 1, 0.58),
            ("bldg_buxi_bazaar", "Buxi Commercial District", 20.4810, 85.8850, 26.0, 160, 3, 0.22),
            ("bldg_chandi_temple_ridge", "Chandi Temple Ridge", 20.4880, 85.8720, 32.5, 90, 2, 0.28),
            ("bldg_railway_colony", "Railway Low-Lying Quarters", 20.4560, 85.8920, 15.8, 70, 1, 0.50),
            ("bldg_madhupatna_ward", "Madhupatna Industrial Hub", 20.4530, 85.9050, 22.0, 110, 2, 0.30),
            ("bldg_scb_medical_enclave", "SCB Medical Campus Colony", 20.4835, 85.8940, 30.5, 140, 4, 0.18),
            ("bldg_tulsipur_riverside", "Tulsipur Riverside Apartments", 20.4765, 85.8510, 17.2, 65, 3, 0.38),
            ("bldg_jobra_barrage_camp", "Jobra Barrage Fisherfolk Village", 20.4630, 85.8990, 13.8, 95, 1, 0.62)
        ]

        for b_id, name, lat, lon, elev, pop, fl, vuln in clusters_def:
            # Construct a small footprint polygon (approx 120m x 120m footprint)
            dlat = 0.0006
            dlon = 0.0006
            poly = Polygon([
                (lon - dlon, lat - dlat),
                (lon + dlon, lat - dlat),
                (lon + dlon, lat + dlat),
                (lon - dlon, lat + dlat),
                (lon - dlon, lat - dlat)
            ])
            self.buildings.append(BuildingZone(
                building_id=b_id,
                name=name,
                polygon=poly,
                centroid_lat=lat,
                centroid_lon=lon,
                base_population=pop,
                elevation_meters=elev,
                floors=fl,
                vulnerability_ratio=vuln
            ))

    def _initialize_road_network(self):
        """
        Builds the topological road network graph G = (V, E).
        Includes arterial highways, river bridges, bypass routes, and local feeder roads.
        """
        # Define intersection nodes: (node_id, lat, lon, elevation_m, name)
        nodes_def = [
            ("N01", 20.4850, 85.8500, 28.0, "West Highway Junction"),
            ("N02", 20.4870, 85.8720, 32.0, "Chandi Square"),
            ("N03", 20.4840, 85.8950, 31.0, "Hospital Ridge Junction"),
            ("N04", 20.4820, 85.9120, 25.0, "East Bypass Roundabout"),
            ("N05", 20.4780, 85.8620, 24.5, "Riverbank Dock Access"),
            ("N06", 20.4750, 85.8730, 21.0, "Central Market Square"),
            ("N07", 20.4720, 85.8880, 22.0, "Buxi South Crossing"),
            ("N08", 20.4700, 85.9050, 18.0, "East Canal Crossroad"),
            ("N09", 20.4680, 85.8560, 16.0, "Lowland Colony Entrance"),
            ("N10", 20.4670, 85.8720, 17.5, "North Bridge Ramp (Bridge Alpha)"),
            ("N11", 20.4610, 85.8720, 18.0, "South Bridge Ramp (Bridge Alpha)"),
            ("N12", 20.4640, 85.8960, 15.0, "Jobra North Approach (Bridge Beta)"),
            ("N13", 20.4580, 85.8960, 16.0, "Jobra South Approach (Bridge Beta)"),
            ("N14", 20.4550, 85.8650, 22.0, "Southwest Ring Road"),
            ("N15", 20.4540, 85.8760, 26.0, "Barabati Staging Junction"),
            ("N16", 20.4560, 85.8930, 17.0, "Railway Station Road"),
            ("N17", 20.4520, 85.9080, 21.5, "South Industrial Terminal"),
        ]

        for n_id, lat, lon, elev, name in nodes_def:
            self.road_graph.add_node(
                n_id,
                lat=lat,
                lon=lon,
                elevation=elev,
                name=name
            )

        # Define road segments (edges): (from_node, to_node, road_type, speed_kmh, bidirectional)
        edges_def = [
            ("N01", "N02", "arterial_highway", 60.0, True),
            ("N02", "N03", "arterial_highway", 60.0, True),
            ("N03", "N04", "arterial_highway", 60.0, True),
            ("N01", "N05", "feeder_road", 40.0, True),
            ("N05", "N06", "feeder_road", 40.0, True),
            ("N06", "N07", "secondary_street", 35.0, True),
            ("N07", "N08", "secondary_street", 35.0, True),
            ("N03", "N07", "feeder_road", 45.0, True),
            ("N04", "N08", "secondary_street", 40.0, True),
            ("N05", "N09", "lowland_access", 30.0, True),
            ("N06", "N10", "bridge_feeder", 40.0, True),
            ("N10", "N11", "river_bridge", 50.0, True),  # Main North-South River Bridge Alpha
            ("N07", "N12", "bridge_feeder", 40.0, True),
            ("N12", "N13", "river_bridge", 45.0, True),  # East River Bridge Beta (Jobra)
            ("N09", "N14", "lowland_link", 25.0, True),
            ("N11", "N15", "feeder_road", 40.0, True),
            ("N14", "N15", "feeder_road", 45.0, True),
            ("N15", "N16", "secondary_street", 40.0, True),
            ("N13", "N16", "feeder_road", 40.0, True),
            ("N16", "N17", "feeder_road", 45.0, True),
            ("N08", "N13", "cross_link", 30.0, True),
        ]

        segment_lines = []
        self.road_segments_meta = []

        for u, v, r_type, speed, bidir in edges_def:
            u_data = self.road_graph.nodes[u]
            v_data = self.road_graph.nodes[v]
            # Calculate distance in meters
            dist_m = self._haversine(u_data["lat"], u_data["lon"], v_data["lat"], v_data["lon"])
            base_travel_time_sec = (dist_m / (speed * (1000.0 / 3600.0)))
            avg_elevation = (u_data["elevation"] + v_data["elevation"]) / 2.0

            line_geom = LineString([(u_data["lon"], u_data["lat"]), (v_data["lon"], v_data["lat"])])

            edge_attr = {
                "distance_meters": dist_m,
                "base_speed_kmh": speed,
                "base_time_sec": base_travel_time_sec,
                "road_type": r_type,
                "avg_elevation_m": avg_elevation,
                "line_geometry": line_geom,
                # Dynamic flood state
                "water_depth_meters": 0.0,
                "is_submerged": False,
                "current_impedance_sec": base_travel_time_sec
            }

            self.road_graph.add_edge(u, v, **edge_attr)
            segment_lines.append(line_geom)
            self.road_segments_meta.append({"u": u, "v": v, "edge_attr": edge_attr})

            if bidir:
                self.road_graph.add_edge(v, u, **edge_attr)
                segment_lines.append(line_geom)
                self.road_segments_meta.append({"u": v, "v": u, "edge_attr": edge_attr})

        self.road_strtree = STRtree(segment_lines)

    @staticmethod
    def _haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Great-circle distance in meters."""
        R = 6371000.0
        p1, p2 = math.radians(lat1), math.radians(lat2)
        dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
        a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
        return 2.0 * R * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    def get_elevation_at_coords(self, lat: float, lon: float) -> float:
        """
        Interpolates Digital Elevation Model (DEM) at any arbitrary coordinate.
        Models natural slope draining toward the riverbed.
        """
        # Distance to river centerline
        point = Point(lon, lat)
        dist_to_river_deg = point.distance(self.river_channel)
        # Closer to river = lower elevation (down to 12m)
        # Farther north or south onto ridge = up to 35m
        elev = 12.0 + (dist_to_river_deg * 2200.0)
        # Add micro-topography variance
        elev += 1.5 * math.sin(lat * 500.0) + 1.2 * math.cos(lon * 500.0)
        return float(np.clip(elev, 12.0, 38.0))

    def export_flood_and_water_geojson(self, water_rise_m: float = 1.8) -> Dict[str, Any]:
        """
        Exports GeoJSON FeatureCollection of the river channel, flood inundation extent,
        and building footprints.
        """
        features = []

        # 1. Permanent River Channel
        river_coords = [[float(c[0]), float(c[1])] for c in self.river_channel.exterior.coords]
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Polygon",
                "coordinates": [river_coords]
            },
            "properties": {
                "name": "Mahanadi River Basin Channel",
                "type": "permanent_river",
                "depth_meters": round(5.0 + water_rise_m, 2),
                "fill_color": "#0284c7",
                "fill_opacity": 0.75,
                "stroke_color": "#38bdf8",
                "stroke_weight": 2
            }
        })

        # 2. Expanded Inundation Hazard Polygon
        if water_rise_m > 0:
            # Buffer river outward based on water crest height
            buffer_deg = 0.0012 + (water_rise_m * 0.0028)
            flood_poly = self.river_channel.buffer(buffer_deg)
            
            # Extract polygon coordinates
            if flood_poly.geom_type == "Polygon":
                coords = [[[float(c[0]), float(c[1])] for c in flood_poly.exterior.coords]]
            else:
                coords = [[[float(c[0]), float(c[1])] for c in p.exterior.coords] for p in flood_poly.geoms]

            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "MultiPolygon" if flood_poly.geom_type == "MultiPolygon" else "Polygon",
                    "coordinates": coords
                },
                "properties": {
                    "name": f"Flood Inundation Extent (+{water_rise_m}m Crest)",
                    "type": "flood_hazard_zone",
                    "water_rise_meters": water_rise_m,
                    "fill_color": "#0ea5e9",
                    "fill_opacity": 0.42,
                    "stroke_color": "#06b6d4",
                    "stroke_weight": 1.5
                }
            })

        # 3. Building Footprint Polygons
        flood_crest = 16.0 + water_rise_m
        for b in self.buildings:
            b_coords = [[float(c[0]), float(c[1])] for c in b.polygon.exterior.coords]
            is_flooded = flood_crest > b.elevation_meters
            depth = max(0.0, round(flood_crest - b.elevation_meters, 2))

            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [b_coords]
                },
                "properties": {
                    "building_id": b.building_id,
                    "name": b.name,
                    "type": "building_footprint",
                    "elevation_meters": b.elevation_meters,
                    "is_flooded": is_flooded,
                    "water_depth_meters": depth,
                    "population": b.base_population,
                    "fill_color": "#ef4444" if depth > 1.0 else "#f59e0b" if is_flooded else "#64748b",
                    "fill_opacity": 0.55 if is_flooded else 0.25,
                    "stroke_color": "#f87171" if is_flooded else "#94a3b8",
                    "stroke_weight": 1
                }
            })

        return {
            "type": "FeatureCollection",
            "features": features
        }

