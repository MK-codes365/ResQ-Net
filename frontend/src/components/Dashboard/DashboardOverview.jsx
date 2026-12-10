import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  MapPin,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function DashboardOverview({
  status,
  triageQueue = [],
  roadGeoJSON,
  missions = [],
  searchQuery = '',
  onNavigateTab,
  onSelectCluster,
  onOpenDroneModal,
  onEvacuateCluster,
  onDispatchFleet,
}) {
  const [tickerIndex, setTickerIndex] = useState(0);
  const [nowText, setNowText] = useState(() => new Date().toLocaleTimeString());

  const activeClusters = useMemo(
    () => triageQueue.filter((c) => !c.is_evacuated),
    [triageQueue]
  );

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return triageQueue;
    return triageQueue.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.cluster_id.toLowerCase().includes(q) ||
        c.triage_level.toLowerCase().includes(q)
    );
  }, [triageQueue, searchQuery]);

  const roadMetrics = useMemo(() => {
    const feats = roadGeoJSON?.features || [];
    let clear = 0;
    let fording = 0;
    let blocked = 0;
    for (let i = 0; i < feats.length; i++) {
      const st = feats[i]?.properties?.status;
      if (st === 'IMPASSABLE') blocked++;
      else if (st === 'FORCED_SLOWDOWN' || st === 'FORDING') fording++;
      else clear++;
    }
    const total = Math.max(1, clear + fording + blocked);
    return {
      total: feats.length,
      clear,
      fording,
      blocked,
      clearPct: Math.round((clear / total) * 100),
    };
  }, [roadGeoJSON]);

  const tickerMessages = useMemo(() => {
    const msgs = [];
    const top = activeClusters[0];
    if (top) {
      msgs.push(
        `PRIORITY #1: ${top.name} — TOPSIS Score ${top.urgency_score}/100 (${top.stranded_count} stranded, +${top.water_depth_meters}m depth)`
      );
    }
    const tele = status?.pipeline_telemetry;
    if (tele) {
      msgs.push(
        `AI PIPELINE: ${tele.validated_sectors || 0} flood sectors verified via SegFormer-B3 + FloodSigLIP · ${tele.uav_detections || 0} YOLO11s person detections localized`
      );
    }
    msgs.push(
      `OSM ROAD NETWORK: ${roadMetrics.clear} clear · ${roadMetrics.fording} fording caution · ${roadMetrics.blocked} submerged impassable`
    );
    if (missions.length > 0) {
      msgs.push(
        `FLEET DISPATCH ACTIVE: ${missions.length} sorties deployed from Cuttack staging depots`
      );
    }
    return msgs;
  }, [activeClusters, status?.pipeline_telemetry, roadMetrics, missions.length]);

  useEffect(() => {
    const t = setInterval(
      () => setTickerIndex((i) => (i + 1) % Math.max(1, tickerMessages.length)),
      4000
    );
    const c = setInterval(() => setNowText(new Date().toLocaleTimeString()), 1000);
    return () => {
      clearInterval(t);
      clearInterval(c);
    };
  }, [tickerMessages.length]);

  const areaData = useMemo(
    () =>
      triageQueue.slice(0, 8).map((c) => ({
        name: c.cluster_id.replace('CLU_', '#'),
        urgency: c.urgency_score,
        depthScaled: Math.round((c.water_depth_meters || 0) * 30),
        victims: c.stranded_count * 8,
      })),
    [triageQueue]
  );

  const barData = useMemo(
    () =>
      triageQueue.slice(0, 6).map((c) => ({
        sector: c.cluster_id.replace('CLU_', 'S'),
        flood: Math.round((c.water_depth_meters || 0) * 40),
        urgency: Math.round(c.urgency_score),
        vuln: Math.round((c.vulnerability_ratio || 0) * 100),
      })),
    [triageQueue]
  );

  const statCards = [
    {
      label: 'Active Alerts',
      value: activeClusters.length,
      icon: AlertTriangle,
      color: 'text-red-500',
      iconBg: 'bg-red-500/20',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
      tab: 'triage',
    },
    {
      label: 'Stranded Victims',
      value: status?.total_stranded_victims ?? 0,
      icon: MapPin,
      color: 'text-amber-500',
      iconBg: 'bg-amber-500/20',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      tab: 'map',
    },
    {
      label: 'Flood Crest Rise',
      value: `+${Number(status?.water_level_rise_meters ?? 1.8).toFixed(1)}`,
      suffix: 'm',
      icon: TrendingUp,
      color: 'text-purple-400',
      iconBg: 'bg-purple-500/20',
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/20',
      tab: 'prediction',
    },
    {
      label: 'Active Sorties',
      value: status?.active_missions_count ?? 0,
      icon: Users,
      color: 'text-cyan-400',
      iconBg: 'bg-cyan-500/20',
      bg: 'bg-cyan-500/10',
      border: 'border-cyan-500/20',
      tab: 'fleet',
    },
    {
      label: 'Evacuated Safe',
      value: status?.total_rescued_victims ?? 0,
      icon: Shield,
      color: 'text-green-400',
      iconBg: 'bg-green-500/20',
      bg: 'bg-green-500/10',
      border: 'border-green-500/20',
      tab: 'timeline',
    },
    {
      label: 'Clear Road Net',
      value: roadMetrics.clearPct,
      suffix: '%',
      icon: Activity,
      color: 'text-teal-400',
      iconBg: 'bg-teal-400/20',
      bg: 'bg-teal-500/10',
      border: 'border-teal-500/20',
      tab: 'map',
    },
  ];

  const getBadgeStyle = (c) => {
    if (c.is_evacuated) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (c.triage_level === 'P1_IMMEDIATE')
      return 'text-red-400 bg-red-500/10 border-red-500/30';
    if (c.triage_level === 'P2_URGENT')
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
  };

  return (
    <div className="page-scroll">
      <div className="p-4 md:p-6 space-y-6 pb-20">
        {/* Welcome Header */}
        <div className="mb-2">
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="text-2xl md:text-3xl font-black text-white font-orbitron tracking-tight">
              Welcome back, <span className="gradient-text-cyber uppercase">Commander</span>
            </h2>
            <p className="text-white/40 text-[10px] uppercase font-bold tracking-[0.28em] mt-1">
              Operational Status: Active — Cuttack Mahanadi Real GIS &amp; YOLO11s Telemetry
            </p>
          </motion.div>
        </div>

        {/* Live Ticker Banner */}
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
          <span className="text-red-400 text-xs font-bold font-mono flex-shrink-0 animate-pulse">
            ● LIVE
          </span>
          <div className="overflow-hidden flex-1">
            <motion.p
              key={tickerIndex}
              initial={{ y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-white/80 text-sm truncate m-0"
            >
              {tickerMessages[tickerIndex % Math.max(1, tickerMessages.length)]}
            </motion.p>
          </div>
          <span className="text-white/30 text-xs font-mono flex-shrink-0">{nowText}</span>
        </div>

        {/* 6 Stat Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map((card, i) => (
            <motion.button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`glass rounded-2xl p-4 border ${card.border} ${card.bg} hover:scale-[1.02] transition-transform cursor-pointer group text-left`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                  <card.icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/60 transition-colors" />
              </div>
              <div className="text-2xl font-bold font-orbitron text-white">
                {card.value}
                {card.suffix ?? ''}
              </div>
              <p className="text-white/50 text-xs mt-1 leading-tight mb-0">{card.label}</p>
            </motion.button>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Emergency / Urgency Area Chart */}
          <div className="lg:col-span-2 glass rounded-[2.5rem] p-6 md:p-8 border border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[100px] -mr-32 -mt-32 pointer-events-none" />
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div>
                <h3 className="text-white font-bold font-orbitron tracking-tight m-0">
                  Cluster Urgency &amp; Flood Exposure
                </h3>
                <p className="text-white/40 text-[10px] uppercase font-bold tracking-widest mt-1 mb-0">
                  TOPSIS Priority Score vs SRTM Inundation across localized clusters
                </p>
              </div>
              <span className="text-[10px] font-black text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-full uppercase tracking-tighter">
                Live Monitor
              </span>
            </div>

            <div className="h-[210px] w-full relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaData}>
                  <defs>
                    <linearGradient id="urgencyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="depthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00FF88" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00FF88" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0a0f1c',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 16,
                      boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                    }}
                    itemStyle={{ fontSize: 12, fontWeight: 700 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="urgency"
                    stroke="#DC2626"
                    fill="url(#urgencyGrad)"
                    strokeWidth={3}
                    name="TOPSIS Urgency"
                  />
                  <Area
                    type="monotone"
                    dataKey="depthScaled"
                    stroke="#00FF88"
                    fill="url(#depthGrad)"
                    strokeWidth={3}
                    name="Flood Index"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Risk Index Bar Chart */}
          <div className="glass rounded-[2.5rem] p-6 md:p-8 border border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[100px] -mr-32 -mt-32 pointer-events-none" />
            <div className="mb-6 relative z-10">
              <h3 className="text-white font-bold font-orbitron tracking-tight m-0">Risk Index</h3>
              <p className="text-white/40 text-[10px] uppercase font-bold tracking-widest mt-1 mb-0">
                Cluster Threat Breakdown
              </p>
            </div>
            <div className="h-[210px] w-full relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <XAxis
                    dataKey="sector"
                    tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0a0f1c',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 16,
                    }}
                  />
                  <Bar dataKey="flood" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Flood Exposure" />
                  <Bar dataKey="urgency" fill="#DC2626" radius={[4, 4, 0, 0]} name="Urgency" />
                  <Bar dataKey="vuln" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Vulnerability %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Field Incidents List (Real Localized Clusters) */}
        <div className="glass rounded-[2.5rem] p-6 md:p-8 border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
          <div className="flex items-center justify-between mb-6 relative z-10">
            <div>
              <h3 className="text-white font-bold font-orbitron text-lg tracking-tight m-0">
                Field Incidents ({filteredQueue.length})
              </h3>
              <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest mt-1 mb-0">
                Active YOLO11s + TOPSIS Localized Survivor Clusters
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('map')}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-cyan-400 text-[10px] font-black tracking-widest hover:bg-white/10 transition-all uppercase cursor-pointer"
            >
              Vector Map →
            </button>
          </div>

          <div className="space-y-3 relative z-10 max-h-[420px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredQueue.map((c, i) => (
              <motion.div
                key={c.cluster_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => {
                  onSelectCluster(c.cluster_id);
                  onNavigateTab('map');
                }}
                className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 md:p-5 rounded-[1.5rem] bg-white/[0.03] border border-white/5 hover:border-cyan-500/30 transition-all group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center font-orbitron font-bold text-sm text-cyan-400 flex-shrink-0 group-hover:scale-105 transition-transform">
                  #{c.rank}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm md:text-base font-bold truncate tracking-tight group-hover:text-cyan-400 transition-colors uppercase m-0">
                    {c.name}
                  </p>
                  <p className="text-white/40 text-xs truncate mt-1 mb-0 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      {c.lat?.toFixed(4)}°, {c.lon?.toFixed(4)}°
                    </span>
                    <span>· {c.stranded_count} stranded</span>
                    <span>· +{c.water_depth_meters}m depth</span>
                    <span>· TOPSIS {c.urgency_score}</span>
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span
                    className={`text-[10px] font-black px-3 py-1 rounded-full border tracking-tight ${getBadgeStyle(
                      c
                    )}`}
                  >
                    {c.is_evacuated ? 'EVACUATED' : c.triage_level.replace('_', ' ')}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenDroneModal(c.cluster_id)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/25 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Vision
                  </button>

                  {!c.is_evacuated && (
                    <button
                      type="button"
                      onClick={() => onEvacuateCluster(c.cluster_id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Evacuate
                    </button>
                  )}

                  <span className="flex items-center gap-1 text-white/30 text-[10px] font-bold ml-1">
                    <Clock className="w-3 h-3" />
                    {c.isolation_hours}h
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 4 Bottom Quick Action Gradient Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
          <button
            type="button"
            onClick={onDispatchFleet}
            className="glass p-6 rounded-[2rem] border border-red-500/20 bg-gradient-to-br from-red-600/20 to-red-900/20 hover:border-red-400/50 transition-all text-center cursor-pointer shadow-xl"
          >
            <div className="text-3xl mb-2">🚤</div>
            <p className="text-white text-xs font-black uppercase tracking-widest m-0">
              Dispatch Rescue Fleet
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('map')}
            className="glass p-6 rounded-[2rem] border border-cyan-500/20 bg-gradient-to-br from-cyan-600/20 to-blue-900/20 hover:border-cyan-400/50 transition-all text-center cursor-pointer shadow-xl"
          >
            <div className="text-3xl mb-2">🗺️</div>
            <p className="text-white text-xs font-black uppercase tracking-widest m-0">
              Emergency Map
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('prediction')}
            className="glass p-6 rounded-[2rem] border border-emerald-500/20 bg-gradient-to-br from-green-600/20 to-teal-900/20 hover:border-emerald-400/50 transition-all text-center cursor-pointer shadow-xl"
          >
            <div className="text-3xl mb-2">🌊</div>
            <p className="text-white text-xs font-black uppercase tracking-widest m-0">
              Flood Predictions
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('command')}
            className="glass p-6 rounded-[2rem] border border-purple-500/20 bg-gradient-to-br from-purple-600/20 to-indigo-900/20 hover:border-purple-400/50 transition-all text-center cursor-pointer shadow-xl"
          >
            <div className="text-3xl mb-2">🛡️</div>
            <p className="text-white text-xs font-black uppercase tracking-widest m-0">
              Command Center
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
