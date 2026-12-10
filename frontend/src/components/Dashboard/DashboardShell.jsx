import React, { useState } from 'react';
import '../../styles/dashboard.css';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronLeft,
  Clock,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Radar,
  Radio,
  Search,
  Shield,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';

const SUBTITLES = {
  dashboard: 'Real-time emergency intelligence overview — Cuttack Mahanadi Basin',
  map: 'Real-time geospatial intelligence, flood inundation & route dispatch',
  triage: '5-criteria TOPSIS prioritization queue & incident response matrix',
  prediction: 'SRTM 30m hydrodynamic breach modeling & sector risk forecasting',
  fleet: 'Multi-depot NDRF rescue fleet clearances & staging depots',
  timeline: 'Chronological telemetry log of detection, triage & dispatch events',
  command: 'Live surveillance mode — radar sweep, UAV YOLO11s feed & com link',
};

const LABELS = {
  dashboard: 'Dashboard',
  map: 'Emergency Map',
  triage: 'TOPSIS Triage',
  prediction: 'Predictions',
  fleet: 'Fleet & Depots',
  timeline: 'Incident Timeline',
  command: 'Command Center',
};

export default function DashboardShell({
  activeTab,
  onSelectTab,
  status,
  triageQueue = [],
  eventsLog = [],
  searchQuery,
  onSearchChange,
  onTriggerDetection,
  isDetecting,
  onReturnHome,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lightMode, setLightMode] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const p1Count = status?.triage_summary?.p1_critical_immediate || 0;
  const activeClusters = (triageQueue || []).filter((c) => !c.is_evacuated).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'map', label: 'Emergency Map', icon: Map },
    {
      id: 'triage',
      label: 'TOPSIS Triage',
      icon: Radio,
      badge: p1Count > 0 ? `${p1Count} P1` : `${activeClusters}`,
      badgeColor: p1Count > 0 ? 'bg-red-600' : 'bg-cyan-600',
    },
    { id: 'prediction', label: 'Predictions', icon: TrendingUp },
    { id: 'fleet', label: 'Fleet & Depots', icon: Users },
    { id: 'timeline', label: 'Incident Timeline', icon: Clock },
    { id: 'command', label: 'Command Center', icon: Shield },
  ];

  const handleNavClick = (id) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  return (
    <div
      className={`resqnet-dash ${
        lightMode ? 'light-mode' : ''
      } flex h-screen bg-[#020817] dash-shell-bg overflow-hidden`}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Collapsible Sidebar (ArchiGajera DashboardLayout) ── */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className={`
          fixed md:relative z-50 h-full flex flex-col flex-shrink-0
          bg-[#0a0f1c] dash-sidebar-bg border-r border-white/5
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          transition-transform md:transition-none duration-300
        `}
        style={{ minWidth: collapsed ? 72 : 240 }}
      >
        {/* Brand Row */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/5">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer border-0 p-0 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-cyber overflow-hidden">
              <img src="/favicon.svg" alt="ResQNet" className="w-6 h-6" />
            </div>
            {!collapsed && (
              <span className="font-orbitron font-bold text-white text-lg truncate tracking-tight">
                ResQNet
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden md:flex w-7 h-7 items-center justify-center rounded-lg hover:bg-white/5 transition-colors text-white/40 hover:text-white flex-shrink-0 border-0 cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            id="btn-collapse-sidebar"
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Systems Online Indicator */}
        {!collapsed && (
          <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400 text-xs font-medium">Systems Online</span>
            </div>
            <span className="text-[10px] font-mono text-white/30">
              {status?.pipeline_telemetry?.osm_road_segments || 0} roads
            </span>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                id={`nav-tab-${item.id}`}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative border cursor-pointer text-left
                  ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25'
                      : 'text-white/50 border-transparent hover:text-white hover:bg-white/5'
                  }
                `}
              >
                <item.icon
                  className={`w-5 h-5 flex-shrink-0 ${
                    active ? 'text-cyan-400' : 'group-hover:text-white'
                  }`}
                />
                {!collapsed && (
                  <span className="text-sm font-medium truncate flex-1">{item.label}</span>
                )}
                {!collapsed && item.badge && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.badgeColor} text-white`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="px-2 py-4 border-t border-white/5 space-y-1">
          <button
            type="button"
            onClick={() => setLightMode((m) => !m)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-white/50 hover:text-white hover:bg-white/5 transition-all border-0 cursor-pointer"
          >
            {lightMode ? (
              <Sun className="w-5 h-5 flex-shrink-0 text-yellow-400" />
            ) : (
              <Moon className="w-5 h-5 flex-shrink-0 text-cyan-400" />
            )}
            {!collapsed && (
              <span className="text-sm">{lightMode ? 'Light Mode' : 'Dark Mode'}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            id="btn-hud-return-home"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-white/50 hover:text-red-400 hover:bg-red-500/5 transition-all border-0 cursor-pointer"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="text-sm">Exit Command</span>}
          </button>
        </div>
      </motion.aside>

      {/* ── Main Content Column ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="flex items-center justify-between px-4 md:px-6 py-3.5 border-b border-white/5 bg-[#020817]/80 dash-topbar-bg backdrop-blur-xl flex-shrink-0 z-30">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/5 text-white/60 border-0 cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-white font-semibold text-base md:text-lg leading-tight truncate">
                {LABELS[activeTab] || 'ResQNet'}
              </h1>
              <p className="text-white/40 text-xs hidden sm:block truncate">
                {SUBTITLES[activeTab] || 'ResQNet Emergency Platform'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
            {/* Search Filter */}
            <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/5 w-48 lg:w-64">
              <Search className="w-4 h-4 text-white/30 flex-shrink-0" />
              <input
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search clusters or roads..."
                className="bg-transparent text-white text-sm outline-none placeholder-white/30 w-full border-0"
              />
            </div>

            {/* Run Vision Scan Button */}
            <button
              type="button"
              onClick={onTriggerDetection}
              disabled={isDetecting}
              id="btn-re-run-detection"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 disabled:opacity-50 border-0 cursor-pointer shadow-cyber transition-all whitespace-nowrap"
            >
              <Radar className={`w-4 h-4 ${isDetecting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {isDetecting ? 'Scanning AI...' : 'Run Vision Scan'}
              </span>
            </button>

            {/* Notifications Drawer Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5 cursor-pointer"
                aria-label="Alerts"
              >
                <Bell className="w-4 h-4 text-white/70" />
                {eventsLog.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] text-white font-bold flex items-center justify-center">
                    {Math.min(9, eventsLog.length)}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {bellOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#0a0f1c] border border-cyan-500/25 shadow-2xl p-3 z-50"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/5">
                      <span className="text-xs font-orbitron font-bold text-white">
                        Live AI Telemetry Alerts
                      </span>
                      <button
                        type="button"
                        onClick={() => setBellOpen(false)}
                        className="text-white/40 hover:text-white border-0 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                      {eventsLog.slice(0, 6).map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs"
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 mb-0.5">
                            <span>{ev.type}</span>
                            <span className="text-white/30">{ev.time}</span>
                          </div>
                          <p className="text-white/80 leading-snug">{ev.title}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Commander Avatar */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
          </div>
        </header>

        {/* Active Tab Viewport */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 overflow-hidden"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
