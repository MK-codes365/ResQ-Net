import json
import numpy as np

with open('exp_results.json') as f:
    data = json.load(f)

print('=== EXPERIMENT A ===')
for n in ['10', '25', '50', '100']:
    print(f'-- Scale N = {n} --')
    for m in ['FIFO', 'Nearest-First', 'Population-Only', 'TOPSIS (Ours)']:
        v = data['exp_a'][n][m]
        p1 = f"{np.mean(v['p1_first']):.1f} ± {np.std(v['p1_first']):.1f}"
        avg_w = f"{np.mean(v['avg_wait']):.1f} ± {np.std(v['avg_wait']):.1f}"
        p1_w = f"{np.mean(v['p1_wait']):.1f} ± {np.std(v['p1_wait']):.1f}"
        comp = f"{np.mean(v['comp']):.1f} ± {np.std(v['comp']):.1f}"
        print(f"{m:18s} & ${p1}$ & ${avg_w}$ & ${p1_w}$ & ${comp}$ \\\\")

print('\n=== EXPERIMENT B ===')
for sc in data['exp_b']:
    print(f'-- {sc} --')
    for m in data['exp_b'][sc]:
        v = data['exp_b'][sc][m]
        dist = f"{np.mean(v['dist_km']):.1f}"
        time = f"{np.mean(v['time_min']):.1f} ± {np.std(v['time_min']):.1f}"
        avoid = f"{np.mean(v['avoided']):.1f}"
        stran = f"{np.mean(v['stranded']):.1f}"
        fail = f"{np.mean(v['fail_rate']):.1f}"
        print(f"{m:25s} & ${dist}$ & ${time}$ & ${avoid}$ & ${stran}$ & ${fail}\\%$ \\\\")

print('\n=== EXPERIMENT C ===')
for t in data['exp_c']:
    print(f'-- {t} --')
    for m in data['exp_c'][t]:
        v = data['exp_c'][t][m]
        time = f"{np.mean(v['time_min']):.1f} ± {np.std(v['time_min']):.1f}"
        unserv = f"{np.mean(v['unserved']):.1f}"
        util = f"{np.mean(v['util_pct']):.1f}\\%"
        viols = f"{np.mean(v['window_viols']):.1f}\\%"
        print(f"{m:32s} & ${time}$ & ${unserv}$ & ${util}$ & ${viols}$ \\\\")

print('\n=== EXPERIMENT D ===')
for cfg in data['exp_d']:
    v = data['exp_d'][cfg]
    evac = f"{np.mean(v['evac_time']):.1f} ± {np.std(v['evac_time']):.1f}"
    p1 = f"{np.mean(v['p1_time']):.1f} ± {np.std(v['p1_time']):.1f}"
    stran = f"{np.mean(v['stranded']):.1f}"
    succ = f"{np.mean(v['success_rate']):.1f} ± {np.std(v['success_rate']):.1f}\\%"
    print(f"{cfg:50s} & ${evac}$ & ${p1}$ & ${stran}$ & ${succ}$ \\\\")
