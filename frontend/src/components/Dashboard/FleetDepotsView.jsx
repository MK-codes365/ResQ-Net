import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, MapPin, Search, Send, Shield, Truck } from 'lucide-react';

export default function FleetDepotsView({
  status,
  depots = [],
  missions = [],
  selectedVehicle,
  onVehicleChange,
  onDispatchFleet,
  isDispatching,
  onNavigateMap,
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const specs = status?.vehicle_fleet_specs || [];
  const filteredSpecs = specs.filter((v) => {
    const mSearch = !search || v.name.toLowerCase().includes(search.toLowerCase());
    const mFilter =
      filter === 'all' ||
      (filter === 'amphibious' && v.max_clearance_m >= 1.5) ||
      (filter === 'ground' && v.max_clearance_m < 1.5);
    return mSearch && mFilter;
  });

  return (
    <div className="page-scroll">
      <div className="p-4 md:p-6 space-y-6 pb-20">
        {/* Top 3 Stat Cards (ArchiGajera Volunteers style) */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'OSM Relief Depots', value: depots.length, color: 'text-cyan-400' },
            { label: 'Heterogeneous Vehicle Classes', value: specs.length, color: 'text-emerald-400' },
            { label: 'Active Dispatch Sorties', value: missions.length, color: 'text-amber-400' },
          ].map((s) => (
            <div key={s.label} className="glass rounded-xl p-4 border border-white/5 text-center">
              <div className={`text-2xl font-bold font-orbitron ${s.color}`}>{s.value}</div>
              <p className="text-white/50 text-xs mt-1 mb-0">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px] flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10">
            <Search className="w-4 h-4 text-white/30 flex-shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vehicle classes..."
              className="bg-transparent text-white text-sm outline-none placeholder-white/30 w-full border-0"
            />
          </div>

          <div className="flex gap-2">
            {[
              { id: 'all', label: 'All Units' },
              { id: 'amphibious', label: 'Amphibious' },
              { id: 'ground', label: 'Ground 4x4 / Heavy' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium border cursor-pointer ${
                  filter === f.id
                    ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                    : 'bg-white/5 text-white/50 border-white/10 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onDispatchFleet}
            disabled={isDispatching}
            className="px-6 py-2.5 rounded-2xl text-sm font-bold text-white transition-all hover:scale-[1.02] bg-gradient-to-r from-emerald-500 to-teal-600 border-0 cursor-pointer flex items-center gap-2 shadow-green-glow disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {isDispatching ? 'Solving M-DCVRPTW...' : 'Solve & Dispatch Fleet'}
          </button>
        </div>

        {/* 4-Column Vehicle Fleet Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {filteredSpecs.map((v, i) => {
            const isSelected = v.type === selectedVehicle;
            return (
              <motion.div
                key={v.type}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => onVehicleChange(v.type)}
                className={`glass rounded-[2rem] p-6 border cursor-pointer transition-all hover:-translate-y-1 relative overflow-hidden ${
                  isSelected
                    ? 'border-cyan-400/50 bg-cyan-500/10'
                    : 'border-white/5 hover:border-cyan-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Truck className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                      isSelected
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-white/5 text-white/50 border-white/10'
                    }`}
                  >
                    {isSelected ? 'Selected Filter' : 'Available'}
                  </span>
                </div>

                <h3 className="text-white font-bold text-base mb-1 m-0">{v.name}</h3>
                <p className="text-cyan-400 text-xs font-mono font-bold mb-4">
                  Max Water Clearance: {v.max_clearance_m}m
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  <span className="text-[10px] px-2.5 py-1 rounded-lg bg-white/5 text-white/70 border border-white/5 font-mono">
                    {v.speed_kmh} km/h
                  </span>
                  <span className="text-[10px] px-2.5 py-1 rounded-lg bg-white/5 text-white/70 border border-white/5 font-mono">
                    {v.capacity} pax / sortie
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-white/40">
                  <span>Click to filter OSM road graph</span>
                  <ChevronRight className="w-4 h-4 text-cyan-400" />
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Real OSM Relief Staging Depots */}
        <div className="glass rounded-[2rem] p-6 border border-white/5">
          <h3 className="text-white font-orbitron font-bold text-base mb-4 m-0 flex items-center gap-2">
            <Shield className="w-5 h-5 text-cyan-400" />
            Real Cuttack Staging Depots ({depots.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {depots.map((d) => (
              <div
                key={d.depot_id}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-sm">{d.name}</span>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">
                    {d.elevation_meters}m DEM
                  </span>
                </div>
                <p className="text-white/45 text-xs font-mono flex items-center gap-1 m-0">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  {d.lat?.toFixed(5)}°N, {d.lon?.toFixed(5)}°E
                </p>
                <p className="text-white/50 text-[11px] m-0">
                  Fleet: {d.available_vehicles.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Active Dispatched Sorties */}
        {missions.length > 0 && (
          <div className="glass rounded-[2rem] p-6 border border-cyan-500/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-orbitron font-bold text-base m-0">
                Dispatched Rescue Sorties ({missions.length})
              </h3>
              <button
                type="button"
                onClick={onNavigateMap}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-semibold cursor-pointer"
              >
                View Routes on Map →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {missions.map((m) => (
                <div
                  key={m.mission_id}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">{m.vehicle_name}</span>
                    <span className="text-emerald-400 font-mono text-xs font-bold">
                      {m.total_victims_evacuated} / {m.vehicle_capacity} pax
                    </span>
                  </div>
                  <p className="text-white/50 text-xs m-0">
                    Origin: {m.depot_name} · {m.total_distance_km} km · ETA {m.total_duration_minutes} min
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {(m.assigned_clusters || []).map((cl) => (
                      <span
                        key={cl.cluster_id}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20"
                      >
                        {cl.cluster_id} ({cl.evacuated_in_trip} pax)
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
