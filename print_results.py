import json
import numpy as np

with open("d:/ResQ Net/exp_results.json") as f:
    data = json.load(f)

print("=== EXPERIMENT A: TOPSIS PRIORITIZATION ===")
ea = data["exp_a"]
for n in ["10", "25", "50", "100"]:
    print(f"-- Scale N = {n} --")
    for m in ea[n]:
        p1 = f"{np.mean(ea[n][m]['p1_first']):.1f} +/- {np.std(ea[n][m]['p1_first']):.1f}"
        w_all = f"{np.mean(ea[n][m]['avg_wait']):.1f} +/- {np.std(ea[n][m]['avg_wait']):.1f}"
        w_p1 = f"{np.mean(ea[n][m]['p1_wait']):.1f} +/- {np.std(ea[n][m]['p1_wait']):.1f}"
        comp = f"{np.mean(ea[n][m]['comp']):.1f} +/- {np.std(ea[n][m]['comp']):.1f}"
        print(f"{m:20s} | P1 First: {p1:14s} | Avg Wait: {w_all:14s} | P1 Wait: {w_p1:14s} | Comp: {comp:14s}")

print("\n=== EXPERIMENT B: DYNAMIC HYDRODYNAMIC ROUTING ===")
eb = data["exp_b"]
for sc in eb:
    print(f"-- Scenario: {sc} --")
    for m in eb[sc]:
        dist = f"{np.mean(eb[sc][m]['dist_km']):.1f}"
        t = f"{np.mean(eb[sc][m]['time_min']):.1f} +/- {np.std(eb[sc][m]['time_min']):.1f}"
        av = f"{np.mean(eb[sc][m]['avoided']):.1f}"
        st = f"{np.mean(eb[sc][m]['stranded']):.1f}"
        fr = f"{np.mean(eb[sc][m]['fail_rate']):.1f}%"
        print(f"{m:25s} | Dist: {dist:5s}km | Time: {t:14s}m | Avoided: {av:4s} | Stranded: {st:3s} | Fail: {fr:6s}")

print("\n=== EXPERIMENT C: M-DCVRPTW FLEET OPTIMIZATION ===")
ec = data["exp_c"]
for t_name in ec:
    print(f"-- Configuration: {t_name} --")
    for m in ec[t_name]:
        t = f"{np.mean(ec[t_name][m]['time_min']):.1f} +/- {np.std(ec[t_name][m]['time_min']):.1f}"
        un = f"{np.mean(ec[t_name][m]['unserved']):.1f}"
        ut = f"{np.mean(ec[t_name][m]['util_pct']):.1f}%"
        vi = f"{np.mean(ec[t_name][m]['window_viols']):.1f}%"
        print(f"{m:32s} | Evac Time: {t:14s} | Unserved: {un:4s} | Util: {ut:6s} | Time Viol: {vi:6s}")

print("\n=== EXPERIMENT D: ABLATION STUDY ===")
ed = data["exp_d"]
for cfg in ed:
    ev = f"{np.mean(ed[cfg]['evac_time']):.1f} +/- {np.std(ed[cfg]['evac_time']):.1f}"
    p1 = f"{np.mean(ed[cfg]['p1_time']):.1f} +/- {np.std(ed[cfg]['p1_time']):.1f}"
    st = f"{np.mean(ed[cfg]['stranded']):.1f}"
    su = f"{np.mean(ed[cfg]['success_rate']):.1f} +/- {np.std(ed[cfg]['success_rate']):.1f}%"
    print(f"{cfg:55s} | Evac: {ev:14s} | P1: {p1:14s} | Stranded: {st:3s} | Success: {su:14s}")
