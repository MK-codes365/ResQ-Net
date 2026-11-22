import json
import numpy as np

with open('d:/ResQ Net/exp_results.json') as f:
    data = json.load(f)

print("="*80)
print("TABLE I: EXPERIMENT A (TOPSIS Prioritization Benchmark)")
print("="*80)
for n in ['10', '25', '50', '100']:
    print(f"% Scale N = {n}")
    for m in ['FIFO', 'Nearest-First', 'Population-Only', 'TOPSIS (Ours)']:
        v = data['exp_a'][n][m]
        p1 = f"{np.mean(v['p1_first']):.1f} \\pm {np.std(v['p1_first']):.1f}"
        avg_w = f"{np.mean(v['avg_wait']):.1f} \\pm {np.std(v['avg_wait']):.1f}"
        p1_w = f"{np.mean(v['p1_wait']):.1f} \\pm {np.std(v['p1_wait']):.1f}"
        comp = f"{np.mean(v['comp']):.1f} \\pm {np.std(v['comp']):.1f}"
        name = f"\\textbf{{{m}}}" if "TOPSIS" in m else m
        if "TOPSIS" in m:
            p1 = f"\\mathbf{{{p1}}}"
            p1_w = f"\\mathbf{{{p1_w}}}"
            comp = f"\\mathbf{{{comp}}}"
        elif "Nearest" in m:
            avg_w = f"\\mathbf{{{avg_w}}}"
        print(f"& {name:22s} & ${p1}$ & ${avg_w}$ & ${p1_w}$ & ${comp}$ \\\\")
    if n != '100':
        print("\\midrule")

print("\n" + "="*80)
print("TABLE II: TOPSIS CRITERIA SENSITIVITY ANALYSIS")
print("="*80)
for c, vals in data['sensitivity'].items():
    crit_label = {
        'Pop': '$C_1$ (Headcount)',
        'Depth': '$C_2$ (Flood Depth)',
        'Vuln': '$C_3$ (Vulnerability)',
        'Isol': '$C_4$ (Isolation Time)',
        'Dist': '$C_5$ (Depot Distance)'
    }[c]
    r_p = f"{vals['rho_plus']:.4f}"
    r_m = f"{vals['rho_minus']:.4f}"
    s_p = f"{vals['p1_stab_plus']:.1f}\\%"
    s_m = f"{vals['p1_stab_minus']:.1f}\\%"
    print(f"{crit_label:25s} & ${r_p}$ & ${r_m}$ & ${s_p}$ & ${s_m}$ \\\\")

print("\n" + "="*80)
print("TABLE III: EXPERIMENT B (Hydrodynamic Routing)")
print("="*80)
for sc in data['exp_b']:
    print(f"% Scenario: {sc}")
    for m in data['exp_b'][sc]:
        v = data['exp_b'][sc][m]
        dist = f"{np.mean(v['dist_km']):.1f}"
        time = f"{np.mean(v['time_min']):.1f} \\pm {np.std(v['time_min']):.1f}"
        avoid = f"{np.mean(v['avoided']):.1f}"
        stran = f"{np.mean(v['stranded']):.1f}"
        fail = f"{np.mean(v['fail_rate']):.1f}"
        name = f"\\textbf{{{m}}}" if "ResQ-Net" in m else m
        if "ResQ-Net" in m:
            stran = f"\\mathbf{{{stran}}}"
            fail = f"\\mathbf{{{fail}\\%}}"
            if "S3" in sc or "S4" in sc:
                time = f"\\mathbf{{{time}}}"
        print(f"& {name:32s} & ${dist}$ & ${time}$ & ${avoid}$ & ${stran}$ & ${fail}\\%$ \\\\")
    print("\\midrule")

print("\n" + "="*80)
print("TABLE IV: EXPERIMENT C (M-DCVRPTW Fleet Optimization)")
print("="*80)
for t in data['exp_c']:
    print(f"% Configuration: {t}")
    for m in data['exp_c'][t]:
        v = data['exp_c'][t][m]
        time = f"{np.mean(v['time_min']):.1f} \\pm {np.std(v['time_min']):.1f}"
        unserv = f"{np.mean(v['unserved']):.1f}"
        util = f"{np.mean(v['util_pct']):.1f}\\%"
        viols = f"{np.mean(v['window_viols']):.1f}\\%"
        name = f"\\textbf{{{m}}}" if "Ours" in m else m
        if "Ours" in m:
            time = f"\\mathbf{{{time}}}"
            unserv = f"\\mathbf{{{unserv}}}"
            util = f"\\mathbf{{{util}}}"
            viols = f"\\mathbf{{{viols}}}"
        print(f"& {name:38s} & ${time}$ & ${unserv}$ & ${util}$ & ${viols}$ \\\\")
    print("\\midrule")

print("\n" + "="*80)
print("TABLE V: EXPERIMENT D (Component Ablation Study)")
print("="*80)
for cfg in data['exp_d']:
    v = data['exp_d'][cfg]
    evac = f"{np.mean(v['evac_time']):.1f} \\pm {np.std(v['evac_time']):.1f}"
    p1 = f"{np.mean(v['p1_time']):.1f} \\pm {np.std(v['p1_time']):.1f}"
    stran = f"{np.mean(v['stranded']):.1f}"
    succ = f"{np.mean(v['success_rate']):.1f} \\pm {np.std(v['success_rate']):.1f}\\%"
    name = f"\\textbf{{{cfg}}}" if "Config D" in cfg else cfg
    if "Config D" in cfg:
        evac = f"\\mathbf{{{evac}}}"
        p1 = f"\\mathbf{{{p1}}}"
        stran = f"\\mathbf{{{stran}}}"
        succ = f"\\mathbf{{{succ}}}"
    print(f"{name:55s} & ${evac}$ & ${p1}$ & ${stran}$ & ${succ}$ \\\\")

print("\n" + "="*80)
print("SECTION V: MAHANADI DELTA CASE STUDY")
print("="*80)
for k, v in data['case_study'].items():
    print(f"{k:35s}: Evac = {v['evac_mean']:.1f} ± {v['evac_std']:.1f} min | Stranded = {v['stranded_mean']:.1f}")

b1 = data['case_study']['Baseline 1 (FIFO)']['evac_mean']
b2 = data['case_study']['Baseline 2 (Static Dijkstra)']['evac_mean']
rq = data['case_study']['ResQ-Net (Full Framework)']['evac_mean']
red_b1 = ((b1 - rq) / b1) * 100.0
red_b2 = ((b2 - rq) / b2) * 100.0
print(f"Latency reduction vs FIFO: {red_b1:.1f}%")
print(f"Latency reduction vs Static Dijkstra: {red_b2:.1f}%")
