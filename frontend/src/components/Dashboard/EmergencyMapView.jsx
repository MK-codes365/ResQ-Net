import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  Droplets,
  Navigation,
  Satellite,
  Search,
  Send,
  Truck,
} from 'lucide-react';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const BASEMAPS = {
  satellite: {
    label: 'Real Satellite',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 19, attribution: 'Tiles © Esri, Maxar' },
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 19 },
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 19 },
      },
    ],
  },
  street: {
    label: 'OSM World Map',
    layers: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        options: { maxZoom: 19, attribution: '© OpenStreetMap contributors' },
      },
    ],
  },
  topo: {
    label: 'Topo Terrain',
    layers: [
      {
        url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
        options: { maxZoom: 17, attribution: '© OpenTopoMap' },
      },
    ],
  },
  dark: {
    label: 'Dark Canvas',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 16, attribution: 'Tiles © Esri' },
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 16, attribution: 'Labels © Esri' },
      },
    ],
  },
};

function createBasemapGroup(key) {
  const cfg = BASEMAPS[key] || BASEMAPS.dark;
  const group = L.layerGroup();
  cfg.layers.forEach((entry) => {
    group.addLayer(L.tileLayer(entry.url, entry.options));
  });
  return group;
}

function sendGroupToBack(group) {
  if (!group) return;
  const subLayers = group.getLayers();
  for (let i = subLayers.length - 1; i >= 0; i--) {
    subLayers[i].bringToBack?.();
  }
}

const ROUTE_COLORS = ['#00D4FF', '#EC4899', '#8B5CF6', '#f59e0b'];

export default function EmergencyMapView({
  status,
  triageQueue = [],
  roadGeoJSON,
  floodGeoJSON,
  depots = [],
  missions = [],
  selectedVehicle,
  onVehicleChange,
  onSimulateWaterRise,
  onDispatchFleet,
  isDispatching,
  selectedClusterId,
  onSelectCluster,
  onOpenDroneModal,
  onEvacuateCluster,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);
  const floodLayerRef = useRef(null);
  const roadLayerRef = useRef(null);
  const depotLayerRef = useRef(null);
  const clusterLayerRef = useRef(null);
  const missionLayerRef = useRef(null);

  const onSelectRef = useRef(onSelectCluster);
  const onOpenDroneRef = useRef(onOpenDroneModal);
  const onEvacuateRef = useRef(onEvacuateCluster);

  useEffect(() => {
    onSelectRef.current = onSelectCluster;
    onOpenDroneRef.current = onOpenDroneModal;
    onEvacuateRef.current = onEvacuateCluster;
  }, [onSelectCluster, onOpenDroneModal, onEvacuateCluster]);

  const [basemap, setBasemap] = useState('satellite');
  const [search, setSearch] = useState('');
  const [showFlood, setShowFlood] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [draftRise, setDraftRise] = useState(null);
  const sliderVal = draftRise ?? status?.water_level_rise_meters ?? 1.8;

  // Initialize Leaflet Map (matching ArchiGajera MapPageClient)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [20.468, 85.876],
      zoom: 14,
      zoomControl: false,
      preferCanvas: true,
    });

    tileRef.current = createBasemapGroup('satellite').addTo(map);
    sendGroupToBack(tileRef.current);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    observer.observe(el);

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const handleBasemapSwitch = (key) => {
    const map = mapRef.current;
    if (!map || !BASEMAPS[key] || basemap === key) return;
    if (tileRef.current) map.removeLayer(tileRef.current);
    const nextGroup = createBasemapGroup(key).addTo(map);
    sendGroupToBack(nextGroup);
    tileRef.current = nextGroup;
    setBasemap(key);
  };

  // Flood Polygons (Clean borderless inundation tint — real river & buildings visible underneath)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !floodGeoJSON) return;
    if (floodLayerRef.current) {
      map.removeLayer(floodLayerRef.current);
      floodLayerRef.current = null;
    }
    if (!showFlood) return;

    const layer = L.geoJSON(floodGeoJSON, {
      filter: (f) => f.properties?.type === 'flood_hazard_zone',
      style: (f) => {
        const op = Number(f.properties?.fill_opacity || 0.28);
        return {
          stroke: false,
          fillColor: '#0284c7',
          fillOpacity: Math.min(0.32, Math.max(0.16, op * 0.6)),
        };
      },
    }).addTo(map);

    layer.bringToBack();
    sendGroupToBack(tileRef.current);
    floodLayerRef.current = layer;
  }, [floodGeoJSON, showFlood]);

  // Road Network Graph (Subtle clear paths, vivid orange/red flood blockages)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !roadGeoJSON) return;
    if (roadLayerRef.current) {
      map.removeLayer(roadLayerRef.current);
      roadLayerRef.current = null;
    }
    if (!showRoads) return;

    const layer = L.geoJSON(roadGeoJSON, {
      style: (f) => {
        const { status: st } = f.properties;
        if (st === 'IMPASSABLE') {
          return { color: '#ef4444', weight: 4, opacity: 0.95, dashArray: '6 4' };
        }
        if (st === 'FORCED_SLOWDOWN' || st === 'FORDING') {
          return { color: '#f59e0b', weight: 3, opacity: 0.85 };
        }
        return { color: '#10b981', weight: 1.4, opacity: 0.35 };
      },
      onEachFeature: (f, lyr) => {
        const p = f.properties;
        const readableStatus =
          p.status === 'IMPASSABLE'
            ? 'Blocked (Deep Flood)'
            : p.status === 'CLEAR'
            ? 'Passable'
            : 'Caution (Shallow Water)';
        lyr.bindTooltip(
          `<b>${p.road_type.replace(/_/g, ' ').toUpperCase()}</b><br/>` +
            `Status: <b style="color:${p.color}">${readableStatus}</b> · Water Depth: ${p.water_depth_meters}m`,
          { sticky: true }
        );
      },
    }).addTo(map);
    roadLayerRef.current = layer;
  }, [roadGeoJSON, showRoads]);

  // Staging Depots (HQ)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !depots) return;
    if (depotLayerRef.current) {
      map.removeLayer(depotLayerRef.current);
      depotLayerRef.current = null;
    }
    const group = L.layerGroup();
    depots.forEach((d) => {
      const icon = L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:999px;background:#2563eb;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.65);">HQ</div>`,
      });
      const marker = L.marker([d.lat, d.lon], { icon })
        .bindTooltip(`<b>Relief Depot:</b> ${d.name}`, { direction: 'top' })
        .bindPopup(
          `<div style="font-family:system-ui;padding:2px;min-width:190px;">
            <div style="color:#38bdf8;font-weight:700;font-size:13px;margin-bottom:4px;">${d.name}</div>
            <div style="color:rgba(255,255,255,0.65);font-size:11px;">Elevation: <b>${d.elevation_meters}m</b></div>
            <div style="color:rgba(255,255,255,0.5);font-size:11px;margin-top:4px;">Vehicles: ${d.available_vehicles.join(', ')}</div>
          </div>`,
          { className: 'resqnet-popup', maxWidth: 260 }
        );
      group.addLayer(marker);
    });
    group.addTo(map);
    depotLayerRef.current = group;
  }, [depots]);

  // Survivor Clusters (Crisp numbered badges + highlight ring only for selected cluster)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !triageQueue) return;
    if (clusterLayerRef.current) {
      map.removeLayer(clusterLayerRef.current);
      clusterLayerRef.current = null;
    }

    const group = L.layerGroup();
    triageQueue.forEach((c) => {
      const isEvac = c.is_evacuated;
      const isSelected = c.cluster_id === selectedClusterId;
      const color = isEvac
        ? '#64748b'
        : c.triage_level === 'P1_IMMEDIATE'
        ? '#ef4444'
        : c.triage_level === 'P2_URGENT'
        ? '#f59e0b'
        : '#10b981';

      if (isSelected) {
        const ring = L.circle([c.lat, c.lon], {
          radius: 130,
          color: '#ffffff',
          fillColor: color,
          fillOpacity: 0.16,
          weight: 2,
          dashArray: '5 4',
        });
        group.addLayer(ring);
      }

      const markerIcon = L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:999px;background:#0f172a;border:2.5px solid ${
          isSelected ? '#ffffff' : color
        };display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.75);cursor:pointer;">${c.rank}</div>`,
      });

      const marker = L.marker([c.lat, c.lon], { icon: markerIcon });
      marker.on('click', () => onSelectRef.current?.(c.cluster_id));
      marker.bindTooltip(
        `<b>Priority #${c.rank}: ${c.name}</b><br/>${c.stranded_count} stranded · Flood Depth: +${c.water_depth_meters}m`,
        { direction: 'top' }
      );

      const popupEl = document.createElement('div');
      popupEl.style.cssText = 'min-width:220px;font-family:system-ui;';
      popupEl.innerHTML = `
        <div style="color:${color};font-weight:700;font-size:13px;margin-bottom:4px;">${c.name}</div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <span style="background:${color}25;border:1px solid ${color}55;color:${color};padding:2px 8px;border-radius:99px;font-size:10px;font-weight:700;">${c.triage_level.replace('_', ' ')}</span>
          <span style="color:rgba(255,255,255,0.6);font-size:11px;">Score ${c.urgency_score}</span>
        </div>
        <div style="font-size:11.5px;color:rgba(255,255,255,0.7);line-height:1.5;margin-bottom:10px;">
          <div>Stranded: <b style="color:#fff;">${c.stranded_count}</b> · Depth: <b style="color:#00D4FF;">+${c.water_depth_meters}m</b></div>
          <div>Isolation: <b style="color:#fff;">${c.isolation_hours} hrs</b></div>
        </div>
      `;

      const vBtn = document.createElement('button');
      vBtn.innerText = 'Inspect UAV Frame';
      vBtn.style.cssText =
        'width:100%;padding:6px 10px;border-radius:8px;background:rgba(0,212,255,0.2);border:1px solid rgba(0,212,255,0.45);color:#00D4FF;font-size:11px;font-weight:700;cursor:pointer;margin-bottom:6px;';
      vBtn.onclick = () => onOpenDroneRef.current?.(c.cluster_id);
      popupEl.appendChild(vBtn);

      if (!isEvac) {
        const eBtn = document.createElement('button');
        eBtn.innerText = 'Execute Evacuation';
        eBtn.style.cssText =
          'width:100%;padding:6px 10px;border-radius:8px;background:rgba(0,255,136,0.2);border:1px solid rgba(0,255,136,0.45);color:#00FF88;font-size:11px;font-weight:700;cursor:pointer;';
        eBtn.onclick = () => onEvacuateRef.current?.(c.cluster_id);
        popupEl.appendChild(eBtn);
      }

      marker.bindPopup(popupEl, { className: 'resqnet-popup', maxWidth: 270 });
      group.addLayer(marker);
    });

    group.addTo(map);
    clusterLayerRef.current = group;
  }, [triageQueue, selectedClusterId]);

  // Mission Routes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !missions) return;
    if (missionLayerRef.current) {
      map.removeLayer(missionLayerRef.current);
      missionLayerRef.current = null;
    }

    const group = L.layerGroup();
    missions.forEach((m, i) => {
      const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
      const poly = L.polyline(m.route_polyline, {
        color,
        weight: 4,
        opacity: 0.9,
      });
      poly.bindTooltip(
        `<b>${m.vehicle_name}</b><br/>${m.total_distance_km} km · ETA ${m.total_duration_minutes}m · ${m.total_victims_evacuated} victims`,
        { sticky: true }
      );
      group.addLayer(poly);
    });
    group.addTo(map);
    missionLayerRef.current = group;
  }, [missions]);

  // Fly to selected cluster
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedClusterId) return;
    const found = triageQueue.find((c) => c.cluster_id === selectedClusterId);
    if (found) {
      map.flyTo([found.lat, found.lon], 15, { animate: true, duration: 1.2 });
    }
  }, [selectedClusterId, triageQueue]);

  const filteredClusters = triageQueue.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = triageQueue.filter((c) => !c.is_evacuated).length;

  return (
    <div className="flex flex-col md:flex-row h-full overflow-hidden">
      {/* Left Map Controls Panel (ArchiGajera MapPageClient layout) */}
      <div className="w-full md:w-[290px] shrink-0 border-r border-white/5 bg-[#0a0f1c] flex flex-col overflow-hidden max-h-[320px] md:max-h-none">
        <div className="p-4 border-b border-white/5 shrink-0 space-y-3">
          <h2 className="text-white font-semibold text-sm flex items-center gap-2 m-0">
            <Navigation className="w-4 h-4 text-cyan-400" /> Map Controls
          </h2>

          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <Search className="w-3.5 h-3.5 text-white/30" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cluster..."
              className="bg-transparent text-white text-xs outline-none placeholder-white/30 w-full border-0"
            />
          </div>

          {/* Vehicle Traversal Selector */}
          <div>
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Truck className="w-3 h-3 text-cyan-400" /> Vehicle Traversal Filter
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(status?.vehicle_fleet_specs || []).map((v) => (
                <button
                  key={v.type}
                  type="button"
                  onClick={() => onVehicleChange(v.type)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-all border cursor-pointer ${
                    selectedVehicle === v.type
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400'
                      : 'bg-white/5 border-white/10 text-white/50 hover:text-white'
                  }`}
                >
                  {v.name.replace(' (NDRF)', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Inline Crest Simulation & Dispatch */}
          <div className="pt-2 border-t border-white/5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/50 flex items-center gap-1">
                <Droplets className="w-3 h-3 text-cyan-400" /> River Crest Δh
              </span>
              <span className="font-mono text-cyan-400 font-bold">
                +{Number(sliderVal).toFixed(1)}m
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="4"
              step="0.1"
              value={sliderVal}
              onChange={(e) => setDraftRise(parseFloat(e.target.value))}
              onMouseUp={() => {
                const v = parseFloat(sliderVal);
                setDraftRise(null);
                onSimulateWaterRise(v);
              }}
              onTouchEnd={() => {
                const v = parseFloat(sliderVal);
                setDraftRise(null);
                onSimulateWaterRise(v);
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <button
              type="button"
              onClick={onDispatchFleet}
              disabled={isDispatching}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500/25 to-blue-600/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-cyan-500/30 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {isDispatching ? 'Solving Routes...' : 'Solve & Dispatch Fleet'}
            </button>
          </div>
        </div>

        {/* Scrollable Incident Reports */}
        <div className="flex-1 overflow-y-auto p-3.5 custom-scrollbar">
          <p className="text-white/35 text-[10px] font-bold tracking-widest uppercase mb-2.5">
            Localized Clusters ({filteredClusters.length})
          </p>
          <div className="space-y-2">
            {filteredClusters.map((c) => {
              const isCritical = c.triage_level === 'P1_IMMEDIATE';
              return (
                <div
                  key={c.cluster_id}
                  onClick={() => onSelectCluster(c.cluster_id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all hover:translate-x-0.5 ${
                    isCritical
                      ? 'bg-red-500/10 border-red-500/25'
                      : c.is_evacuated
                      ? 'bg-white/[0.02] border-white/5 opacity-55'
                      : 'bg-amber-500/10 border-amber-500/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-white text-xs font-semibold truncate">{c.name}</span>
                    <span className="text-[10px] font-mono text-cyan-400 font-bold">
                      #{c.rank}
                    </span>
                  </div>
                  <p className="text-white/45 text-[10px] mb-2">
                    {c.stranded_count} pax · +{c.water_depth_meters}m · Score {c.urgency_score}
                  </p>
                  <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onOpenDroneModal(c.cluster_id)}
                      className="flex-1 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold cursor-pointer hover:bg-cyan-500/20"
                    >
                      UAV Frame
                    </button>
                    {!c.is_evacuated && (
                      <button
                        type="button"
                        onClick={() => onEvacuateCluster(c.cluster_id)}
                        className="flex-1 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold cursor-pointer hover:bg-emerald-500/20 inline-flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Evacuate
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-3 px-4 border-t border-white/5 shrink-0 flex items-center justify-between text-[10px]">
          <span className="flex items-center gap-1.5 text-green-400">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Live Feed Active
          </span>
          <span className="flex items-center gap-1 text-cyan-400">
            <Satellite className="w-3 h-3" /> GPS Sync
          </span>
        </div>
      </div>

      {/* Main Leaflet Map Surface */}
      <div className="flex-1 relative overflow-hidden min-h-[360px]">
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />

        {/* Top-Right Status & Basemap Controls */}
        <div className="absolute top-4 right-4 z-[400] flex flex-col items-end gap-2">
          <div className="bg-[#0a0f1c]/90 border border-red-500/30 rounded-xl px-3 py-1.5 backdrop-blur-md">
            <span className="text-red-400 text-xs font-bold flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              {activeCount} Active Clusters
            </span>
          </div>

          <div className="flex gap-1 bg-[#0a0f1c]/90 border border-white/10 rounded-xl p-1 backdrop-blur-md">
            {Object.entries(BASEMAPS).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleBasemapSwitch(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border-0 transition-colors ${
                  basemap === key
                    ? 'bg-cyan-500/25 text-cyan-300'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setShowFlood((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer backdrop-blur-md ${
                showFlood
                  ? 'bg-[#0a0f1c]/90 border-cyan-500/40 text-cyan-300'
                  : 'bg-[#0a0f1c]/70 border-white/10 text-white/40'
              }`}
            >
              Flood Zones
            </button>
            <button
              type="button"
              onClick={() => setShowRoads((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer backdrop-blur-md ${
                showRoads
                  ? 'bg-[#0a0f1c]/90 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#0a0f1c]/70 border-white/10 text-white/40'
              }`}
            >
              Road Status
            </button>
          </div>
        </div>

        {/* Bottom-Left Clear Map Key */}
        <div className="absolute bottom-4 left-4 z-[400] bg-[#0a0f1c]/90 border border-white/15 rounded-xl px-3.5 py-2.5 backdrop-blur-md text-[11px] text-white/80 space-y-1.5 shadow-xl">
          <div className="font-bold text-white text-[11px] mb-1">Map Guide</div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#0f172a] border-2 border-red-500 inline-block" />
            <span className="w-3 h-3 rounded-full bg-[#0f172a] border-2 border-amber-500 inline-block -ml-1" />
            <span className="w-3 h-3 rounded-full bg-[#0f172a] border-2 border-emerald-500 inline-block -ml-1" />
            <span>Survivor Clusters (1 = Top Priority)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-600 border border-white text-[8px] font-bold flex items-center justify-center text-white">H</span>
            <span>Relief Staging Depot (Hospital / Base)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-red-500 inline-block rounded" />
            <span>Flood-Blocked Road</span>
            <span className="w-4 h-1 bg-amber-500 inline-block rounded ml-1" />
            <span>Slow</span>
            <span className="w-4 h-1 bg-emerald-500/70 inline-block rounded ml-1" />
            <span>Clear</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3 bg-sky-500/40 inline-block rounded-sm" />
            <span>Active Flood Water Extent</span>
          </div>
        </div>
      </div>
    </div>
  );
}
