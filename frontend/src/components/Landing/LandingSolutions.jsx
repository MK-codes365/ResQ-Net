import React from 'react';

const SOLUTIONS = [
  {
    title: 'Satellite Flood Mapping',
    desc: 'Modified SegFormer-B3 vision transformer with multi-scale spatial reduction attention, achieving 76.47% water IoU on Sentinel-2 satellite tiles.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" viewBox="0 0 256 256">
        <path d="M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144Z" />
      </svg>
    ),
  },
  {
    title: 'Candidate Validation',
    desc: 'Deep Xception convolutional filter that verifies inundation candidates with 94.6% accuracy, eliminating false alarms before deploying drone hardware.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" viewBox="0 0 256 256">
        <path d="M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm0,72c0,37.07-13.66,67.16-40.6,89.42A129.3,129.3,0,0,1,128,223.62a128.25,128.25,0,0,1-38.92-21.81C61.82,179.51,48,149.3,48,112l0-56,160,0Z" />
      </svg>
    ),
  },
  {
    title: 'UAV Multi-Spectral Vision',
    desc: 'VarifocalNet with Res2Net backbone and IoU-aware loss, achieving 0.865 mF1 in night-vision contrast mode to locate partially submerged survivors.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" viewBox="0 0 256 256">
        <path d="M220.27,158.54a8,8,0,0,0-7.7-.46,20,20,0,1,1,0-36.16A8,8,0,0,0,224,114.69V72a16,16,0,0,0-16-16H171.78a35.36,35.36,0,0,0,.22-4,36.11,36.11,0,0,0-11.36-26.24,36,36,0,0,0-60.55,23.62,36.56,36.56,0,0,0,.14,6.62H64A16,16,0,0,0,48,72v32.22a35.36,35.36,0,0,0-4-.22,36.12,36.12,0,0,0-26.24,11.36,35.7,35.7,0,0,0-9.69,27,36.08,36.08,0,0,0,33.31,33.6,35.68,35.68,0,0,0,6.62-.14V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V165.31A8,8,0,0,0,220.27,158.54Z" />
      </svg>
    ),
  },
  {
    title: 'TOPSIS Triage & Dispatch',
    desc: 'Multi-criteria decision analysis prioritizing victim clusters across water depth, headcount, and vulnerability, solving M-DCVRPTW for optimal rescue sorties.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" viewBox="0 0 256 256">
        <path d="M152,120H136V56h8a32,32,0,0,1,32,32,8,8,0,0,0,16,0,48.05,48.05,0,0,0-48-48h-8V24a8,8,0,0,0-16,0V40h-8a48,48,0,0,0,0,96h8v64H104a32,32,0,0,1-32-32,8,8,0,0,0-16,0,48.05,48.05,0,0,0,48,48h16v16a8,8,0,0,0,16,0V216h16a48,48,0,0,0,0-96Zm-40,0a32,32,0,0,1,0-64h8v64Zm40,80H136V136h16a32,32,0,0,1,0,64Z" />
      </svg>
    ),
  },
];

function LandingSolutions() {
  return (
    <section id="IT-solution">
      <div className="about-us-container">
        <div className="section-heading">
          <p className="section-tag">Core Technical Pillars</p>
          <h2 className="section-title">
            Engineered for Precision: End-to-End Humanitarian Decision Intelligence.
          </h2>
        </div>

        <div className="cards-grid">
          {SOLUTIONS.map((item) => (
            <div key={item.title} className="resq-card">
              <div className="card-icon">{item.icon}</div>
              <h3 className="solution-title">{item.title}</h3>
              <hr />
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default React.memo(LandingSolutions);
