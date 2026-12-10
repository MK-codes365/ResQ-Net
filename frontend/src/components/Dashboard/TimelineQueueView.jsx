import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Crosshair } from 'lucide-react';

export default function TimelineQueueView({
  clusters = [],
  eventsLog = [],
  onSelectCluster,
  onOpenDroneModal,
  onEvacuateCluster,
  onNavigateMap,
}) {
  const [filterMode, setFilterMode] = useState('ALL');

  const counts = useMemo(() => {
    let p1 = 0;
    let p2 = 0;
    let p3 = 0;
    let evac = 0;
    clusters.forEach((c) => {
      if (c.is_evacuated) evac++;
      else if (c.triage_level === 'P1_IMMEDIATE') p1++;
      else if (c.triage_level === 'P2_URGENT') p2++;
      else p3++;
    });
    return { p1, p2, p3, evac };
  }, [clusters]);

  const filtered = useMemo(() => {
    if (filterMode === 'ALL') return clusters;
    if (filterMode === 'EVACUATED') return clusters.filter((c) => c.is_evacuated);
    const map = { P1: 'P1_IMMEDIATE', P2: 'P2_URGENT', P3: 'P3_DELAYED' };
    return clusters.filter((c) => c.triage_level === map[filterMode] && !c.is_evacuated);
  }, [clusters, filterMode]);

  return (
    <div className="page-scroll">
      <div className="p-4 md:p-6 space-y-6 pb-20">
        {/* TOPSIS Priority Queue Glass Table */}
        <div className="glass rounded-[2rem] p-6 border border-white/5 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-white font-orbitron font-bold text-lg m-0">
                TOPSIS Priority Queue Matrix
              </h2>
              <p className="text-white/40 text-xs mt-1 mb-0">
                Indexed Max-Heap ranking across 5 humanitarian urgency criteria
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'ALL', label: `All (${clusters.length})` },
                { key: 'P1', label: `P1 Critical (${counts.p1})` },
                { key: 'P2', label: `P2 Urgent (${counts.p2})` },
                { key: 'P3', label: `P3 Delayed (${counts.p3})` },
                { key: 'EVACUATED', label: `Evacuated (${counts.evac})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterMode(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                    filterMode === tab.key
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-white/5 text-white/50 border-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-white/40 font-mono uppercase text-[10px]">
                  <th className="py-3 px-3">Rank</th>
                  <th className="py-3 px-3">Landmark</th>
                  <th className="py-3 px-3">Coords</th>
                  <th className="py-3 px-3">Tier</th>
                  <th className="py-3 px-3">Urgency</th>
                  <th className="py-3 px-3">Stranded</th>
                  <th className="py-3 px-3">Depth</th>
                  <th className="py-3 px-3">Access</th>
                  <th className="py-3 px-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const badgeStyle = c.is_evacuated
                    ? 'text-slate-300 bg-slate-500/15 border-slate-500/30'
                    : c.triage_level === 'P1_IMMEDIATE'
                    ? 'text-red-400 bg-red-500/15 border-red-500/30'
                    : c.triage_level === 'P2_URGENT'
                    ? 'text-amber-400 bg-amber-500/15 border-amber-500/30'
                    : 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';

                  return (
                    <tr
                      key={c.cluster_id}
                      className="border-b border-white/5 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-cyan-400">#{c.rank}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCluster(c.cluster_id);
                            onNavigateMap?.();
                          }}
                          className="text-white font-semibold hover:text-cyan-400 border-0 p-0 text-left cursor-pointer"
                        >
                          {c.name}
                        </button>
                      </td>
                      <td className="py-3 px-3 font-mono text-white/50">
                        {c.lat?.toFixed(4)}°, {c.lon?.toFixed(4)}°
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeStyle}`}
                        >
                          {c.is_evacuated ? 'EVACUATED' : c.triage_level.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-white">
                        {c.urgency_score} / 100
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-amber-400">
                        {c.stranded_count}
                      </td>
                      <td className="py-3 px-3 font-mono text-cyan-400">+{c.water_depth_meters}m</td>
                      <td className="py-3 px-3 font-mono text-white/60">
                        {Math.round(c.access_distance_meters || 0)}m
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenDroneModal(c.cluster_id)}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer hover:bg-cyan-500/25"
                          >
                            <Crosshair className="w-3 h-3" /> Vision
                          </button>
                          {!c.is_evacuated && (
                            <button
                              type="button"
                              onClick={() => onEvacuateCluster(c.cluster_id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer hover:bg-emerald-500/25"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Evacuate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Chronological Incident Timeline (ArchiGajera TimelinePageClient style) */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-white font-bold font-orbitron text-lg tracking-tight m-0">
                Chronological Operations Log
              </h3>
              <p className="text-white/40 text-[10px] uppercase font-bold tracking-widest mt-0.5 mb-0">
                Verified AI &amp; Dispatch Event Stream
              </p>
            </div>
          </div>

          <div className="relative pl-8 md:pl-10 space-y-6">
            <div className="absolute left-[15px] md:left-[19px] top-3 bottom-3 w-px bg-gradient-to-b from-cyan-500/50 via-purple-500/50 to-emerald-500/50 opacity-35" />

            {eventsLog.map((ev, i) => {
              const dotColor =
                ev.type === 'CRITICAL'
                  ? 'bg-red-500'
                  : ev.type === 'DISPATCH'
                  ? 'bg-cyan-400'
                  : 'bg-emerald-400';

              return (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="relative"
                >
                  <div
                    className={`absolute -left-[25px] md:-left-[29px] top-5 w-4 h-4 rounded-full border-4 border-[#020817] z-10 ${dotColor}`}
                  />
                  <div className="glass rounded-[1.5rem] p-5 border border-white/5 hover:border-cyan-500/20 transition-all">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-white font-bold text-sm">{ev.title}</span>
                      <span className="font-mono text-[10px] text-white/40 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                        {ev.time}
                      </span>
                    </div>
                    <p className="text-white/50 text-xs m-0">{ev.detail}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
