import sys, os
sys.path.insert(0, '.')
from backend.app.pipeline.mission_orchestrator import MissionOrchestrator

print(">>> Initializing MissionOrchestrator...")
orch = MissionOrchestrator(data_dir="data/test_scenario")
print(">>> MissionOrchestrator initialized successfully!")

status = orch.get_mission_status()
print(f"Theater: {status['mission_theater']}")
print(f"Total Stranded: {status['total_stranded_victims']}")
print(f"Triage Summary: {status['triage_summary']}")

print("\n>>> Generating Rescue Fleet Dispatch...")
missions = orch.dispatch_rescue_fleet(max_missions=3)
print(f"Missions Created: {len(missions)}")
for m in missions:
    print(f"  * [{m['vehicle_name']}] from {m['depot_name']}: {m['total_distance_km']} km, {m['total_duration_minutes']} min, Evacuating {m['total_victims_evacuated']} people")

print("\n>>> Simulating Water Level Rise to 2.5m...")
rise_res = orch.simulate_water_rise(2.5)
print(f"New Water Rise: {rise_res['new_water_rise_m']}m")
print(f"Critical P1 Cases Now: {rise_res['critical_p1_count']}")
print(f"Submerged Road Segments: {rise_res['road_telemetry']['submerged_segments']}")
print("\n>>> ALL TESTS PASSED SUCCESSFULLY!")
