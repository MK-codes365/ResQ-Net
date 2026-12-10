import React, { useState } from 'react';

const SERVICES = [
  {
    num: '01',
    title: 'Macro-Scale Remote Sensing',
    desc: 'Automated ingestion of multi-spectral Sentinel-2 satellite imagery at zoom level 11. Our modified SegFormer Transformer uses multi-scale spatial reduction attention (MS-SRA) to map large-scale water bodies and road boundaries across 1,000 km² districts with 66.30% mIoU on LoveDA.',
  },
  {
    num: '02',
    title: 'Micro-Scale Multi-Spectral Reconnaissance',
    desc: 'Validated inundation sectors trigger automated UAV flight plans following Archimedean spiral search patterns. On-board optical, thermal infrared (LWIR), and night-vision gimbals feed into VarifocalNet (VFNet), maintaining 0.865 mF1 accuracy for low-visibility target detection.',
  },
  {
    num: '03',
    title: 'Georeferenced State Estimation',
    desc: 'Converts 2D video pixel detections into geodetic WGS84 GPS coordinates via inverse pinhole projection and 6-DOF extended Kalman filtering, compensating for high-frequency wind drift and gimbal buffeting with an empirical accuracy of ±3.2 meters.',
  },
  {
    num: '04',
    title: 'Hydrodynamic Impedance & Fleet Routing',
    desc: 'Real-time road network re-weighting based on dynamic flood crest elevation. Evaluates vehicle wading limits (Ambulance 0.25m, 4x4 0.85m, Amphibious Boat 5.0m) and solves Multi-Depot Capacitated Vehicle Routing (M-DCVRPTW) to dispatch rescue sorties from nearest depots.',
  },
];

function LandingServices() {
  const [activeIdx, setActiveIdx] = useState(0);

  const toggle = (idx) => {
    setActiveIdx((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <section id="our-services">
      <div className="about-us-container">
        <div className="section-heading">
          <p className="section-tag">Hierarchical System Architecture</p>
          <h2 className="section-title">
            From Spaceborne Orbits to Ground Rescue Sorties.
          </h2>
        </div>

        <div className="services-accordion">
          {SERVICES.map((s, i) => {
            const isOpen = activeIdx === i;
            return (
              <div key={s.num} className={`resq-accordion-item ${isOpen ? 'active' : ''}`}>
                <button
                  type="button"
                  className="resq-accordion-header"
                  aria-expanded={isOpen}
                  onClick={() => toggle(i)}
                  style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                >
                  <div className="resq-acc-title-group">
                    <span className="resq-acc-number">{s.num}</span>
                    <h3 className="resq-acc-title">{s.title}</h3>
                  </div>
                  <div className="resq-acc-arrow" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 256 256">
                      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm45.66-93.66a8,8,0,0,1,0,11.32l-32,32a8,8,0,0,1-11.32-11.32L148.69,136H88a8,8,0,0,1,0-16h60.69l-18.35-18.34a8,8,0,0,1,11.32-11.32Z" />
                    </svg>
                  </div>
                </button>

                {isOpen && (
                  <div className="resq-acc-body">
                    <p className="resq-acc-desc">{s.desc}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default React.memo(LandingServices);
