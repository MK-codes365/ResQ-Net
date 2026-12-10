import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { fetchDroneFrame } from '../../services/api';

const FEED_COLORS = {
  CRITICAL: 'text-red-400 bg-red-500/15',
  DISPATCH: 'text-cyan-400 bg-cyan-500/15',
  UPDATE: 'text-emerald-400 bg-emerald-500/15',
  INCOMING: 'text-amber-400 bg-amber-500/15',
};

export default function CommandCenterView({
  status,
  triageQueue = [],
  eventsLog = [],
  onDispatchFleet,
  isDispatching,
}) {
  const [timeStr, setTimeStr] = useState(() => new Date().toLocaleTimeString('en-GB'));
  const [selectedClusterIdx, setSelectedClusterIdx] = useState(0);
  const [droneFrame, setDroneFrame] = useState(null);
  const radarCanvasRef = useRef(null);
  const droneCanvasRef = useRef(null);

  const activeClusters = useMemo(
    () => triageQueue.filter((c) => !c.is_evacuated),
    [triageQueue]
  );
  const displayCluster =
    activeClusters[selectedClusterIdx % Math.max(1, activeClusters.length)] || triageQueue[0];

  // Fetch real YOLO11s annotated frame for displayed cluster
  useEffect(() => {
    if (!displayCluster?.cluster_id) return;
    let alive = true;
    fetchDroneFrame(displayCluster.cluster_id)
      .then((res) => {
        if (alive) setDroneFrame(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [displayCluster?.cluster_id]);

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setTimeStr(new Date().toLocaleTimeString('en-GB')), 1000);
    return () => clearInterval(id);
  }, []);

  // Plot real TOPSIS clusters as polar blips around Cuttack city center
  const blips = useMemo(() => {
    const cLat = 20.468;
    const cLon = 85.876;
    return activeClusters.slice(0, 6).map((c) => {
      const dy = c.lat - cLat;
      const dx = c.lon - cLon;
      const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const dist = Math.min(0.85, Math.max(0.25, Math.hypot(dx, dy) * 35));
      const color =
        c.triage_level === 'P1_IMMEDIATE'
          ? '#DC2626'
          : c.triage_level === 'P2_URGENT'
          ? '#f59e0b'
          : '#00D4FF';
      return {
        id: c.cluster_id,
        angle,
        dist,
        color,
        label: `${c.cluster_id} · ${c.name.slice(0, 18)}`,
      };
    });
  }, [activeClusters]);

  // Radar Sweep Animation (matches ArchiGajera CommandCenterClient)
  useEffect(() => {
    const canvas = radarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 8;
    let angle = 0;
    let animId = 0;

    const draw = () => {
      angle = (angle + 1.2) % 360;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#040c18';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (i / 4), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0,212,255,${i === 4 ? 0.25 : 0.12})`;
        ctx.lineWidth = i === 4 ? 1.5 : 0.8;
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(0,212,255,0.15)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();

      const rad = (angle * Math.PI) / 180;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rad);
      const g = ctx.createLinearGradient(0, 0, r, 0);
      g.addColorStop(0, 'rgba(0,212,255,0)');
      g.addColorStop(0.6, 'rgba(0,212,255,0.15)');
      g.addColorStop(1, 'rgba(0,212,255,0.35)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -Math.PI / 6, 0);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.strokeStyle = 'rgba(0,212,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      blips.forEach((b) => {
        const ba = (b.angle * Math.PI) / 180;
        const bx = cx + Math.cos(ba) * r * b.dist;
        const by = cy + Math.sin(ba) * r * b.dist;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#00D4FF';
      ctx.fill();

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [blips]);

  // Drone Canvas HUD Overlay using REAL cluster telemetry
  useEffect(() => {
    const canvas = droneCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,212,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 40, h / 2);
      ctx.lineTo(w / 2 - 10, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 + 40, h / 2);
      ctx.lineTo(w / 2 + 10, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - 40);
      ctx.lineTo(w / 2, h / 2 - 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 + 40);
      ctx.lineTo(w / 2, h / 2 + 10);
      ctx.stroke();

      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillStyle = '#00D4FF';
      ctx.fillText(`ALT: ${Number(droneFrame?.altitude_m || 75).toFixed(1)}m AGL`, 16, 26);
      ctx.fillText(`DETS: ${droneFrame?.detections_count ?? 0} PERSONS`, 16, 40);

      ctx.fillStyle = '#00FF88';
      ctx.fillText(
        `MAX CONF: ${Number(droneFrame?.max_confidence || 0).toFixed(3)}`,
        w - 140,
        26
      );
      if (displayCluster) {
        ctx.fillText(
          `${displayCluster.lat?.toFixed(4)}N ${displayCluster.lon?.toFixed(4)}E`,
          w - 140,
          40
        );
      }

      const scanY = (frame * 3) % h;
      ctx.fillStyle = 'rgba(0, 212, 255, 0.08)';
      ctx.fillRect(0, scanY, w, 1);
      frame++;
    };

    const id = setInterval(draw, 100);
    return () => clearInterval(id);
  }, [droneFrame, displayCluster]);

  const fleetChannels = (status?.vehicle_fleet_specs || []).slice(0, 3);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#020817] CommandCenter_Grid">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between px-6 py-2 border-b border-cyan-500/10 bg-[#020817]/80 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-6 font-mono text-xs">
          <span className="text-cyan-400 font-bold">
            SYS_STATUS: <span className="text-green-400">ONLINE</span>
          </span>
          <span className="text-white/40 hidden sm:inline">
            SECTORS: <span className="text-cyan-400">{status?.pipeline_telemetry?.validated_sectors ?? 0}</span>
          </span>
          <span className="text-white/40 hidden md:inline">
            YOLO11S_DETS: <span className="text-cyan-400">{status?.pipeline_telemetry?.uav_detections ?? 0}</span>
          </span>
        </div>
        <div className="font-mono text-cyan-400 text-sm font-bold">{timeStr} IST</div>
        <div className="flex items-center gap-4 font-mono text-xs text-white/40">
          <span className="hidden sm:inline">CUTTACK 20.47N 85.88E</span>
          <span className="text-green-400 animate-pulse">● LIVE</span>
        </div>
      </div>

      {/* Main 12-Col Command Center Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-2 gap-4 p-4 overflow-y-auto lg:overflow-hidden min-h-0 custom-scrollbar">
        {/* Left Radar Panel */}
        <div className="lg:col-span-4 lg:row-span-2 glass rounded-2xl border border-cyan-500/15 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2 flex-shrink-0">
            <span className="font-mono text-xs text-cyan-400 font-bold tracking-widest">
              RADAR_SWEEP
            </span>
            <span className="font-mono text-[10px] text-white/40">CUTTACK BASIN</span>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-[220px]">
            <canvas ref={radarCanvasRef} width={250} height={250} className="rounded-full" />
          </div>

          <div className="mt-3 space-y-1.5 flex-shrink-0 border-t border-cyan-500/10 pt-3">
            <div className="flex justify-between font-mono text-xs">
              <span className="text-cyan-400/70">LOCALIZED CLUSTERS</span>
              <span className="text-red-400 font-bold">{activeClusters.length} ACTIVE</span>
            </div>
            <div className="flex justify-between font-mono text-xs">
              <span className="text-cyan-400/70">STRANDED VICTIMS</span>
              <span className="text-amber-400 font-bold">{status?.total_stranded_victims ?? 0} PAX</span>
            </div>
          </div>

          <div className="mt-3 space-y-1 flex-shrink-0">
            {blips.slice(0, 4).map((b) => (
              <div key={b.id} className="flex items-center gap-2 font-mono text-[10px]">
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: b.color }}
                />
                <span className="text-white/55 truncate">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center-Top Live Annotated UAV Feed */}
        <div className="lg:col-span-5 glass rounded-2xl border border-cyan-500/15 flex flex-col overflow-hidden min-h-[220px]">
          <div className="flex items-center justify-between px-4 py-2 border-b border-cyan-500/10 flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-mono text-xs text-green-400 font-bold">
                UAV_{displayCluster?.cluster_id || '01'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedClusterIdx((i) => i + 1)}
              className="font-mono text-[10px] text-cyan-400 hover:text-white bg-white/5 px-2 py-0.5 rounded border border-white/10 cursor-pointer"
            >
              Next Feed →
            </button>
          </div>
          <div className="flex-1 relative bg-black overflow-hidden">
            {droneFrame?.image_base64 && (
              <img
                src={droneFrame.image_base64}
                alt="Live UAV Detection"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <canvas
              ref={droneCanvasRef}
              width={520}
              height={240}
              className="w-full h-full object-cover relative z-10 pointer-events-none"
            />
          </div>
        </div>

        {/* Right-Top Critical Incidents */}
        <div className="lg:col-span-3 glass rounded-2xl border border-red-500/20 bg-red-500/[0.03] flex flex-col p-4 overflow-hidden">
          <div className="flex items-center gap-2 mb-3 flex-shrink-0">
            <span className="text-red-400 font-mono text-xs font-bold">⚡ CRITICAL CLUSTERS</span>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto custom-scrollbar pr-1">
            {activeClusters.slice(0, 6).map((c) => {
              const isP1 = c.triage_level === 'P1_IMMEDIATE';
              return (
                <div
                  key={c.cluster_id}
                  onClick={() =>
                    setSelectedClusterIdx(
                      Math.max(0, activeClusters.findIndex((x) => x.cluster_id === c.cluster_id))
                    )
                  }
                  className={`border-l-2 pl-3 py-1.5 cursor-pointer ${
                    isP1
                      ? 'border-red-500 bg-red-500/10'
                      : 'border-amber-500 bg-amber-500/10'
                  }`}
                >
                  <p className="text-white text-xs font-bold leading-tight truncate uppercase m-0">
                    {c.name}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[9px] font-mono text-white/50">
                    <span className={isP1 ? 'text-red-400' : 'text-amber-400'}>
                      {c.triage_level.replace('_', ' ')}
                    </span>
                    <span>• {c.stranded_count} PAX</span>
                    <span>• {c.urgency_score}</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isP1 ? 'bg-red-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min(100, c.urgency_score)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center-Bottom COM LINK Live Feed */}
        <div className="lg:col-span-5 glass rounded-2xl border border-cyan-500/15 flex flex-col overflow-hidden p-4">
          <div className="flex items-center gap-2 mb-2.5 flex-shrink-0">
            <span className="text-white/50 font-mono text-xs">&gt;_</span>
            <span className="font-mono text-xs text-cyan-400 font-bold">COM_LINK::TELEMETRY</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 font-mono text-xs custom-scrollbar">
            <AnimatePresence>
              {eventsLog.slice(0, 12).map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2.5 py-1.5 border-b border-white/5"
                >
                  <span className="text-white/30 flex-shrink-0 text-[10px]">[{item.time}]</span>
                  <span
                    className={`flex-shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      FEED_COLORS[item.type] || 'text-cyan-400 bg-cyan-500/15'
                    }`}
                  >
                    {item.type}
                  </span>
                  <span className="text-white/75 text-[10px] leading-relaxed">{item.title}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Right-Bottom Fleet Channels & AI Dispatch */}
        <div className="lg:col-span-3 glass rounded-2xl border border-amber-500/15 bg-amber-500/[0.03] flex flex-col p-4 overflow-hidden">
          <div className="flex items-center gap-2 mb-3 flex-shrink-0">
            <span className="w-2 h-2 rounded-sm bg-amber-400 flex-shrink-0" />
            <span className="text-amber-400 font-mono text-xs font-bold">
              FLEET CHANNELS &amp; DISPATCH
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {fleetChannels.map((v) => {
              const fillPct = Math.min(100, Math.round((v.capacity / 25) * 100));
              return (
                <div key={v.type} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-white/75 truncate">{v.name}</span>
                    <span className="text-cyan-400 font-bold">{v.max_clearance_m}m</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-400"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onDispatchFleet}
            disabled={isDispatching}
            className="mt-3 w-full py-2.5 rounded-xl font-mono text-xs font-bold text-white transition-all hover:opacity-90 flex-shrink-0 bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 border border-cyan-500/40 cursor-pointer disabled:opacity-50"
          >
            &gt; {isDispatching ? 'SOLVING_CVRPTW...' : 'RUN_AI_DISPATCH_PROTOCOL'}
          </button>
        </div>
      </div>
    </div>
  );
}
