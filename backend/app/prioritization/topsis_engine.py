"""
ResQ-Net Humanitarian Triage Engine: Multi-Criteria Decision Analysis (MCDA).
Implements the rigorous TOPSIS (Technique for Order of Preference by Similarity to Ideal Solution) algorithm
to rank disaster survivor clusters by operational urgency.
"""
from dataclasses import dataclass, asdict
from typing import List, Dict, Any, Tuple
import math
import numpy as np

from backend.app.config import (
    TOPSIS_CRITERIA_WEIGHTS,
    TRIAGE_P1_CRITICAL_THRESHOLD,
    TRIAGE_P2_URGENT_THRESHOLD
)


@dataclass
class SurvivorClusterProfile:
    """Standardized multi-criteria evaluation record for a localized survivor cluster."""
    cluster_id: str
    name: str
    lat: float
    lon: float
    stranded_count: int            # Estimated individuals in cluster (Benefit criterion)
    water_depth_meters: float      # Local floodwater depth (Benefit criterion)
    vulnerability_ratio: float     # Ratio of infants/elderly/injured [0.0 - 1.0] (Benefit criterion)
    isolation_hours: float         # Duration cut off from power/supplies (Benefit criterion)
    access_distance_meters: float  # Network transit distance from nearest depot (Cost criterion)
    structural_floors: int
    is_evacuated: bool = False


@dataclass
class TriageAssessmentResult:
    """Final prioritization output for an evaluated cluster."""
    cluster_id: str
    name: str
    lat: float
    lon: float
    stranded_count: int
    water_depth_meters: float
    vulnerability_ratio: float
    isolation_hours: float
    access_distance_meters: float
    urgency_score: float           # TOPSIS Closeness Coefficient scaled to [0, 100]
    triage_level: str              # "P1_IMMEDIATE", "P2_URGENT", "P3_DELAYED"
    triage_badge_color: str        # "#ef4444" (Red), "#f59e0b" (Amber), "#10b981" (Green)
    separation_ideal_best: float   # S_plus
    separation_ideal_worst: float  # S_minus
    rank: int = 0
    is_evacuated: bool = False


class TOPSISTriageEngine:
    """
    Mathematical engine implementing the full TOPSIS decision matrix algorithm.
    """

    def __init__(self, criteria_weights: Dict[str, float] = None):
        self.weights = criteria_weights or TOPSIS_CRITERIA_WEIGHTS
        # Criterion direction: True for Benefit (higher is more urgent), False for Cost (lower distance is preferred)
        self.criteria_directions = {
            "stranded_count": True,
            "submersion_risk": True,
            "vulnerability_index": True,
            "isolation_hours": True,
            "access_distance_penalty": False  # Cost criterion
        }

    def evaluate_clusters(self, clusters: List[SurvivorClusterProfile]) -> List[TriageAssessmentResult]:
        """
        Executes TOPSIS multi-criteria ranking over all candidate survivor clusters.
        Returns clusters sorted from highest urgency (Rank 1) to lowest.
        """
        if not clusters:
            return []

        active_clusters = [c for c in clusters if not c.is_evacuated]
        evacuated_clusters = [c for c in clusters if c.is_evacuated]

        if not active_clusters:
            # All clusters evacuated
            return [
                TriageAssessmentResult(
                    cluster_id=c.cluster_id,
                    name=c.name,
                    lat=c.lat,
                    lon=c.lon,
                    stranded_count=c.stranded_count,
                    water_depth_meters=c.water_depth_meters,
                    vulnerability_ratio=c.vulnerability_ratio,
                    isolation_hours=c.isolation_hours,
                    access_distance_meters=c.access_distance_meters,
                    urgency_score=0.0,
                    triage_level="P3_DELAYED",
                    triage_badge_color="#10b981",
                    separation_ideal_best=0.0,
                    separation_ideal_worst=0.0,
                    rank=i + 1,
                    is_evacuated=True
                )
                for i, c in enumerate(evacuated_clusters)
            ]

        # 1. Construct Raw Decision Matrix X (M x 5)
        # Columns: [stranded_count, submersion_risk, vulnerability_index, isolation_hours, access_distance_penalty]
        raw_matrix = []
        for c in active_clusters:
            row = [
                float(c.stranded_count),
                float(c.water_depth_meters),
                float(c.vulnerability_ratio),
                float(c.isolation_hours),
                float(c.access_distance_meters)
            ]
            raw_matrix.append(row)

        X = np.array(raw_matrix, dtype=np.float64)
        m, n = X.shape

        # 2. Vector Normalization: r_ij = x_ij / sqrt(sum_k x_kj^2)
        col_norms = np.sqrt(np.sum(X ** 2, axis=0))
        # Handle zero-variance / zero-norm edge case
        col_norms[col_norms == 0.0] = 1.0
        R = X / col_norms

        # 3. Weighted Normalized Matrix: V = w_j * r_ij
        weight_vector = np.array([
            self.weights["stranded_count"],
            self.weights["submersion_risk"],
            self.weights["vulnerability_index"],
            self.weights["isolation_hours"],
            self.weights["access_distance_penalty"]
        ], dtype=np.float64)

        # Normalize weights so sum = 1.0
        weight_vector = weight_vector / np.sum(weight_vector)
        V = R * weight_vector

        # 4. Determine Positive-Ideal Solution (A+) and Negative-Ideal Solution (A-)
        ideal_best = np.zeros(n)
        ideal_worst = np.zeros(n)

        # Column indices: 0, 1, 2, 3 are Benefit; 4 is Cost
        for j in range(n):
            is_benefit = (j != 4)
            if is_benefit:
                ideal_best[j] = np.max(V[:, j])
                ideal_worst[j] = np.min(V[:, j])
            else:
                # Cost criterion (access distance): lower is ideal for rapid accessibility
                ideal_best[j] = np.min(V[:, j])
                ideal_worst[j] = np.max(V[:, j])

        # 5. Calculate Euclidean Separation Distances S+ and S-
        diff_best = V - ideal_best
        diff_worst = V - ideal_worst

        S_plus = np.sqrt(np.sum(diff_best ** 2, axis=1))
        S_minus = np.sqrt(np.sum(diff_worst ** 2, axis=1))

        # 6. Relative Closeness Coefficient: C_i = S_minus / (S_plus + S_minus)
        denom = S_plus + S_minus
        denom[denom == 0.0] = 1e-9
        closeness = S_minus / denom

        # Scale to [0, 100]
        urgency_scores = closeness * 100.0

        # 7. Package and categorize triage results
        results = []
        for i, c in enumerate(active_clusters):
            score = round(float(urgency_scores[i]), 1)
            if score >= TRIAGE_P1_CRITICAL_THRESHOLD:
                level = "P1_IMMEDIATE"
                color = "#ef4444"  # Critical Red
            elif score >= TRIAGE_P2_URGENT_THRESHOLD:
                level = "P2_URGENT"
                color = "#f59e0b"  # Urgent Amber
            else:
                level = "P3_DELAYED"
                color = "#10b981"  # Delayed Green

            results.append(TriageAssessmentResult(
                cluster_id=c.cluster_id,
                name=c.name,
                lat=c.lat,
                lon=c.lon,
                stranded_count=c.stranded_count,
                water_depth_meters=c.water_depth_meters,
                vulnerability_ratio=c.vulnerability_ratio,
                isolation_hours=c.isolation_hours,
                access_distance_meters=c.access_distance_meters,
                urgency_score=score,
                triage_level=level,
                triage_badge_color=color,
                separation_ideal_best=round(float(S_plus[i]), 4),
                separation_ideal_worst=round(float(S_minus[i]), 4),
                is_evacuated=False
            ))

        # Sort by urgency descending
        results.sort(key=lambda r: r.urgency_score, reverse=True)
        for rank_idx, r in enumerate(results, start=1):
            r.rank = rank_idx

        # Append evacuated clusters at the end
        for c in evacuated_clusters:
            results.append(TriageAssessmentResult(
                cluster_id=c.cluster_id,
                name=c.name,
                lat=c.lat,
                lon=c.lon,
                stranded_count=c.stranded_count,
                water_depth_meters=c.water_depth_meters,
                vulnerability_ratio=c.vulnerability_ratio,
                isolation_hours=c.isolation_hours,
                access_distance_meters=c.access_distance_meters,
                urgency_score=0.0,
                triage_level="P3_DELAYED",
                triage_badge_color="#94a3b8",
                separation_ideal_best=0.0,
                separation_ideal_worst=0.0,
                rank=len(results) + 1,
                is_evacuated=True
            ))

        return results
