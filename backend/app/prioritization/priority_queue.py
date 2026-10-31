"""
ResQ-Net Triage Priority Queue: Indexed Max-Binary Heap Data Structure.
Provides O(1) peek, O(log N) extract-max, and O(log N) dynamic priority key updates
for real-time humanitarian triage management.
"""
from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass

from backend.app.prioritization.topsis_engine import TriageAssessmentResult


@dataclass
class HeapNode:
    """Internal heap entry tracking cluster id, urgency score, and payload."""
    cluster_id: str
    urgency_score: float
    payload: TriageAssessmentResult


class IndexedMaxPriorityQueue:
    """
    Indexed Max-Heap with position lookup table for O(log N) dynamic priority updates.
    """

    def __init__(self):
        self.heap: List[HeapNode] = []
        self.index_map: Dict[str, int] = {}  # cluster_id -> heap array index

    def __len__(self) -> int:
        return len(self.heap)

    def is_empty(self) -> bool:
        return len(self.heap) == 0

    def _swap(self, i: int, j: int) -> None:
        """Swaps two heap elements and updates their position tracking in index_map."""
        self.heap[i], self.heap[j] = self.heap[j], self.heap[i]
        self.index_map[self.heap[i].cluster_id] = i
        self.index_map[self.heap[j].cluster_id] = j

    def _sift_up(self, idx: int) -> None:
        """Bubbles up an element with higher urgency score to maintain max-heap property."""
        parent = (idx - 1) // 2
        while idx > 0 and self.heap[idx].urgency_score > self.heap[parent].urgency_score:
            self._swap(idx, parent)
            idx = parent
            parent = (idx - 1) // 2

    def _sift_down(self, idx: int) -> None:
        """Pushes down an element with lower urgency score."""
        n = len(self.heap)
        while True:
            left = (2 * idx) + 1
            right = (2 * idx) + 2
            largest = idx

            if left < n and self.heap[left].urgency_score > self.heap[largest].urgency_score:
                largest = left
            if right < n and self.heap[right].urgency_score > self.heap[largest].urgency_score:
                largest = right

            if largest != idx:
                self._swap(idx, largest)
                idx = largest
            else:
                break

    def insert_or_update(self, cluster_id: str, urgency_score: float, payload: TriageAssessmentResult) -> None:
        """
        Inserts a new cluster or dynamically updates an existing cluster's priority in O(log N).
        """
        if cluster_id in self.index_map:
            idx = self.index_map[cluster_id]
            old_score = self.heap[idx].urgency_score
            self.heap[idx].urgency_score = urgency_score
            self.heap[idx].payload = payload

            if urgency_score > old_score:
                self._sift_up(idx)
            elif urgency_score < old_score:
                self._sift_down(idx)
        else:
            new_node = HeapNode(cluster_id=cluster_id, urgency_score=urgency_score, payload=payload)
            idx = len(self.heap)
            self.heap.append(new_node)
            self.index_map[cluster_id] = idx
            self._sift_up(idx)

    def peek_max(self) -> Optional[TriageAssessmentResult]:
        """Returns the highest urgency cluster without removal in O(1)."""
        if self.is_empty():
            return None
        return self.heap[0].payload

    def extract_max(self) -> Optional[TriageAssessmentResult]:
        """Removes and returns the highest urgency cluster in O(log N)."""
        if self.is_empty():
            return None

        max_node = self.heap[0]
        del self.index_map[max_node.cluster_id]

        if len(self.heap) == 1:
            self.heap.pop()
            return max_node.payload

        # Move last element to root and sift down
        last_node = self.heap.pop()
        self.heap[0] = last_node
        self.index_map[last_node.cluster_id] = 0
        self._sift_down(0)

        return max_node.payload

    def get_ranked_list(self) -> List[TriageAssessmentResult]:
        """Returns a snapshot of all active clusters sorted by urgency descending."""
        # Non-destructive sort copy
        sorted_nodes = sorted(self.heap, key=lambda n: n.urgency_score, reverse=True)
        return [n.payload for n in sorted_nodes]
