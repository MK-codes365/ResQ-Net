# ResQ-Net: AI-Powered Disaster Survivor Localization & Rescue Prioritization

> **AI-Powered Disaster Intelligence & Dynamic Fleet Dispatch Platform**  
> **Project Team:** Mukut Kumar, Kapil, Shivam Kumar  
> **Academic Supervision:** Dr. Sanjeet Kumar (Department of Information Technology)  

---

## 📌 Executive Summary
**ResQ-Net** is an end-to-end humanitarian disaster intelligence and dynamic rescue dispatch platform. It unites **macro-scale satellite remote sensing** with **micro-scale multi-spectral UAV reconnaissance** and **multi-criteria decision analysis (TOPSIS)** to locate stranded flood victims, prioritize evacuations under infrastructure collapse, and dynamically route multi-depot rescue fleets.

---

## 🎓 Academic Research Paper (IEEE Format)
A complete research paper documenting the mathematical formulations, architecture, and empirical benchmarks is available in the [`paper/`](./paper/) directory:

- **LaTeX Source (Overleaf Ready):** [`paper/ResQ_Net_IEEE_Paper.tex`](./paper/ResQ_Net_IEEE_Paper.tex)
- **Markdown / Word Version:** [`paper/ResQ_Net_IEEE_Paper.md`](./paper/ResQ_Net_IEEE_Paper.md)
- **Format:** IEEE Two-Column Conference Standard

### Experimental Benchmarks
- **Satellite Semantic Segmentation (LoveDA Dataset):** CNN + SegFormer achieves **66.30% mIoU** with **76.47% water class IoU** (outperforming UNet 48.95% and HRNet 59.40%).
- **Inundation Candidate Validation (FloodNet Dataset):** Xception classifier achieves **94.6% test accuracy**, eliminating false-alarm drone sorties.
- **Multi-Spectral UAV Detection (HIT-MOB Dataset):** VarifocalNet (VFNet) achieves **0.865 mF1** in night-vision contrast mode (surpassing YOLOv8 0.841).
- **Pipeline Execution Latency:** Sub-second ($0.94\text{ s}$) end-to-end inference across a $1,000\text{ km}^2$ operational district.

---

## ⚙️ Core Architecture

```
[ Satellite Ingestion (Sentinel-2, z=11) ]
                  │
                  ▼
[ SegFormer-B3 with Multi-Scale Attention ] ──> Water Segmentation Mask
                  │
                  ▼
[ Xception Validation Filter (τ >= 0.70) ] ──> Suppresses False Alarms
                  │
                  ▼
[ Targeted UAV Reconnaissance (VFNet) ] ──> Multi-Spectral Person Detection
                  │
                  ▼
[ Extended Kalman Filter Georeferencing ] ──> WGS84 Target Localization (±3.2m)
                  │
                  ▼
[ TOPSIS Multi-Criteria Triage Engine ] ──> Priority Ranking (P1 Immediate, P2 Urgent, P3 Delayed)
                  │
                  ▼
[ Dynamic Road Inundation Graph & CVRPTW ] ──> Optimized Rescue Fleet Dispatch
```

---

## 🚀 Quickstart

### 1. Frontend (React + Vite + Leaflet)
```powershell
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 2. Backend (FastAPI + Geospatial Routing)
```powershell
pip install -r backend/res_geo_ai/requirements.txt
python run_system.py
```

---

## 👥 Authors & Credits
- **Mukut Kumar** (Lead Developer & Research) — `mukutkumar842@gmail.com`
- **Kapil** (Algorithm & System Integration)
- **Shivam Kumar** (Geospatial & Testing)
- **Dr. Sanjeet Kumar** (Faculty Guide & Academic Supervisor)

*Department of Information Technology*
