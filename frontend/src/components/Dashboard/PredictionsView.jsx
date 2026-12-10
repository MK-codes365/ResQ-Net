import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, RefreshCw, TrendingUp } from 'lucide-react';
import {
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PRESETS = [0.0, 0.8, 1.8, 2.5];

export default function PredictionsView({
  status,
  triageQueue = [],
  roadGeoJSON,
  floodGeoJSON,
  onSimulateWaterRise,
}) {
  const [draftRise, setDraftRise] = useState(null);
  const [applying, setApplying] = useState(false);
  const sliderVal = draftRise ?? status?.water_level_rise_meters ?? 1.8;

  const stats = useMemo(() => {
    const roadFeats = roadGeoJSON?.features || [];
    let clear = 0;
    let fording = 0;
    let blocked = 0;
    for (let i = 0; i < roadFeats.length; i++) {
      const st = roadFeats[i]?.properties?.status;
      if (st === 'IMPASSABLE') blocked++;
      else if (st === 'FORCED_SLOWDOWN' || st === 'FORDING') fording++;
      else clear++;
    }
    const rTotal = Math.max(1, clear + fording + blocked);

    const bldgs = (floodGeoJSON?.features || []).filter(
      (f) => f?.properties?.type === 'building_footprint'
    );
    const floodedBldgs = bldgs.filter((b) => b.properties.is_flooded).length;
    const bTotal = Math.max(1, bldgs.length);

    const maxDepth = triageQueue.reduce(
      (acc, c) => Math.max(acc, Number(c.water_depth_meters || 0)),
      0
    );

    return {
      clearPct: Math.round((clear / rTotal) * 100),
      clearCount: clear,
      fordingPct: Math.round((fording / rTotal) * 100),
      fordingCount: fording,
      blockedPct: Math.round((blocked / rTotal) * 100),
      blockedCount: blocked,
      floodedBldgPct: Math.round((floodedBldgs / bTotal) * 100),
      floodedBldgs,
      totalBldgs: bldgs.length,
      maxDepth,
      landmarks: bldgs,
    };
  }, [roadGeoJSON, floodGeoJSON, triageQueue]);

  const radarData = useMemo(() => {
    const active = triageQueue.filter((c) => !c.is_evacuated);
    const n = Math.max(1, active.length);
    const avgDepth =
      active.reduce((a, c) => a + Math.min(100, (c.water_depth_meters || 0) * 40), 0) / n;
    const avgVuln =
      active.reduce((a, c) => a + Math.min(100, (c.vulnerability_ratio || 0) * 100), 0) / n;
    const avgStranded =
      active.reduce((a, c) => a + Math.min(100, (c.stranded_count || 0) * 12), 0) / n;
    const avgIso =
      active.reduce((a, c) => a + Math.min(100, (c.isolation_hours || 0) * 14), 0) / n;
    const avgUrg = active.reduce((a, c) => a + Number(c.urgency_score || 0), 0) / n;

    return [
      { subject: 'Submersion', value: Math.round(avgDepth) },
      { subject: 'Vulnerability', value: Math.round(avgVuln) },
      { subject: 'Stranded', value: Math.round(avgStranded) },
      { subject: 'Isolation', value: Math.round(avgIso) },
      { subject: 'TOPSIS Score', value: Math.round(avgUrg) },
    ];
  }, [triageQueue]);

  const trendData = useMemo(
    () =>
      triageQueue.slice(0, 8).map((c) => ({
        id: c.cluster_id.replace('CLU_', '#'),
        depthCm: Math.round((c.water_depth_meters || 0) * 100),
        urgency: Math.round(c.urgency_score || 0),
        isolation: Math.round((c.isolation_hours || 0) * 10),
      })),
    [triageQueue]
  );

  const riskCards = [
    { label: 'Clear Roads', val: `${stats.clearPct}%`, sub: `${stats.clearCount} edges`, color: '#00FF88', pct: stats.clearPct },
    { label: 'Fording Drag', val: `${stats.fordingPct}%`, sub: `${stats.fordingCount} edges`, color: '#f59e0b', pct: stats.fordingPct },
    { label: 'Blocked Roads', val: `${stats.blockedPct}%`, sub: `${stats.blockedCount} edges`, color: '#DC2626', pct: stats.blockedPct },
    { label: 'Landmarks Flooded', val: `${stats.floodedBldgPct}%`, sub: `${stats.floodedBldgs}/${stats.totalBldgs} sites`, color: '#0ea5e9', pct: stats.floodedBldgPct },
    { label: 'Peak Cluster Depth', val: `${stats.maxDepth.toFixed(2)}m`, sub: 'SRTM 30m grid', color: '#8B5CF6', pct: Math.min(100, Math.round(stats.maxDepth * 35)) },
  ];

  const handleApply = async (val) => {
    setApplying(true);
    setDraftRise(null);
    await onSimulateWaterRise(val);
    setApplying(false);
  };

  return (
    <div className="page-scroll">
      <div className="p-4 md:p-6 space-y-6 pb-20">
        {/* Top Interactive Flood Crest Bar */}
        <div className="glass rounded-2xl p-5 border border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-white font-orbitron font-bold text-lg m-0 flex items-center gap-2">
              <Droplets className="w-5 h-5 text-cyan-400" />
              SRTM Hydrodynamic Breach Model
            </h2>
            <p className="text-white/45 text-xs mt-1 mb-0">
              Datum: {Number(status?.base_river_level_m ?? 25.0).toFixed(1)}m riverbed · Active Flood Crest:{' '}
              <b className="text-cyan-400">
                {(Number(status?.base_river_level_m ?? 25.0) + Number(sliderVal)).toFixed(2)}m
              </b>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-44">
              <input
                type="range"
                min="0"
                max="4"
                step="0.1"
                value={sliderVal}
                onChange={(e) => setDraftRise(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
            <span className="font-mono text-sm font-bold text-cyan-400 w-16">
              +{Number(sliderVal).toFixed(2)}m
            </span>
            <div className="flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleApply(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                    Math.abs(Number(sliderVal) - p) < 0.05
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  +{p}m
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleApply(parseFloat(sliderVal))}
              disabled={applying}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold cursor-pointer border-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${applying ? 'animate-spin' : ''}`} />
              Apply Crest
            </button>
          </div>
        </div>

        {/* 5 Risk Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {riskCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-2xl p-4 border transition-all"
              style={{ borderColor: `${card.color}25` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/50 text-xs">{card.label}</span>
                <TrendingUp className="w-4 h-4" style={{ color: card.color }} />
              </div>
              <div className="text-2xl font-bold font-orbitron mb-1" style={{ color: card.color }}>
                {card.val}
              </div>
              <p className="text-white/40 text-[11px] mb-3">{card.sub}</p>
              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${card.pct}%`, background: card.color }}
                />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass rounded-2xl p-5 border border-white/5">
            <h3 className="text-white font-semibold mb-4 m-0">Cluster Inundation vs Urgency</h3>
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={trendData}>
                <XAxis dataKey="id" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: '#1E293B',
                    border: '1px solid rgba(0,212,255,0.2)',
                    borderRadius: 10,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="depthCm"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  name="Water Depth (cm)"
                />
                <Line
                  type="monotone"
                  dataKey="urgency"
                  stroke="#DC2626"
                  strokeWidth={2}
                  name="TOPSIS Urgency"
                />
                <Line
                  type="monotone"
                  dataKey="isolation"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  name="Isolation x10h"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="glass rounded-2xl p-5 border border-white/5">
            <h3 className="text-white font-semibold mb-4 m-0">TOPSIS Criteria Radar</h3>
            <ResponsiveContainer width="100%" height={210}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
                />
                <Radar
                  name="Profile"
                  dataKey="value"
                  stroke="#00D4FF"
                  fill="#00D4FF"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real OSM Cuttack Landmarks Submersion Chips */}
        <div className="glass rounded-2xl p-5 border border-white/5">
          <h3 className="text-white font-semibold mb-4 m-0">
            Cuttack OSM Landmarks ({stats.landmarks.length} Tracked)
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {stats.landmarks.map((f, i) => {
              const p = f.properties;
              const color = p.is_flooded ? '#DC2626' : '#00FF88';
              return (
                <div
                  key={p.id || i}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border text-xs"
                  style={{ borderColor: `${color}30`, background: `${color}08` }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: color }}
                  />
                  <span className="text-white/80 font-medium">{p.name}</span>
                  <span className="font-mono font-bold" style={{ color }}>
                    {p.is_flooded ? `+${p.water_depth_meters}m` : `${p.elevation_meters}m Dry`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
