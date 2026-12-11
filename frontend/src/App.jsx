import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import LandingPage from './components/Landing/LandingPage';

const DashboardShell = lazy(() => import('./components/Dashboard/DashboardShell'));
const DashboardOverview = lazy(() => import('./components/Dashboard/DashboardOverview'));
const EmergencyMapView = lazy(() => import('./components/Dashboard/EmergencyMapView'));
const CommandCenterView = lazy(() => import('./components/Dashboard/CommandCenterView'));
const PredictionsView = lazy(() => import('./components/Dashboard/PredictionsView'));
const TimelineQueueView = lazy(() => import('./components/Dashboard/TimelineQueueView'));
const FleetDepotsView = lazy(() => import('./components/Dashboard/FleetDepotsView'));
const DroneVisionModal = lazy(() => import('./components/DroneVisionModal'));

const DASHBOARD_FALLBACK = (
  <div
    style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#020817',
      color: '#00d2ff',
      fontFamily: 'monospace',
      fontSize: '0.9rem',
      letterSpacing: '0.1em',
    }}
  >
    INITIALIZING TACTICAL COMMAND DECK...
  </div>
);

import {
  API_BASE,
  dispatchFleet,
  evacuateCluster,
  fetchFloodZonesGeoJSON,
  fetchMissionStatus,
  fetchRoadNetwork,
  fetchTriageQueue,
  runDualModalityDetection,
  simulateWaterRise,
} from './services/api';

function makeEvent(type, title, detail) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: new Date().toLocaleTimeString('en-GB'),
    type,
    title,
    detail,
  };
}

export default function App() {
  const [viewMode, setViewMode] = useState(() =>
    window.location.hash === '#dashboard' ? 'dashboard' : 'landing'
  );
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [status, setStatus] = useState(null);
  const [triageQueue, setTriageQueue] = useState([]);
  const [roadGeoJSON, setRoadGeoJSON] = useState(null);
  const [floodGeoJSON, setFloodGeoJSON] = useState(null);
  const [missions, setMissions] = useState([]);
  const [eventsLog, setEventsLog] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('high_clearance_4x4');
  const [selectedClusterId, setSelectedClusterId] = useState(null);
  const [inspectingClusterId, setInspectingClusterId] = useState(null);

  const [isDetecting, setIsDetecting] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [notification, setNotification] = useState(null);

  const selectedVehicleRef = useRef(selectedVehicle);
  const hasLoadedRef = useRef(false);
  const hasSeededLogRef = useRef(false);
  const toastTimerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const retryCountRef = useRef(0);
  const loadMissionDataRef = useRef(null);

  useEffect(() => {
    loadMissionDataRef.current = loadMissionData;
  }, [loadMissionData]);

  useEffect(() => {
    selectedVehicleRef.current = selectedVehicle;
  }, [selectedVehicle]);

  useEffect(() => {
    loadMissionDataRef.current = loadMissionData;
  }, [loadMissionData]);

  useEffect(() => {
    const onHashChange = () => {
      setViewMode(window.location.hash === '#dashboard' ? 'dashboard' : 'landing');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    setNotification({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setNotification(null), 4200);
  }, []);

  const switchView = useCallback((mode) => {
    setViewMode(mode);
    window.location.hash = mode === 'dashboard' ? '#dashboard' : '#landing';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLaunchDashboard = useCallback(() => switchView('dashboard'), [switchView]);
  const handleReturnHome = useCallback(() => switchView('landing'), [switchView]);
  const handleSelectCluster = useCallback((id) => setSelectedClusterId(id), []);
  const handleOpenDroneModal = useCallback((id) => setInspectingClusterId(id), []);
  const handleCloseDroneModal = useCallback(() => setInspectingClusterId(null), []);

  const loadMissionData = useCallback(
    async (vehicle = selectedVehicleRef.current) => {
      try {
        const [statusRes, queueRes, roadRes, floodRes] = await Promise.all([
          fetchMissionStatus(),
          fetchTriageQueue(),
          fetchRoadNetwork(vehicle),
          fetchFloodZonesGeoJSON(),
        ]);
        setStatus(statusRes);
        setTriageQueue(queueRes);
        setRoadGeoJSON(roadRes);
        setFloodGeoJSON(floodRes);
        retryCountRef.current = 0;
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }

        if (!hasSeededLogRef.current) {
          hasSeededLogRef.current = true;
          const pt = statusRes?.pipeline_telemetry || {};
          const top = statusRes?.top_priority_target;
          const initialEvents = [
            makeEvent(
              'UPDATE',
              `AI Vision Initialized: ${pt.validated_sectors || 0} sectors · ${pt.uav_detections || 0} YOLO11s detections`,
              `Localized ${pt.localized_clusters || 0} survivor clusters across ${pt.osm_road_segments || 0} OpenStreetMap road edges.`
            ),
          ];
          if (top) {
            initialEvents.unshift(
              makeEvent(
                'CRITICAL',
                `Priority Target #1: ${top.name} (Score ${top.urgency_score})`,
                `${top.stranded_count} stranded persons at +${top.water_depth_meters}m SRTM flood depth.`
              )
            );
          }
          setEventsLog(initialEvents);
        }
      } catch (err) {
        console.warn('FastAPI backend connection error:', err);
        if (!hasSeededLogRef.current && retryCountRef.current < 8) {
          retryCountRef.current += 1;
          showToast(`Waking ResQ-Net backend (${retryCountRef.current}/8)...`, 'info');
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            void loadMissionDataRef.current?.(selectedVehicleRef.current);
          }, 5000);
        } else {
          showToast(`Unable to reach ResQ-Net backend at ${API_BASE}`, 'error');
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadMissionDataRef.current = loadMissionData;
  }, [loadMissionData]);

  useEffect(() => {
    if (viewMode === 'dashboard' && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      void loadMissionData(selectedVehicleRef.current);
    }
  }, [viewMode, loadMissionData]);

  const handleVehicleChange = useCallback(
    async (vehicleType) => {
      setSelectedVehicle(vehicleType);
      try {
        const newRoads = await fetchRoadNetwork(vehicleType);
        setRoadGeoJSON(newRoads);
        setEventsLog((prev) =>
          [
            makeEvent('UPDATE', `Road graph pruned for ${vehicleType}`, 'Recalculated traversable corridors.'),
            ...prev,
          ].slice(0, 30)
        );
        showToast(`Road impedance updated for ${vehicleType}.`);
      } catch {
        showToast('Error updating vehicle road impedance', 'error');
      }
    },
    [showToast]
  );

  const handleSimulateWaterRise = useCallback(
    async (waterLevelRiseM) => {
      try {
        showToast(`Simulating crest delta +${Number(waterLevelRiseM).toFixed(1)}m...`);
        await simulateWaterRise(waterLevelRiseM);
        await loadMissionData(selectedVehicleRef.current);
        setEventsLog((prev) =>
          [
            makeEvent(
              'INCOMING',
              `Flood crest adjusted to +${Number(waterLevelRiseM).toFixed(2)}m`,
              'Re-evaluated SRTM surface depth, road edges, and TOPSIS triage ranks.'
            ),
            ...prev,
          ].slice(0, 30)
        );
        showToast('Water level updated. TOPSIS triage recalculated.', 'success');
      } catch (err) {
        showToast(`Simulation failed: ${err.message}`, 'error');
      }
    },
    [loadMissionData, showToast]
  );

  const handleDispatchFleet = useCallback(async () => {
    setIsDispatching(true);
    try {
      showToast('Solving Multi-Depot CVRPTW fleet dispatch...');
      const res = await dispatchFleet(4);
      setMissions(res.missions || []);
      await loadMissionData(selectedVehicleRef.current);
      setEventsLog((prev) =>
        [
          makeEvent(
            'DISPATCH',
            `Dispatched ${res.missions_count} multi-depot rescue sorties`,
            'Dynamic A* paths assigned across Amphibious Boats, 4x4 Trucks, and NDRF Transporters.'
          ),
          ...prev,
        ].slice(0, 30)
      );
      showToast(`Dispatched ${res.missions_count} rescue sorties.`, 'success');
    } catch (err) {
      showToast(`Dispatch solver failed: ${err.message}`, 'error');
    } finally {
      setIsDispatching(false);
    }
  }, [loadMissionData, showToast]);

  const handleEvacuateCluster = useCallback(
    async (clusterId) => {
      try {
        const res = await evacuateCluster(clusterId);
        setEventsLog((prev) =>
          [
            makeEvent(
              'UPDATE',
              `Cluster ${clusterId} evacuated (+${res.evacuated_now} rescued)`,
              `Cumulative total rescued: ${res.total_evacuated_so_far}.`
            ),
            ...prev,
          ].slice(0, 30)
        );
        showToast(`Evacuated! Total rescued: ${res.total_evacuated_so_far}`, 'success');
        await loadMissionData(selectedVehicleRef.current);
      } catch (err) {
        showToast(`Evacuation failed: ${err.message}`, 'error');
      }
    },
    [loadMissionData, showToast]
  );

  const handleTriggerDetection = useCallback(async () => {
    setIsDetecting(true);
    showToast('Running SegFormer-B3 + FloodSigLIP + YOLO11s pipeline...');
    try {
      const res = await runDualModalityDetection();
      const s = res.summary || {};
      setEventsLog((prev) =>
        [
          makeEvent(
            'INCOMING',
            `AI Scan: ${s.validated_flood_sectors ?? 0} sectors · ${s.uav_victim_detections ?? 0} YOLO11s detections`,
            `Updated ${s.localized_clusters ?? 0} Kalman-smoothed clusters and TOPSIS rankings.`
          ),
          ...prev,
        ].slice(0, 30)
      );
      showToast(
        `Scan complete: ${s.validated_flood_sectors ?? 0} sectors, ${s.uav_victim_detections ?? 0} detections, ${s.localized_clusters ?? 0} clusters.`,
        'success'
      );
      await loadMissionData(selectedVehicleRef.current);
    } catch (err) {
      showToast(`Detection cycle failed: ${err.message}`, 'error');
    } finally {
      setIsDetecting(false);
    }
  }, [loadMissionData, showToast]);

  if (viewMode === 'landing') {
    return (
      <div className="landing-page-root">
        <LandingPage onLaunchDashboard={handleLaunchDashboard} />
        {notification && (
          <div className={`toast-notification toast-${notification.type}`}>
            {notification.message}
          </div>
        )}
      </div>
    );
  }

  return (
    <Suspense fallback={DASHBOARD_FALLBACK}>
      <DashboardShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        status={status}
        triageQueue={triageQueue}
        eventsLog={eventsLog}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onTriggerDetection={handleTriggerDetection}
        isDetecting={isDetecting}
        onReturnHome={handleReturnHome}
      >
        <Suspense fallback={<div style={{ padding: '2rem', color: '#94a3b8', fontFamily: 'monospace' }}>Loading view...</div>}>
          {activeTab === 'dashboard' && (
            <DashboardOverview
              status={status}
              triageQueue={triageQueue}
              roadGeoJSON={roadGeoJSON}
              missions={missions}
              searchQuery={searchQuery}
              onNavigateTab={setActiveTab}
              onSelectCluster={handleSelectCluster}
              onOpenDroneModal={handleOpenDroneModal}
              onEvacuateCluster={handleEvacuateCluster}
              onDispatchFleet={handleDispatchFleet}
            />
          )}

          {activeTab === 'map' && (
            <EmergencyMapView
              status={status}
              triageQueue={triageQueue}
              roadGeoJSON={roadGeoJSON}
              floodGeoJSON={floodGeoJSON}
              depots={status?.depots || []}
              missions={missions}
              selectedVehicle={selectedVehicle}
              onVehicleChange={handleVehicleChange}
              onSimulateWaterRise={handleSimulateWaterRise}
              onDispatchFleet={handleDispatchFleet}
              isDispatching={isDispatching}
              selectedClusterId={selectedClusterId}
              onSelectCluster={handleSelectCluster}
              onOpenDroneModal={handleOpenDroneModal}
              onEvacuateCluster={handleEvacuateCluster}
            />
          )}

          {activeTab === 'triage' && (
            <TimelineQueueView
              clusters={triageQueue}
              eventsLog={eventsLog}
              onSelectCluster={handleSelectCluster}
              onOpenDroneModal={handleOpenDroneModal}
              onEvacuateCluster={handleEvacuateCluster}
              onNavigateMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'prediction' && (
            <PredictionsView
              status={status}
              triageQueue={triageQueue}
              roadGeoJSON={roadGeoJSON}
              floodGeoJSON={floodGeoJSON}
              onSimulateWaterRise={handleSimulateWaterRise}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetDepotsView
              status={status}
              depots={status?.depots || []}
              missions={missions}
              selectedVehicle={selectedVehicle}
              onVehicleChange={(v) => {
                handleVehicleChange(v);
              }}
              onDispatchFleet={handleDispatchFleet}
              isDispatching={isDispatching}
              onNavigateMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineQueueView
              clusters={triageQueue}
              eventsLog={eventsLog}
              onSelectCluster={handleSelectCluster}
              onOpenDroneModal={handleOpenDroneModal}
              onEvacuateCluster={handleEvacuateCluster}
              onNavigateMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'command' && (
            <CommandCenterView
              status={status}
              triageQueue={triageQueue}
              eventsLog={eventsLog}
              onDispatchFleet={handleDispatchFleet}
              isDispatching={isDispatching}
            />
          )}
        </Suspense>

        {inspectingClusterId && (
          <Suspense fallback={null}>
            <DroneVisionModal
              key={inspectingClusterId}
              clusterId={inspectingClusterId}
              onClose={handleCloseDroneModal}
            />
          </Suspense>
        )}

        {notification && (
          <div className={`toast-notification toast-${notification.type}`}>
            {notification.message}
          </div>
        )}
      </DashboardShell>
    </Suspense>
  );
}
