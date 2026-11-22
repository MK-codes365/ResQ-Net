import React, { useState } from 'react';

export default function WebTechContact({ onLaunchDashboard }) {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <section id="get-in-touch">
      <div className="about-us-container">
        <div className="contact-grid">
          {/* Left: Simulation Dispatch Inquiry */}
          <div className="contact-form-box">
            <div style={{ marginBottom: '1rem' }}>
              <p className="section-tag" style={{ textAlign: 'left', marginBottom: '0.25rem' }}>
                Emergency Operations Hub
              </p>
              <h3 style={{ fontSize: '1.75rem', lineHeight: '1.3' }}>
                Request Deployment / Ingest New Disaster Coordinates.
              </h3>
            </div>

            {submitted ? (
              <div style={{ padding: '2rem', background: 'rgba(0, 210, 255, 0.1)', border: '1px solid rgba(0, 210, 255, 0.4)', borderRadius: '8px', color: '#00d2ff', textAlign: 'center' }}>
                ✓ Coordinates Received. Initializing Sentinel-2 tile tessellation &amp; UAV flight sortie...
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <input type="text" placeholder="Commander / Operator Name" required defaultValue="Dr. Sanjeet Kumar" />
                </div>
                <div className="form-group">
                  <input type="text" placeholder="Disaster Theater (e.g. Mahanadi Basin, Odisha)" required defaultValue="Mahanadi Delta Urban Basin" />
                </div>
                <div className="form-group">
                  <input type="email" placeholder="Official Dispatch Email" required defaultValue="mukutkumar842@gmail.com" />
                </div>
                <div className="form-group">
                  <textarea placeholder="Operational constraints, flood surge height (+1.5m), or drone availability..." rows={3} required defaultValue="Simulating rapid river breach. Water depth +1.5m, prioritizing 14 stranded clusters." />
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                  <button type="submit" className="btn-submit">
                    <span>Send Telemetry Alert</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 256 256"
                    >
                      <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
                    </svg>
                  </button>

                  <button type="button" className="btn-hero-outline" onClick={onLaunchDashboard} style={{ padding: '0.85rem 1.5rem' }}>
                    <span>Open Dashboard</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right: Academic Information & Hub Addresses */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <p className="section-tag" style={{ textAlign: 'left', marginBottom: '0.25rem' }}>
                Project Institution
              </p>
              <h3 style={{ fontSize: '1.75rem', lineHeight: '1.3', marginBottom: '1.5rem' }}>
                Department of Information Technology (B.Tech).
              </h3>
            </div>

            <div className="address-cards-stack">
              <div className="address-card-single">
                <img src="/webtech/imgs/IN.png" alt="India Flag" className="flag-icon" />
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: '#fff', marginBottom: '0.35rem' }}>
                    Project Research &amp; Execution Hub
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: '#a1a1a1', lineHeight: '1.6' }}>
                    Department of Information Technology<br />
                    Faculty Guide: Dr. Sanjeet Kumar<br />
                    Team: Mukut Kumar, Kapil, Shivam Kumar
                  </p>
                </div>
              </div>

              <div className="address-card-single">
                <img src="/webtech/imgs/IN.png" alt="India Flag" className="flag-icon" />
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: '#fff', marginBottom: '0.35rem' }}>
                    Operational Theater (Test Scenario)
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: '#a1a1a1', lineHeight: '1.6' }}>
                    Mahanadi Delta Urban Basin, Odisha, India<br />
                    Coordinates: 20.4625° N, 85.8800° E<br />
                    Emergency Contact: +91.98765.43210
                  </p>
                </div>
              </div>

              <div className="address-card-single">
                <img src="/webtech/imgs/CA.png" alt="Global Spec Flag" className="flag-icon" />
                <div>
                  <h4 style={{ fontSize: '1.05rem', color: '#fff', marginBottom: '0.35rem' }}>
                    Remote Sensing Benchmarks
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: '#a1a1a1', lineHeight: '1.6' }}>
                    LoveDA (Satellite), FloodNet (Disaster Validation),<br />
                    HIT-UAV (Thermal Multi-Spectral Drone Dataset)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
