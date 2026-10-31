import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Crosshair, Check } from "lucide-react";

// Fix Leaflet default icon path issues in Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const BASEMAP_PROVIDERS = {
  tactical_dark: {
    name: "Tactical Dark",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    options: {
      maxZoom: 19,
      className: "tactical-dark-tiles",
      attribution: "© OpenStreetMap contributors",
    },
  },
  satellite: {
    name: "Orbital Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    options: {
      maxZoom: 19,
      attribution: "Tiles © Esri, Maxar, Earthstar Geographics",
    },
  },
  street: {
    name: "Street Topo",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    options: {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
};

export default function TacticalMap({
  roadGeoJSON,
  floodGeoJSON,
  clusters,
  depots,
  missions,
  selectedClusterId,
  onSelectCluster,
  onOpenDroneModal,
  onEvacuateCluster,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const currentTileLayerRef = useRef(null);
  const floodLayerRef = useRef(null);
  const roadLayerRef = useRef(null);
  const clusterLayerRef = useRef(null);
  const depotLayerRef = useRef(null);
  const missionLayerRef = useRef(null);

  const [activeBasemap, setActiveBasemap] = useState("tactical_dark");
  const [cursorCoords, setCursorCoords] = useState({ lat: 20.4682, lon: 85.8812 });
  const [showFlood, setShowFlood] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showMissions, setShowMissions] = useState(true);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [20.468, 85.880],
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });

    const cfg = BASEMAP_PROVIDERS.tactical_dark;
    const tileLayer = L.tileLayer(cfg.url, cfg.options).addTo(map);
    currentTileLayerRef.current = tileLayer;

    // Track mouse coordinates for live military reticle display
    map.on("mousemove", (e) => {
      setCursorCoords({
        lat: Number(e.latlng.lat.toFixed(4)),
        lon: Number(e.latlng.lng.toFixed(4)),
      });
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch Basemap on user toggle
  const switchBasemap = (key) => {
    const map = mapInstanceRef.current;
    if (!map || !BASEMAP_PROVIDERS[key]) return;

    if (currentTileLayerRef.current) {
      map.removeLayer(currentTileLayerRef.current);
    }

    const cfg = BASEMAP_PROVIDERS[key];
    const newTileLayer = L.tileLayer(cfg.url, cfg.options);
    newTileLayer.addTo(map);
    newTileLayer.bringToBack();

    currentTileLayerRef.current = newTileLayer;
    setActiveBasemap(key);
  };

  // Render Flood Zones & River Channel Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !floodGeoJSON) return;

    if (floodLayerRef.current) {
      map.removeLayer(floodLayerRef.current);
    }

    if (!showFlood) return;

    const floodLayer = L.geoJSON(floodGeoJSON, {
      style: (feature) => {
        const p = feature.properties;
        if (p.type === "permanent_river") {
          return {
            color: p.stroke_color || "#38bdf8",
            weight: p.stroke_weight || 2,
            fillColor: p.fill_color || "#0284c7",
            fillOpacity: p.fill_opacity || 0.75,
          };
        } else if (p.type === "flood_hazard_zone") {
          return {
            color: p.stroke_color || "#06b6d4",
            weight: p.stroke_weight || 1.5,
            dashArray: "4, 4",
            fillColor: p.fill_color || "#0ea5e9",
            fillOpacity: p.fill_opacity || 0.42,
          };
        } else if (p.type === "building_footprint") {
          return {
            color: p.stroke_color || "#94a3b8",
            weight: p.stroke_weight || 1,
            fillColor: p.fill_color || "#64748b",
            fillOpacity: p.fill_opacity || 0.35,
          };
        }
        return { color: "#38bdf8", weight: 2, fillOpacity: 0.3 };
      },
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        if (p.type === "permanent_river") {
          layer.bindTooltip(`<b>${p.name}</b><br/>Riverbed Depth: ~${p.depth_meters}m`, { sticky: true });
        } else if (p.type === "flood_hazard_zone") {
          layer.bindTooltip(`<b>${p.name}</b><br/>Status: ACTIVE INUNDATION`, { sticky: true });
        } else if (p.type === "building_footprint") {
          layer.bindTooltip(
            `<b>${p.name}</b><br/>Ground Elevation: ${p.elevation_meters}m<br/>` +
              `Status: ${p.is_flooded ? `<span style="color:#ef4444;font-weight:bold;">SUBMERGED (${p.water_depth_meters}m)</span>` : "<span style=\"color:#10b981;font-weight:bold;\">DRY ROOFTOP</span>"}`,
            { sticky: true }
          );
        }
      },
    }).addTo(map);

    floodLayer.bringToBack();
    if (currentTileLayerRef.current) {
      currentTileLayerRef.current.bringToBack();
    }
    floodLayerRef.current = floodLayer;
  }, [floodGeoJSON, showFlood]);

  // Update Road Network Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !roadGeoJSON) return;

    if (roadLayerRef.current) {
      map.removeLayer(roadLayerRef.current);
    }

    if (!showRoads) return;

    const roadLayer = L.geoJSON(roadGeoJSON, {
      style: (feature) => {
        const { status, color } = feature.properties;
        const isImpassable = status === "IMPASSABLE";
        return {
          color: color || "#10b981",
          weight: isImpassable ? 4 : 3,
          opacity: isImpassable ? 0.95 : 0.85,
          dashArray: isImpassable ? "6, 6" : undefined,
        };
      },
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        layer.bindTooltip(
          `<b>${p.road_type.replace("_", " ").toUpperCase()}</b><br/>` +
            `Status: <span style="color:${p.color};font-weight:bold;">${p.status}</span><br/>` +
            `Water Depth: ${p.water_depth_meters}m<br/>` +
            `Distance: ${p.distance_meters}m`,
          { sticky: true }
        );
      },
    }).addTo(map);

    roadLayerRef.current = roadLayer;
  }, [roadGeoJSON, showRoads]);

  // Update Depots Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !depots) return;

    if (depotLayerRef.current) {
      map.removeLayer(depotLayerRef.current);
    }

    const depotGroup = L.layerGroup();
    depots.forEach((d) => {
      const depotIcon = L.divIcon({
        className: "custom-depot-marker",
        html: `
          <div style="
            background: #2563eb;
            color: #ffffff;
            width: 28px;
            height: 28px;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            font-weight: 800;
            box-shadow: 0 0 16px rgba(37, 99, 235, 0.9);
            border: 2px solid #ffffff;
            font-family: monospace;
          ">
            HQ
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([d.lat, d.lon], { icon: depotIcon });
      marker.bindPopup(`
        <div style="font-family:var(--font-mono, monospace);color:#f8fafc;background:#0d1829;padding:8px;border-radius:6px;min-width:190px;">
          <h4 style="margin:0 0 4px 0;font-size:13px;color:#38bdf8;">${d.name}</h4>
          <div style="font-size:11px;margin-bottom:4px;color:#94a3b8;">Elevation: <b style="color:#f8fafc;">${d.elevation_meters}m DEM</b></div>
          <div style="font-size:10px;color:#64748b;">Fleet: ${d.available_vehicles.join(", ")}</div>
        </div>
      `);
      depotGroup.addLayer(marker);
    });

    depotGroup.addTo(map);
    depotLayerRef.current = depotGroup;
  }, [depots]);

  // Update Survivor Clusters Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !clusters) return;

    if (clusterLayerRef.current) {
      map.removeLayer(clusterLayerRef.current);
    }

    if (!showClusters) return;

    const clusterGroup = L.layerGroup();
    clusters.forEach((c) => {
      const isP1 = c.triage_level === "P1_IMMEDIATE";
      const isEvacuated = c.is_evacuated;
      const color = isEvacuated ? "#64748b" : c.badge_color;
      const radius = isEvacuated ? 8 : Math.max(10, Math.min(22, 10 + c.stranded_count / 10));

      const circle = L.circleMarker([c.lat, c.lon], {
        radius: radius,
        color: color,
        fillColor: color,
        fillOpacity: isEvacuated ? 0.25 : 0.75,
        weight: isP1 ? 3 : 2,
      });

      circle.on("click", () => {
        if (onSelectCluster) onSelectCluster(c.cluster_id);
      });

      circle.bindTooltip(
        `<b>#${c.rank} ${c.name}</b><br/>Urgency: ${c.urgency_score}/100<br/>Stranded: ${c.stranded_count}`,
        { direction: "top" }
      );

      const popupDiv = document.createElement("div");
      popupDiv.style.fontFamily = "var(--font-mono, monospace)";
      popupDiv.style.color = "#f8fafc";
      popupDiv.style.background = "#0d1829";
      popupDiv.style.padding = "10px";
      popupDiv.style.borderRadius = "8px";
      popupDiv.style.minWidth = "230px";
      popupDiv.innerHTML = `
        <h4 style="margin:0 0 6px 0;font-size:13px;color:#f8fafc;">${c.name}</h4>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <span style="background:${color};color:#ffffff;font-size:10px;padding:2px 6px;border-radius:4px;font-weight:bold;">
            ${c.triage_level}
          </span>
          <span style="background:#1e293b;color:#38bdf8;font-size:10px;padding:2px 6px;border-radius:4px;font-weight:bold;">
            SUS: ${c.urgency_score}
          </span>
        </div>
        <div style="font-size:11px;line-height:1.5;margin-bottom:8px;color:#94a3b8;">
          <div>Stranded Victims: <b style="color:#f8fafc;">${c.stranded_count}</b></div>
          <div>Flood Inundation: <b style="color:#38bdf8;">${c.water_depth_meters}m</b></div>
          <div>Isolation Duration: <b style="color:#f8fafc;">${c.isolation_hours} hrs</b></div>
        </div>
      `;

      // Button: Inspect Drone Vision
      const inspectBtn = document.createElement("button");
      inspectBtn.innerText = "Drone Thermal Vision";
      inspectBtn.style.cssText =
        "background:#0284c7;color:#fff;border:none;padding:6px 10px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer;width:100%;margin-bottom:6px;font-family:var(--font-mono, monospace);";
      inspectBtn.onclick = () => onOpenDroneModal(c.cluster_id);
      popupDiv.appendChild(inspectBtn);

      // Button: Evacuate
      if (!isEvacuated) {
        const evacBtn = document.createElement("button");
        evacBtn.innerText = "Execute Evacuation";
        evacBtn.style.cssText =
          "background:#10b981;color:#fff;border:none;padding:6px 10px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer;width:100%;font-family:var(--font-mono, monospace);";
        evacBtn.onclick = () => onEvacuateCluster(c.cluster_id);
        popupDiv.appendChild(evacBtn);
      }

      circle.bindPopup(popupDiv);
      clusterGroup.addLayer(circle);
    });

    clusterGroup.addTo(map);
    clusterLayerRef.current = clusterGroup;
  }, [clusters, onOpenDroneModal, onEvacuateCluster, onSelectCluster, showClusters]);

  // Update Mission Dispatch Routes Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !missions) return;

    if (missionLayerRef.current) {
      map.removeLayer(missionLayerRef.current);
    }

    if (!showMissions) return;

    const routeGroup = L.layerGroup();
    const routeColors = ["#38bdf8", "#ec4899", "#a855f7", "#eab308"];

    missions.forEach((m, idx) => {
      const color = routeColors[idx % routeColors.length];
      const polyline = L.polyline(m.route_polyline, {
        color: color,
        weight: 4,
        opacity: 0.95,
        lineCap: "round",
        lineJoin: "round",
      });

      polyline.bindTooltip(
        `<b>Sortie: ${m.vehicle_name}</b><br/>` +
          `Distance: ${m.total_distance_km} km | ETA: ${m.total_duration_minutes} min<br/>` +
          `Evacuating: ${m.total_victims_evacuated} victims`,
        { sticky: true }
      );

      routeGroup.addLayer(polyline);
    });

    routeGroup.addTo(map);
    missionLayerRef.current = routeGroup;
  }, [missions, showMissions]);

  // Handle selected cluster centering
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedClusterId || !clusters) return;

    const target = clusters.find((c) => c.cluster_id === selectedClusterId);
    if (target) {
      map.flyTo([target.lat, target.lon], 15, { duration: 1.2 });
    }
  }, [selectedClusterId, clusters]);

  return (
    <div className="map-view-wrapper" id="tactical-map-view">
      <div ref={mapContainerRef} className="leaflet-map-canvas" id="leaflet-container" />

      {/* Military Reticle Display: Real-Time Lat/Lon Tracking */}
      <div className="map-coord-reticle">
        <Crosshair size={12} color="#06b6d4" />
        <span>LAT: {cursorCoords.lat}° N</span>
        <span className="reticle-divider">|</span>
        <span>LON: {cursorCoords.lon}° E</span>
        <span className="reticle-divider">|</span>
        <span>DATUM: WGS84</span>
        <span className="reticle-divider">|</span>
        <span className="stat-cyan">DEM ELEV: +12.4m</span>
      </div>

      {/* Layer Switcher (Tactical Dark vs Satellite vs OSM) */}
      <div className="map-layer-switcher" id="map-layer-switcher">
        {Object.entries(BASEMAP_PROVIDERS).map(([key, cfg]) => (
          <button
            key={key}
            className={`layer-btn ${activeBasemap === key ? "active" : ""}`}
            onClick={() => switchBasemap(key)}
            id={`btn-layer-${key}`}
          >
            {cfg.name}
          </button>
        ))}
      </div>

      {/* Tactical Layer Visibility Toggles */}
      <div className="map-layer-toggles">
        <button
          className={`layer-toggle-chip ${showFlood ? "active" : ""}`}
          onClick={() => setShowFlood(!showFlood)}
        >
          {showFlood && <Check size={12} />}
          <span>Inundation</span>
        </button>
        <button
          className={`layer-toggle-chip ${showRoads ? "active" : ""}`}
          onClick={() => setShowRoads(!showRoads)}
        >
          {showRoads && <Check size={12} />}
          <span>Road Graph</span>
        </button>
        <button
          className={`layer-toggle-chip ${showClusters ? "active" : ""}`}
          onClick={() => setShowClusters(!showClusters)}
        >
          {showClusters && <Check size={12} />}
          <span>Victims</span>
        </button>
        <button
          className={`layer-toggle-chip ${showMissions ? "active" : ""}`}
          onClick={() => setShowMissions(!showMissions)}
        >
          {showMissions && <Check size={12} />}
          <span>Sortie Routes</span>
        </button>
      </div>

      {/* Floating Tactical Map Legend */}
      <div className="map-floating-legend" id="map-legend">
        <div style={{ fontWeight: 700, color: "#f8fafc", marginBottom: "4px", fontSize: "0.74rem", letterSpacing: "0.05em" }}>
          TACTICAL GIS OVERLAYS
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "#0284c7" }} />
          <span>Mahanadi River Basin</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "#0ea5e9", opacity: 0.7 }} />
          <span>Active Flood Inundation</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "#10b981" }} />
          <span>Road Passable (Clear)</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "#f59e0b" }} />
          <span>Fording Water Drag</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "#ef4444", border: "1px dashed #fff" }} />
          <span>Submerged Impassable</span>
        </div>
        <div className="legend-item" style={{ marginTop: "4px" }}>
          <span className="legend-dot" style={{ background: "#ef4444" }} />
          <span>P1 Immediate Red Triage</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#f59e0b" }} />
          <span>P2 Urgent Amber Triage</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#2563eb" }} />
          <span>NDRF Maritime Staging Base</span>
        </div>
      </div>
    </div>
  );
}
