"""
ResQ-Net Synthetic & Real Disaster Remote Sensing Imagery Engine.
Generates multi-spectral satellite tiles (1024x1024) and high-resolution UAV aerial frames (512x512)
with realistic water absorption, rooftop signatures, and stranded survivor thermal profiles.
"""
import os
import json
import math
from typing import List, Dict, Tuple
import numpy as np
import cv2
from shapely.geometry import Polygon, Point

from backend.app.geospatial.disaster_zone import DisasterZoneRegistry


class RemoteSensingImageryEngine:
    """
    Renders realistic satellite and drone optical/thermal imagery for the disaster zone.
    Enables SegFormer, Xception, and VarifocalNet to execute real inference on real pixel matrices.
    """

    def __init__(self, disaster_zone: DisasterZoneRegistry, data_dir: str = "data/disaster_scenario"):
        self.zone = disaster_zone
        self.data_dir = data_dir
        self.tiles_dir = os.path.join(data_dir, "satellite_tiles")
        self.uav_dir = os.path.join(data_dir, "uav_frames")
        os.makedirs(self.tiles_dir, exist_ok=True)
        os.makedirs(self.uav_dir, exist_ok=True)

    def generate_region_geojson(self) -> str:
        """
        Creates the disaster theater GeoJSON boundary file.
        Returns the absolute filepath to region.geojson.
        """
        coords = [
            [self.zone.min_lon, self.zone.min_lat],
            [self.zone.max_lon, self.zone.min_lat],
            [self.zone.max_lon, self.zone.max_lat],
            [self.zone.min_lon, self.zone.max_lat],
            [self.zone.min_lon, self.zone.min_lat]
        ]
        geojson_data = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [coords]
                    },
                    "properties": {
                        "name": "Mahanadi Delta Urban Flood Basin",
                        "hazard": "Category-4 Riverine Inundation",
                        "status": "RED_ALERT"
                    }
                }
            ]
        }
        geojson_path = os.path.join(self.data_dir, "region.geojson")
        with open(geojson_path, "w", encoding="utf-8") as f:
            json.dump(geojson_data, f, indent=2)
        return geojson_path

    def render_satellite_tile(
        self,
        tile_id: str,
        bbox: Tuple[float, float, float, float],  # (xmin, ymin, xmax, ymax) in (lon, lat)
        water_level_rise_m: float = 1.8,
        image_size: int = 1024
    ) -> str:
        """
        Renders a 1024x1024 realistic satellite tile with water channels, roads, and rooftops.
        Saves as PNG file in the tiles directory.
        """
        xmin, ymin, xmax, ymax = bbox
        tile_path = os.path.join(self.tiles_dir, f"{tile_id}.png")

        # Initialize base terrain: dry urban soil / vegetation (Green-Brownish: R=95, G=125, B=75)
        img = np.zeros((image_size, image_size, 3), dtype=np.uint8)
        img[:, :] = [75, 125, 95]  # BGR order for OpenCV

        # Add perlin-like noise texture for realistic land variation
        noise = np.random.normal(0, 12, (image_size, image_size)).astype(np.int16)
        for c in range(3):
            chan = img[:, :, c].astype(np.int16) + noise
            img[:, :, c] = np.clip(chan, 40, 220).astype(np.uint8)

        # Coordinate conversion helpers (GPS -> pixel)
        def gps_to_px(lon: float, lat: float) -> Tuple[int, int]:
            px = int(((lon - xmin) / (xmax - xmin)) * (image_size - 1))
            py = int(((ymax - lat) / (ymax - ymin)) * (image_size - 1))
            return px, py

        # Render River Channel & Floodwater
        # Samples grid points to evaluate flood depth = (River base level + water_level_rise) - DEM
        flood_crest_elevation = 16.0 + water_level_rise_m

        # Draw river polygon onto tile
        river_pts = []
        for lon, lat in self.zone.river_channel.exterior.coords:
            px, py = gps_to_px(lon, lat)
            river_pts.append([px, py])

        river_pts_np = np.array(river_pts, dtype=np.int32).reshape((-1, 1, 2))
        # Deep silt-laden flood water: BGR (140, 90, 45) (Muddy riverine blue-brown)
        cv2.fillPoly(img, [river_pts_np], (140, 90, 45))

        # Render low-lying flood inundation areas (where ground elevation < flood_crest_elevation)
        # Downsampled check for speed
        step = 16
        for py in range(0, image_size, step):
            for px in range(0, image_size, step):
                # Back-calculate GPS
                lon = xmin + (px / (image_size - 1)) * (xmax - xmin)
                lat = ymax - (py / (image_size - 1)) * (ymax - ymin)
                elev = self.zone.get_elevation_at_coords(lat, lon)

                if elev < flood_crest_elevation:
                    # Inundated! Water depth
                    depth = flood_crest_elevation - elev
                    water_alpha = min(0.85, 0.3 + (depth * 0.2))
                    # Water color: BGR (165, 115, 60)
                    water_color = np.array([165, 115, 60], dtype=np.float32)
                    patch = img[py:py + step, px:px + step].astype(np.float32)
                    blended = (patch * (1.0 - water_alpha)) + (water_color * water_alpha)
                    img[py:py + step, px:px + step] = blended.astype(np.uint8)

        # Render Road Network (asphalt lines)
        for u, v, data in self.zone.road_graph.edges(data=True):
            u_node = self.zone.road_graph.nodes[u]
            v_node = self.zone.road_graph.nodes[v]
            p1 = gps_to_px(u_node["lon"], u_node["lat"])
            p2 = gps_to_px(v_node["lon"], v_node["lat"])
            # Gray asphalt: BGR (80, 80, 80)
            thickness = 4 if data["road_type"] == "arterial_highway" else 2
            cv2.line(img, p1, p2, (80, 80, 80), thickness)

        # Render Building Footprints & Rooftops
        for bldg in self.zone.buildings:
            bx, by = gps_to_px(bldg.centroid_lon, bldg.centroid_lat)
            if -30 <= bx <= image_size + 30 and -30 <= by <= image_size + 30:
                # Building rectangle
                sz = 20 + (bldg.floors * 4)
                top_left = (bx - sz // 2, by - sz // 2)
                bottom_right = (bx + sz // 2, by + sz // 2)
                # Rooftop concrete: BGR (180, 175, 170)
                cv2.rectangle(img, top_left, bottom_right, (180, 175, 170), -1)
                cv2.rectangle(img, top_left, bottom_right, (60, 60, 60), 1)

        cv2.imwrite(tile_path, img)
        return tile_path

    def render_uav_thermal_frame(
        self,
        frame_idx: int,
        region_id: str,
        waypoint: Dict,
        victims_at_site: int = 4,
        image_size: int = 512
    ) -> str:
        """
        Renders a 512x512 UAV aerial frame showing flooded ground, building roof,
        and stranded human silhouettes with thermal body heat signatures.
        """
        region_dir = os.path.join(self.uav_dir, region_id)
        os.makedirs(region_dir, exist_ok=True)
        frame_path = os.path.join(region_dir, f"frame_{frame_idx:05d}.png")

        # Frame background: murky flood water texture (BGR: 120, 80, 50)
        img = np.zeros((image_size, image_size, 3), dtype=np.uint8)
        img[:, :] = [120, 80, 50]

        # Add water ripples
        noise = np.random.normal(0, 8, (image_size, image_size)).astype(np.int16)
        for c in range(3):
            img[:, :, c] = np.clip(img[:, :, c].astype(np.int16) + noise, 30, 200).astype(np.uint8)

        # Draw submerged building / rooftop island in center
        roof_color = (160, 155, 150)
        cv2.rectangle(img, (140, 140), (372, 372), roof_color, -1)
        cv2.rectangle(img, (140, 140), (372, 372), (70, 70, 70), 2)

        # Draw stranded persons on the rooftop with high-contrast thermal signatures
        # (Bright orange/white hot spot: BGR 40, 140, 255)
        np.random.seed(42 + frame_idx)
        for v in range(victims_at_site):
            vx = int(180 + (v * 45) + np.random.randint(-10, 10))
            vy = int(240 + np.random.randint(-25, 25))
            # Person body oval
            cv2.ellipse(img, (vx, vy), (8, 14), 0, 0, 360, (40, 140, 255), -1)
            # Head circle
            cv2.circle(img, (vx, vy - 16), 5, (60, 180, 255), -1)

        cv2.imwrite(frame_path, img)
        return frame_path
