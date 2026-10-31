import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Satellite,
  Radio,
  Crosshair,
  ArrowRight,
  CheckCircle2,
  Layers,
  MapPin,
  Truck,
  AlertTriangle,
  Zap,
  Anchor,
  ChevronRight,
  Award,
  Maximize2
} from "lucide-react";

export default function LandingPage({ onLaunchDashboard }) {
  const [activeStep, setActiveStep] = useState(0);
  const [simulatedVictims, setSimulatedVictims] = useState(980);

  // Micro-animation for live telemetry ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setSimulatedVictims((prev) => {
        const delta = Math.floor(Math.random() * 3) - 1;
        return Math.max(975, Math.min(985, prev + delta));
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const pipelineSteps = [
    {
      id: "01",
      title: "Satellite Inundation Delineation",
      subtitle: "Modified SegFormer + Xception False-Alarm Filter",
      description:
        "Processes 1024x1024 multi-spectral orbital imagery across the Mahanadi River Delta basin. Modified SegFormer extracts high-fidelity flood inundation masks, while deep Xception CNN validates candidate zones to eliminate cloud and terrain false positives.",
      metric: "94.2% IoU Water Boundary Delineation",
      badge: "Orbital Level",
      tag: "SegFormer-B2"
    },
    {
      id: "02",
      title: "UAV Night-Vision Victim Localization",
      subtitle: "VarifocalNet with Res2Net-101-DCN Backbone",
      description:
        "Flags candidate flood centroids and deploys autonomous Archimedean spiral flight trajectories. Low-altitude optical and thermal infrared sensors detect stranded individuals on rooftops and debris even during zero-visibility severe storm darkness.",
      metric: "86.4% AP Victim Detection (Conf > 0.85)",
      badge: "Tactical Aerial",
      tag: "VFNet Res2Net-101"
    },
    {
      id: "03",
      title: "Geospatial Camera Inverse Projection",
      subtitle: "Pinhole K⁻¹ Matrix & 6-DOF Extended Kalman Filter",
      description:
        "Transforms 2D pixel coordinates [u, v] into ground-truth WGS84 GPS positions using UAV gimbal orientation, pitch/yaw telemetry, and digital elevation models (DEM). Mitigates GPS sensor jitter with a 6-DOF Extended Kalman Filter.",
      metric: "±3.2m Real-World Grounding Precision",
      badge: "Spatial Sensor Fusion",
      tag: "6-DOF EKF"
    },
    {
      id: "04",
      title: "Hydrodynamic Road Network Gating",
      subtitle: "Dynamic A* Shortest-Path & Depth Drag Penalty",
      description:
        "Intersects OpenStreetMap road multi-graphs with hydrodynamic flood contours. Dynamically prunes impassable edges exceeding vehicle clearance thresholds (Amphibious Boat, 4x4 Truck, Ambulance) and models hydraulic drag time penalties.",
      metric: "Sub-50ms Graph Traversal & Clearance Pruning",
      badge: "Dynamic NetworkX Graph",
      tag: "Dynamic A*"
    },
    {
      id: "05",
      title: "TOPSIS Multi-Criteria Triage",
      subtitle: "Euclidean Separation to Ideal Best & Worst Solutions",
      description:
        "Mathematically scores survivor clusters (SUS ∈ [0, 100]) across 5 humanitarian dimensions: victim count, submersion risk, demographic vulnerability, isolation hours, and road distance. Sifts into an Indexed Max-Binary Heap for O(1) triage peek.",
      metric: "O(1) Heap Peek & O(log N) Priority Updates",
      badge: "Decision Intelligence",
      tag: "TOPSIS Heap"
    },
    {
      id: "06",
      title: "Multi-Depot CVRPTW Fleet Dispatch",
      subtitle: "Amphibious Boats, 4x4 Trucks & Hospital Havens",
      description:
        "Solves Capacitated Vehicle Routing Problem with Time Windows (CVRPTW). Optimally routes rescue units from Maritime Docks and NDRF Depots through viable roads to stranded clusters, then navigates evacuees to regional hospital triage havens.",
      metric: "42.8% Average Rescue Response Acceleration",
      badge: "Fleet Optimization",
      tag: "CVRPTW Solver"
    }
  ];

  return (
    <div className="landing-wrapper">
      {/* Tactical Navigation Bar */}
      <nav className="landing-nav" id="landing-navbar">
        <div className="landing-nav-container">
          <div className="brand-section">
            <div className="brand-icon">
              <ShieldAlert size={20} color="#ffffff" />
            </div>
            <div>
              <div className="brand-title">ResQ-Net</div>
              <div className="brand-subtitle">Tactical Emergency Intelligence</div>
            </div>
          </div>

          <div className="landing-nav-links">
            <a href="#features" className="nav-link">Capabilities</a>
            <a href="#how-it-works" className="nav-link">Pipeline</a>
            <a href="#research" className="nav-link">Research (CVIP 2025)</a>
            <a href="#architecture" className="nav-link">Architecture</a>
          </div>

          <div className="landing-nav-actions">
            <span className="live-status-pill">
              <span className="pulse-dot"></span>
              MAHANADI SECTOR READY
            </span>
            <button
              onClick={onLaunchDashboard}
              className="btn-launch-tactical"
              id="nav-btn-launch-dashboard"
            >
              <span>Launch Command Center</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="landing-hero" id="hero-section">
        <div className="hero-grid">
          <div className="hero-content">
            <div className="hero-pill-badge">
              <Award size={14} color="#06b6d4" />
              <span>CVIP 2025 PEER-REVIEWED RESEARCH • B.TECH CAPSTONE SYSTEM</span>
            </div>

            <h1 className="hero-headline">
              Autonomous Disaster Survivor Localization & Dynamic Rescue Prioritization
            </h1>

            <p className="hero-subhead">
              Eliminating the disaster triage blind spot during extreme flooding emergencies.
              Unifying orbital satellite remote sensing, UAV thermal computer vision,
              hydrodynamic road network impedance, and TOPSIS humanitarian decision
              intelligence into a zero-cloud, edge-deployable command center.
            </p>

            <div className="hero-actions">
              <button
                onClick={onLaunchDashboard}
                className="btn-hero-primary"
                id="hero-btn-get-started"
              >
                <Zap size={18} />
                <span>Get Started — Enter Tactical Dashboard</span>
                <ArrowRight size={18} />
              </button>

              <a href="#how-it-works" className="btn-hero-secondary">
                <Layers size={18} />
                <span>Explore 6-Stage Pipeline</span>
              </a>
            </div>

            {/* Tactical Metric Chips */}
            <div className="hero-metrics-row">
              <div className="metric-chip">
                <span className="metric-chip-value">±3.2m</span>
                <span className="metric-chip-label">GPS Grounding Precision</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-value">86.4%</span>
                <span className="metric-chip-label">VFNet Person AP (Night)</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-value">42.8%</span>
                <span className="metric-chip-label">Faster Fleet Evacuation</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-value">100%</span>
                <span className="metric-chip-label">Offline Edge Autonomy</span>
              </div>
            </div>
          </div>

          {/* Tactical Radar / Live Telemetry Simulation Visual */}
          <div className="hero-visual-card">
            <div className="tactical-window-frame">
              <div className="window-header">
                <div className="window-dots">
                  <span className="dot red"></span>
                  <span className="dot amber"></span>
                  <span className="dot green"></span>
                </div>
                <div className="window-title">
                  LIVE TACTICAL C2 TELEMETRY • MAHANADI DELTA BASIN
                </div>
                <div className="window-badge">REAL-TIME FEED</div>
              </div>

              <div className="window-body">
                {/* Simulated Radar Reticle */}
                <div className="radar-screen">
                  <div className="radar-grid"></div>
                  <div className="radar-sweep"></div>
                  <div className="radar-crosshair-h"></div>
                  <div className="radar-crosshair-v"></div>

                  {/* Target Blips */}
                  <div className="blip blip-p1" style={{ top: "32%", left: "44%" }}>
                    <span className="blip-ping"></span>
                    <span className="blip-label">T-01 [P1 CRITICAL]</span>
                  </div>
                  <div className="blip blip-p1" style={{ top: "48%", left: "62%" }}>
                    <span className="blip-ping"></span>
                    <span className="blip-label">T-02 [P1 CRITICAL]</span>
                  </div>
                  <div className="blip blip-p2" style={{ top: "65%", left: "38%" }}>
                    <span className="blip-ping"></span>
                    <span className="blip-label">T-03 [P2 URGENT]</span>
                  </div>
                  <div className="blip blip-depot" style={{ top: "78%", left: "52%" }}>
                    <span className="blip-label">NDRF MARITIME DOCK</span>
                  </div>

                  <div className="radar-telemetry-overlay">
                    <div>DATUM: WGS84 / EPSG:4326</div>
                    <div>COORDS: 20.4682°N, 85.8812°E</div>
                    <div>SENSOR: SAT-UAV DUAL-BAND</div>
                  </div>
                </div>

                {/* Quick Stats Grid */}
                <div className="tactical-quick-stats">
                  <div className="quick-stat-item">
                    <span className="qs-label">TOTAL STRANDED</span>
                    <span className="qs-value stat-amber">{simulatedVictims} Victims</span>
                  </div>
                  <div className="quick-stat-item">
                    <span className="qs-label">FLOOD CREST DELTA</span>
                    <span className="qs-value stat-cyan">+1.80m Submersion</span>
                  </div>
                  <div className="quick-stat-item">
                    <span className="qs-label">P1 RED IMMEDIATE</span>
                    <span className="qs-value stat-rose">2 Critical Clusters</span>
                  </div>
                  <div className="quick-stat-item">
                    <span className="qs-label">ROAD IMPEDANCE</span>
                    <span className="qs-value stat-emerald">Dynamic A* Armed</span>
                  </div>
                </div>

                <div className="tactical-launch-strip">
                  <button onClick={onLaunchDashboard} className="btn-strip-launch">
                    <Maximize2 size={16} />
                    <span>Open Interactive Live GIS Map Deck</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities & Features Section */}
      <section className="landing-section" id="features">
        <div className="section-container">
          <div className="section-title-block">
            <span className="section-kicker">OPERATIONAL CAPABILITIES</span>
            <h2 className="section-heading">Engineered for Catastrophic Inundation Scenarios</h2>
            <p className="section-lead">
              Standard civil navigation applications assume dry pavement and fail under flood conditions.
              ResQ-Net combines deep learning remote sensing with hydrodynamic graph optimization.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper icon-cyan">
                <Satellite size={24} />
              </div>
              <h3 className="feature-title">Satellite Flood Segmentation</h3>
              <p className="feature-desc">
                Modified SegFormer with hierarchical transformer encoder and lightweight MLP head.
                Extracts precise surface water masks and flood contours across massive 1024x1024 satellite tiles.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">SegFormer + Xception</span>
                <span className="feature-metric">94.2% IoU</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper icon-emerald">
                <Crosshair size={24} />
              </div>
              <h3 className="feature-title">UAV Thermal Night-Vision</h3>
              <p className="feature-desc">
                VarifocalNet with Res2Net-101-DCN backbone deployed for low-altitude aerial sorties.
                Detects stranded survivors and rooftop clusters through pitch-black darkness, rain, and debris.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">Res2Net-101-DCN</span>
                <span className="feature-metric">86.4% AP</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper icon-blue">
                <MapPin size={24} />
              </div>
              <h3 className="feature-title">Extended Kalman Geolocation</h3>
              <p className="feature-desc">
                Pinhole camera inverse projection matrix K⁻¹ coupled with a 6-DOF Extended Kalman Filter.
                Mitigates UAV flight vibration and drift, anchoring victim coordinates to sub-3.2m accuracy.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">6-DOF EKF Filter</span>
                <span className="feature-metric">±3.2m GPS Bound</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper icon-amber">
                <Truck size={24} />
              </div>
              <h3 className="feature-title">Dynamic Road Impedance Engine</h3>
              <p className="feature-desc">
                Intersects OpenStreetMap directed road graph with DEM water depths. Evaluates clearance thresholds
                and applies hydrodynamic drag penalties, preventing rescue trucks from driving into drowned roads.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">Dynamic A* Routing</span>
                <span className="feature-metric">Zero Deadlocks</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper icon-rose">
                <AlertTriangle size={24} />
              </div>
              <h3 className="feature-title">TOPSIS Humanitarian Triage</h3>
              <p className="feature-desc">
                Multi-criteria decision analysis scoring stranded settlements across 5 urgency metrics.
                Maintained in an Indexed Max-Binary Heap for instant O(1) peek and real-time sifting as floodwaters rise.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">Indexed Max Heap</span>
                <span className="feature-metric">SUS Score (0-100)</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper icon-purple">
                <Anchor size={24} />
              </div>
              <h3 className="feature-title">CVRPTW Rescue Fleet Dispatch</h3>
              <p className="feature-desc">
                Multi-Depot Capacitated Vehicle Routing with Time Windows matches amphibious boats, high-clearance
                4x4 transports, and ambulances to prioritized victim clusters and emergency hospital safe-havens.
              </p>
              <div className="feature-footer">
                <span className="feature-tag">CVRPTW Optimizer</span>
                <span className="feature-metric">42.8% Time Saved</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works: Interactive Operational Pipeline */}
      <section className="landing-section bg-alt" id="how-it-works">
        <div className="section-container">
          <div className="section-title-block">
            <span className="section-kicker">END-TO-END WORKFLOW</span>
            <h2 className="section-heading">How ResQ-Net Orchestrates Disaster Missions</h2>
            <p className="section-lead">
              A closed-loop decision pipeline connecting orbital earth observation to tactical boots and propellers.
            </p>
          </div>

          <div className="pipeline-container">
            {/* Steps Selector Sidebar */}
            <div className="pipeline-steps-nav">
              {pipelineSteps.map((s, idx) => (
                <div
                  key={s.id}
                  className={`pipeline-nav-item ${activeStep === idx ? "active" : ""}`}
                  onClick={() => setActiveStep(idx)}
                >
                  <div className="p-nav-number">{s.id}</div>
                  <div className="p-nav-info">
                    <div className="p-nav-title">{s.title}</div>
                    <div className="p-nav-sub">{s.tag}</div>
                  </div>
                  <ChevronRight size={16} className="p-nav-chevron" />
                </div>
              ))}
            </div>

            {/* Step Detail Card */}
            <div className="pipeline-step-card">
              <div className="step-card-header">
                <div>
                  <span className="badge badge-cyan">{pipelineSteps[activeStep].badge}</span>
                  <h3 className="step-card-title">
                    Stage {pipelineSteps[activeStep].id}: {pipelineSteps[activeStep].title}
                  </h3>
                  <div className="step-card-subtitle">{pipelineSteps[activeStep].subtitle}</div>
                </div>
                <div className="step-card-metric-badge">
                  <span className="sc-metric-label">VERIFIED METRIC</span>
                  <span className="sc-metric-value">{pipelineSteps[activeStep].metric}</span>
                </div>
              </div>

              <p className="step-card-body">{pipelineSteps[activeStep].description}</p>

              <div className="step-card-actions">
                <button onClick={onLaunchDashboard} className="btn-hero-primary" style={{ padding: "0.6rem 1.4rem" }}>
                  <span>Simulate in Live Dashboard</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CVIP 2025 Research Showcase */}
      <section className="landing-section" id="research">
        <div className="section-container">
          <div className="research-banner">
            <div className="research-content">
              <div className="research-badge">
                <Award size={16} />
                <span>CVIP 2025 PEER-REVIEWED PUBLICATION</span>
              </div>
              <h2 className="research-title">
                "Res-GeoAI: A Satellite-to-Drone Dual-Modality System for Flood Detection and Victim Localization in Disaster Response"
              </h2>
              <p className="research-summary">
                Accepted and presented at the 10th International Conference on Computer Vision and Image Processing.
                Evaluated against rigorous empirical disaster datasets across the Mahanadi River Delta basin in Odisha.
              </p>

              <div className="research-benchmarks">
                <div className="bench-box">
                  <span className="bench-num">86.4%</span>
                  <span className="bench-lbl">Victim Detection AP (vs YOLOv8 68.1%)</span>
                </div>
                <div className="bench-box">
                  <span className="bench-num">±3.2m</span>
                  <span className="bench-lbl">Camera EKF Geolocation (vs Raw ±18.5m)</span>
                </div>
                <div className="bench-box">
                  <span className="bench-num">94.2%</span>
                  <span className="bench-lbl">Inundation IoU (SegFormer-B2)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* System Architecture Specification */}
      <section className="landing-section bg-alt" id="architecture">
        <div className="section-container">
          <div className="section-title-block">
            <span className="section-kicker">TECHNICAL SPECIFICATIONS</span>
            <h2 className="section-heading">Ruggedized Zero-Cloud Tactical Stack</h2>
            <p className="section-lead">
              100% open-source algorithms engineered to run fully on-premise or on a ruggedized edge laptop at an NDRF mobile command post.
            </p>
          </div>

          <div className="specs-table-wrapper">
            <table className="specs-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Framework / Algorithm</th>
                  <th>Computational Complexity</th>
                  <th>Operational Function</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Spatial Query Index</strong></td>
                  <td>STRtree (2D R-Tree) + KD-Tree</td>
                  <td><code>O(log N)</code> spatial bounding</td>
                  <td>Instant collision test between flood water polygons and road geometries.</td>
                </tr>
                <tr>
                  <td><strong>Triage Priority Queue</strong></td>
                  <td>Indexed Max-Binary Heap</td>
                  <td><code>O(1)</code> peek, <code>O(log N)</code> update</td>
                  <td>Maintains highest-urgency cluster and dynamic updates as river crest shifts.</td>
                </tr>
                <tr>
                  <td><strong>Road Network Routing</strong></td>
                  <td>Dynamic Directed Multi-DiGraph (A*)</td>
                  <td><code>O(V log V + E)</code> pathfinding</td>
                  <td>Real-time path computation with water clearance pruning and drag penalties.</td>
                </tr>
                <tr>
                  <td><strong>Fleet Optimization</strong></td>
                  <td>CVRPTW Nearest-Urgent Solver</td>
                  <td><code>O(K · M log M)</code> heuristics</td>
                  <td>Multi-depot multi-vehicle allocation to evacuate clusters to hospital havens.</td>
                </tr>
                <tr>
                  <td><strong>Interactive GIS Frontend</strong></td>
                  <td>React 19 + Vite + Leaflet</td>
                  <td>60 FPS WebGL / Canvas Tiles</td>
                  <td>Tactical dark HUD command center with multi-layer geospatial visualization.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Call To Action Banner */}
      <section className="landing-cta-section">
        <div className="cta-container">
          <div className="cta-badge">
            <Radio size={14} color="#06b6d4" />
            <span>OPERATIONAL READINESS: READY</span>
          </div>
          <h2 className="cta-heading">Ready to Deploy Mission-Critical Rescue Intelligence?</h2>
          <p className="cta-lead">
            Experience the live dual-modality disaster management simulation now. Test vehicle clearance filters,
            simulate river crest breaches, and dispatch autonomous multi-vehicle rescue fleets in real time.
          </p>

          <div className="cta-buttons">
            <button
              onClick={onLaunchDashboard}
              className="btn-hero-primary btn-cta-main"
              id="cta-btn-get-started"
            >
              <Zap size={20} />
              <span>Launch Tactical Command Center</span>
              <ArrowRight size={20} />
            </button>
          </div>

          <div className="cta-guarantees">
            <span><CheckCircle2 size={14} color="#10b981" /> Zero Cloud Dependency</span>
            <span><CheckCircle2 size={14} color="#10b981" /> 100% Edge Autonomous</span>
            <span><CheckCircle2 size={14} color="#10b981" /> Verified CVIP 2025 Paper</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div className="footer-brand">
            <div className="brand-section">
              <div className="brand-icon">
                <ShieldAlert size={18} color="#ffffff" />
              </div>
              <span className="brand-title" style={{ fontSize: "1.1rem" }}>ResQ-Net</span>
            </div>
            <p className="footer-text">
              AI-Powered Disaster Survivor Localization & Rescue Prioritization.
              B.Tech Final Year Capstone Project & CVIP 2025 Research System.
            </p>
          </div>

          <div className="footer-links">
            <div className="footer-col">
              <h4>System Modules</h4>
              <a href="#features">Satellite Remote Sensing</a>
              <a href="#features">UAV Night-Vision VFNet</a>
              <a href="#features">Dynamic Road Impedance</a>
              <a href="#features">TOPSIS Decision Triage</a>
            </div>

            <div className="footer-col">
              <h4>Open Source Stack</h4>
              <span>PyTorch & OpenCV</span>
              <span>FastAPI & Uvicorn</span>
              <span>NetworkX & Shapely</span>
              <span>React 19 & Leaflet</span>
            </div>

            <div className="footer-col">
              <h4>Operation Theater</h4>
              <span>Mahanadi Delta Basin</span>
              <span>Cuttack / Kendrapara District</span>
              <span>Datum: WGS84 / EPSG:4326</span>
              <button
                onClick={onLaunchDashboard}
                className="btn-footer-launch"
              >
                Launch Dashboard →
              </button>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© 2026 ResQ-Net Emergency Intelligence System. All rights reserved.</div>
          <div className="footer-meta">CVIP 2025 • B.Tech Capstone • Open Source MIT</div>
        </div>
      </footer>
    </div>
  );
}
