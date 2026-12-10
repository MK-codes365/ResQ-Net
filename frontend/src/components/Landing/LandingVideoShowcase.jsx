import React, { useState } from 'react';
import SmartReconVideo from './SmartReconVideo';

const VIDEO_FEEDS = [
  {
    id: 'vid1',
    src: '/videos/web/vid1.mp4',
    poster: '/videos/posters/vid1.webp',
    title: 'Feed 01: Mahanadi Basin Inundation',
    subtitle: 'Macro-scale floodwater surge across rural settlement clusters',
    sensor: 'Sentinel-2 Inundation Corridor',
    coords: '20.4625° N, 85.8800° E',
  },
  {
    id: 'vid2',
    src: '/videos/web/vid2.mp4',
    poster: '/videos/posters/vid2.webp',
    title: 'Feed 02: UAV Low-Altitude Reconnaissance',
    subtitle: 'Autonomous aerial sweep detecting isolated rooftops and civilians',
    sensor: 'Optical 4K RGB Gimbal',
    coords: '20.4580° N, 85.8745° E',
  },
  {
    id: 'vid3',
    src: '/videos/web/vid3.mp4',
    poster: '/videos/posters/vid3.webp',
    title: 'Feed 03: Thermal Night-Vision Inspection',
    subtitle: 'Long-wave infrared (LWIR) target localization through tree cover',
    sensor: 'Thermal LWIR (8-14μm)',
    coords: '20.4610° N, 85.8820° E',
  },
  {
    id: 'vid4',
    src: '/videos/web/vid4.mp4',
    poster: '/videos/posters/vid4.webp',
    title: 'Feed 04: Flood Boundary Semantic Mapping',
    subtitle: 'SegFormer transformer boundary validation & candidate clustering',
    sensor: 'Multi-Spectral GIS Synthesis',
    coords: '20.4700° N, 85.8900° E',
  },
  {
    id: 'vid5',
    src: '/videos/web/vid5.mp4',
    poster: '/videos/posters/vid5.webp',
    title: 'Feed 05: Fleet Sortie & Evacuation Run',
    subtitle: 'Dynamic road impedance routing & amphibious vehicle dispatch',
    sensor: 'Mobile Operations Unit Telemetry',
    coords: '20.4530° N, 85.8690° E',
  },
];

function LandingVideoShowcase({ onLaunchDashboard }) {
  const [selectedFeed, setSelectedFeed] = useState(VIDEO_FEEDS[0]);

  return (
    <section id="video-showcase" style={{ padding: '6rem 3rem', background: '#0d0d0d', borderTop: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <div className="about-us-container">
        <div className="section-heading">
          <p className="section-tag">Live Sensor Reconnaissance</p>
          <h2 className="section-title">
            Multi-Spectral Video Telemetry &amp; Field Footages.
          </h2>
        </div>

        {/* Video Player Display Container */}
        <div style={{ maxWidth: '1100px', margin: '0 auto', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)' }}>
          {/* Main Video Frame */}
          <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000', overflow: 'hidden' }}>
            <SmartReconVideo
              key={selectedFeed.src}
              src={selectedFeed.src}
              poster={selectedFeed.poster}
              title={selectedFeed.title}
            />

            {/* Top Telemetry HUD Overlay */}
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)', zIndex: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="live-dot" />
                <span style={{ fontFamily: 'Neutral Face', fontSize: '0.85rem', color: '#fff', letterSpacing: '1px' }}>
                  {selectedFeed.title}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace' }}>
                GPS: {selectedFeed.coords} • SENSOR: {selectedFeed.sensor}
              </div>
            </div>

            {/* Bottom Controls / Details Bar */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(0deg, rgba(0,0,0,0.9) 0%, transparent 100%)', zIndex: 10 }}>
              <div>
                <p style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600 }}>{selectedFeed.subtitle}</p>
              </div>
              <button
                className="resq-cta-btn"
                onClick={onLaunchDashboard}
                style={{ padding: '0.45rem 1.1rem', fontSize: '0.8rem' }}
              >
                <span>Inspect in Tactical Map</span>
                <svg
                  className="arrow-icon"
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Bottom Feed Selector Tabs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', background: '#141414', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            {VIDEO_FEEDS.map((feed) => {
              const isSelected = selectedFeed.id === feed.id;
              return (
                <button
                  key={feed.id}
                  type="button"
                  onClick={() => setSelectedFeed(feed)}
                  style={{
                    padding: '1rem',
                    background: isSelected ? 'rgba(255,255,255,0.08)' : 'transparent',
                    border: 'none',
                    borderBottom: isSelected ? '2px solid #00d2ff' : '2px solid transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background-color 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: isSelected ? '#00d2ff' : '#a1a1aa', fontWeight: 700, letterSpacing: '1px' }}>
                    {feed.id.toUpperCase()}
                  </p>
                  <p style={{ fontSize: '0.825rem', color: isSelected ? '#fff' : '#cbd5e1', marginTop: '0.2rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {feed.title.split(': ')[1]}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default React.memo(LandingVideoShowcase);
