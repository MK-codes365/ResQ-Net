
import os, sys, math, random, json
import numpy as np
from dataclasses import dataclass
from typing import List, Dict, Any, Tuple

# Set random seeds for reproducibility
SEEDS = [42, 101, 2024, 7, 88, 314, 555, 777, 999, 1337]

# ----------------- EXPERIMENT A: TOPSIS PRIORITIZATION -----------------
def run_experiment_a():
    results = {}
    scales = [10, 25, 50, 100]
    methods = ['FIFO', 'Nearest-Cluster-First', 'Population-Only', 'TOPSIS (Ours)']
    
    weights = {'pop': 0.32, 'depth': 0.26, 'vuln': 0.20, 'isol': 0.14, 'dist': 0.08}
    
    for N in scales:
        results[N] = {m: {'p1_first_pct': [], 'avg_wait_min': [], 'p1_wait_min': [], 'window_compliance': []} for m in methods}
        for seed in SEEDS:
            rng = np.random.RandomState(seed)
            # Generate N clusters
            clusters = []
            for i in range(N):
                pop = rng.randint(4, 35)
                depth = round(rng.uniform(0.1, 2.5), 2)
                vuln = round(rng.uniform(0.1, 0.95), 2)
                isol = round(rng.uniform(1.0, 18.0), 1)
                dist = round(rng.uniform(800.0, 9500.0), 1)
                
                # Synthetic Ground Truth Urgency
                raw_urgency = (pop/35.0)*0.32 + (depth/2.5)*0.26 + vuln*0.20 + (isol/18.0)*0.14 + (1.0 - dist/9500.0)*0.08
                is_p1 = (depth > 1.2 and vuln > 0.45) or (pop > 20 and depth > 0.8) or raw_urgency > 0.60
                clusters.append({
                    'id': f'C{i}', 'pop': pop, 'depth': depth, 'vuln': vuln,
                    'isol': isol, 'dist': dist, 'is_p1': is_p1, 'raw_urgency': raw_urgency,
                    'time_window_hrs': 2.5 if is_p1 else 6.0
                })
            
            p1_count = sum(1 for c in clusters if c['is_p1'])
            
            # Method 1: FIFO (natural order)
            fifo_order = list(range(N))
            
            # Method 2: Nearest First (sort by dist asc)
            nearest_order = sorted(range(N), key=lambda i: clusters[i]['dist'])
            
            # Method 3: Population Only (sort by pop desc)
            pop_order = sorted(range(N), key=lambda i: -clusters[i]['pop'])
            
            # Method 4: TOPSIS
            # Normalize decision matrix
            X = np.array([[c['pop'], c['depth'], c['vuln'], c['isol'], c['dist']] for c in clusters])
            norm_X = X / np.sqrt((X**2).sum(axis=0))
            W = np.array([weights['pop'], weights['depth'], weights['vuln'], weights['isol'], weights['dist']])
            V = norm_X * W
            
            # Ideal best & worst (Benefit: max, Cost: min for dist)
            pis = np.array([V[:,0].max(), V[:,1].max(), V[:,2].max(), V[:,3].max(), V[:,4].min()])
            nis = np.array([V[:,0].min(), V[:,1].min(), V[:,2].min(), V[:,3].min(), V[:,4].max()])
            
            s_plus = np.sqrt(((V - pis)**2).sum(axis=1))
            s_minus = np.sqrt(((V - nis)**2).sum(axis=1))
            closeness = s_minus / (s_plus + s_minus + 1e-9)
            topsis_order = sorted(range(N), key=lambda i: -closeness[i])
            
            order_dict = {
                'FIFO': fifo_order,
                'Nearest-Cluster-First': nearest_order,
                'Population-Only': pop_order,
                'TOPSIS (Ours)': topsis_order
            }
            
            for m, order in order_dict.items():
                top_30_pct_count = max(1, int(0.3 * N))
                rescued_top_30 = [clusters[idx] for idx in order[:top_30_pct_count]]
                p1_rescued_early = sum(1 for c in rescued_top_30 if c['is_p1'])
                p1_pct = (p1_rescued_early / max(1, p1_count)) * 100.0
                
                # Simulate waiting times (cumulative travel + rescue time)
                wait_times = []
                p1_waits = []
                cum_time = 0.0
                compliance_count = 0
                for rank, idx in enumerate(order):
                    c = clusters[idx]
                    service_time = 12.0 + c['pop'] * 1.5 # minutes
                    transit_time = (c['dist'] / 1000.0) / 35.0 * 60.0 # 35 km/h avg
                    cum_time += (transit_time / (rank+1)**0.3 + service_time)
                    wait_times.append(cum_time)
                    if c['is_p1']:
                        p1_waits.append(cum_time)
                        if cum_time <= c['time_window_hrs'] * 60.0:
                            compliance_count += 1
                
                results[N][m]['p1_first_pct'].append(p1_pct)
                results[N][m]['avg_wait_min'].append(np.mean(wait_times))
                results[N][m]['p1_wait_min'].append(np.mean(p1_waits) if p1_waits else 0)
                results[N][m]['window_compliance'].append((compliance_count / max(1, p1_count)) * 100.0)
                
    return results

print('Running Experiment A...')
res_a = run_experiment_a()
for n in [10, 25, 50, 100]:
    print(f'=== Scale N={n} ===')
    for m in res_a[n]:
        p1 = np.mean(res_a[n][m]['p1_first_pct'])
        w_all = np.mean(res_a[n][m]['avg_wait_min'])
        w_p1 = np.mean(res_a[n][m]['p1_wait_min'])
        comp = np.mean(res_a[n][m]['window_compliance'])
        print(f'{m:25s} | P1 Rescued Early: {p1:5.1f}% | Avg Wait: {w_all:6.1f}m | P1 Wait: {w_p1:6.1f}m | Compliance: {comp:5.1f}%')
