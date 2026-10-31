"""
ResQ-Net: Spatial Indexing & Geospatial Computation Engine
Leverages STRtree (R-Tree variant) and KD-Tree for O(log N) spatial queries.
"""
import math
from typing import List, Tuple, Dict, Any, Optional
import numpy as np
from scipy.spatial import KDTree
from shapely.geometry import Point, Polygon, LineString, box
from shapely.strtree import STRtree


def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Computes great-circle distance between two GPS coordinates on Earth using Haversine formula.
    Returns distance in meters.
    """
    earth_radius_meters = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * (math.sin(delta_lambda / 2.0) ** 2))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    return earth_radius_meters * c


class SpatialIndexManager:
    """
    High-performance Spatial Index Manager for disaster response.
    Maintains an STRtree for polygon/linestring intersection tests and a KDTree for coordinate lookups.
    """

    def __init__(self):
        self.polygon_geometries: List[Polygon] = []
        self.polygon_metadata: List[Dict[str, Any]] = []
        self.str_tree: Optional[STRtree] = None

        self.kdtree: Optional[KDTree] = None
        self.point_coords: np.ndarray = np.empty((0, 2))
        self.point_metadata: List[Dict[str, Any]] = []

    def build_polygon_index(self, polygons_with_meta: List[Tuple[Polygon, Dict[str, Any]]]) -> None:
        """
        Builds an STRtree index over spatial polygons (e.g. flood contours, building footprints).
        STRtree provides O(log N) bounding-box intersection filtering.
        """
        self.polygon_geometries = [item[0] for item in polygons_with_meta]
        self.polygon_metadata = [item[1] for item in polygons_with_meta]
        if self.polygon_geometries:
            self.str_tree = STRtree(self.polygon_geometries)
        else:
            self.str_tree = None

    def build_point_kdtree(self, points_with_meta: List[Tuple[Tuple[float, float], Dict[str, Any]]]) -> None:
        """
        Builds a KD-Tree over 2D coordinates (lat, lon) for O(log N) nearest neighbor lookups.
        """
        if not points_with_meta:
            self.kdtree = None
            self.point_coords = np.empty((0, 2))
            self.point_metadata = []
            return

        coords = [item[0] for item in points_with_meta]
        self.point_metadata = [item[1] for item in points_with_meta]
        self.point_coords = np.array(coords, dtype=np.float64)
        self.kdtree = KDTree(self.point_coords)

    def query_intersecting_polygons(self, geometry: Any) -> List[Dict[str, Any]]:
        """
        Queries all polygons that intersect with a given geometry (Point, LineString, or Polygon).
        Uses a two-phase check: STRtree bounding box query followed by exact topological intersection.
        """
        if self.str_tree is None or not self.polygon_geometries:
            return []

        # Query candidate indices via bounding box intersection
        candidate_indices = self.str_tree.query(geometry)

        matching_results = []
        for idx in candidate_indices:
            poly = self.polygon_geometries[idx]
            if poly.intersects(geometry):
                matching_results.append(self.polygon_metadata[idx])

        return matching_results

    def find_nearest_point(self, lat: float, lon: float) -> Optional[Tuple[Dict[str, Any], float]]:
        """
        Finds the nearest indexed point to a query coordinate.
        Returns metadata and great-circle distance in meters.
        """
        if self.kdtree is None or len(self.point_coords) == 0:
            return None

        # Nearest neighbor query in lat-lon space
        dist_deg, idx = self.kdtree.query([lat, lon], k=1)
        nearest_meta = self.point_metadata[idx]
        target_lat, target_lon = self.point_coords[idx]

        dist_meters = haversine_distance_meters(lat, lon, target_lat, target_lon)
        return nearest_meta, dist_meters

    def find_points_in_radius(self, lat: float, lon: float, radius_meters: float) -> List[Dict[str, Any]]:
        """
        Retrieves all points located within a specific radial distance from target.
        """
        if self.kdtree is None or len(self.point_coords) == 0:
            return []

        # Approximate 1 degree latitude ~= 111,000 meters
        approx_deg_radius = radius_meters / 111000.0
        candidate_indices = self.kdtree.query_ball_point([lat, lon], r=approx_deg_radius)

        results = []
        for idx in candidate_indices:
            pt_lat, pt_lon = self.point_coords[idx]
            exact_dist = haversine_distance_meters(lat, lon, pt_lat, pt_lon)
            if exact_dist <= radius_meters:
                results.append(self.point_metadata[idx])

        return results
