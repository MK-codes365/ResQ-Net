"""
ResQ-Net: Unified System Launcher
Launches the FastAPI Tactical Backend on port 8000 and the Vite GIS Dashboard on port 5173.
"""
import subprocess
import sys
import os
import time

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    print("=" * 70)
    print("  ResQ-Net: AI-Powered Disaster Survivor Localization & Rescue Prioritization")
    print("  Dual-Modality Remote Sensing & Hydrodynamic Fleet Dispatch")
    print("=" * 70)

    # 1. Start FastAPI backend
    print("\n[1/2] Starting FastAPI Intelligence Engine (Uvicorn on http://localhost:8000)...")
    backend_cmd = [sys.executable, "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
    backend_proc = subprocess.Popen(backend_cmd, cwd=root_dir)

    # Wait for backend to initialize
    time.sleep(3)

    # 2. Start Vite Frontend
    print("\n[2/2] Starting React Tactical GIS Command Center (Vite on http://localhost:5173)...")
    frontend_dir = os.path.join(root_dir, "frontend")
    frontend_cmd = ["npm.cmd" if os.name == "nt" else "npm", "run", "dev"]
    frontend_proc = subprocess.Popen(frontend_cmd, cwd=frontend_dir)

    print("\n" + "=" * 70)
    print("  SYSTEM READY:")
    print("  * Tactical GIS Web Dashboard : http://localhost:5173")
    print("  * FastAPI OpenAPI Docs       : http://localhost:8000/docs")
    print("  Press Ctrl+C to terminate both servers.")
    print("=" * 70 + "\n")

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nShutting down ResQ-Net services...")
        backend_proc.terminate()
        frontend_proc.terminate()
        print("System shutdown complete.")

if __name__ == "__main__":
    main()
