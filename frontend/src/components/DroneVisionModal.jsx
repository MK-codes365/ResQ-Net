import React, { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { fetchDroneFrame } from '../services/api';

function DroneVisionModal({ clusterId, onClose }) {
  const [frameData, setFrameData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!clusterId) return;
    let active = true;

    fetchDroneFrame(clusterId)
      .then((res) => {
        if (active) {
          setFrameData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.message || 'Failed to load UAV frame.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [clusterId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!clusterId) return null;

  return (
    <div
      className="fixed inset-0 z-[2000] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass rounded-[2rem] border border-cyan-500/25 max-w-4xl w-full overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        id="modal-drone-vision"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0a0f1c]/90">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-cyan-400" />
            <span className="font-orbitron font-bold text-white text-sm">
              UAV Telemetry · {clusterId}
              {frameData?.landmark_name ? ` (${frameData.landmark_name})` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            id="btn-close-modal"
            className="p-2 rounded-xl hover:bg-white/10 text-white/50 hover:text-white transition-colors border-0 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-6">
          <div className="md:col-span-7 relative rounded-2xl overflow-hidden bg-black border border-white/10 flex items-center justify-center min-h-[260px]">
            {loading ? (
              <div className="text-white/50 text-xs font-mono p-8">
                Loading annotated YOLO11s sortie frame...
              </div>
            ) : errorMsg || !frameData ? (
              <div className="text-red-400 text-xs font-mono p-8">
                {errorMsg || 'UAV frame unavailable.'}
              </div>
            ) : (
              <>
                <img
                  src={frameData.image_base64}
                  alt={`UAV frame ${clusterId}`}
                  className="w-full h-auto block"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 border border-cyan-500/30 font-mono text-[10px] text-cyan-300">
                  {frameData.source_feed} · {Number(frameData.altitude_m || 0).toFixed(1)}m AGL
                </div>
              </>
            )}
          </div>

          <div className="md:col-span-5 space-y-2.5">
            {[
              { k: 'AI Detection Stack', v: frameData?.model || 'YOLO11s + SegFormer-B3' },
              {
                k: 'Localized Victims',
                v: frameData
                  ? `${frameData.detections_count ?? 0} persons (${Number(
                      frameData.max_confidence || 0
                    ).toFixed(3)} peak / ${Number(frameData.avg_confidence || 0).toFixed(3)} avg)`
                  : '—',
                highlight: 'text-emerald-400',
              },
              {
                k: 'Sensor & Sector',
                v: frameData
                  ? `${frameData.sensor_mode} (${frameData.sector_id || '—'})`
                  : '—',
              },
              { k: 'GPS Localization CEP', v: frameData?.gps_accuracy || '—', highlight: 'text-cyan-400' },
              { k: 'State Estimator', v: frameData?.filter_algorithm || '6-DOF Linear Kalman' },
              { k: 'Resolution', v: frameData?.resolution || '—' },
            ].map((item) => (
              <div
                key={item.k}
                className="p-3 rounded-xl bg-white/[0.04] border border-white/10"
              >
                <div className="text-white/40 text-[10px] uppercase font-bold tracking-wider">
                  {item.k}
                </div>
                <div className={`font-mono text-xs font-bold mt-0.5 ${item.highlight || 'text-white'}`}>
                  {item.v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DroneVisionModal;
