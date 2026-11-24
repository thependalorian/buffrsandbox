"""Wrap a kubectl call and measure how long a minimal Kata workspace pod takes from submit to running, with cold vs warm and N iterations.

This is the boot-time measurement for gate 2 (docs/IMPLEMENTATION_PLAN.md W19, gate 2).
The target is ~150-300 ms per the Kata slack/command run cited in DEC-35, but the number
must come from a real cluster with Kata and a warm image. Without a running cluster the
harness only reports the command it would run.

Two fields are read, both more honest than .status.startTime for this target:

- running ms:  submit -> .status.containerStatuses[0].state.running.startedAt  (the guest
  kernel + shim start and the container process is reachable)
- ready ms:    submit -> the Ready condition observed true (the container is usable, which is
  what a researcher hitting the URL actually waits for)

Cold runs include image pull on a node that does not already have the image; warm runs pre-pull
the image first and then measure. A cold pull will dwarf the Kata boot, so single numbers without
cold/warm are misleading.
"""
from __future__ import annotations

import ast
import json
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from statistics import mean, median, stdev

NAMESPACE = "workspace-demo"
POD_YAML = Path(__file__).resolve().parent / "k8s" / "workspace-untrusted-pod.yaml"
LABEL_SELECTOR = "workload=untrusted"
ITERATIONS = 5

PREFETCH_IMAGE = "codercom/code-server:4.136.2"


def _run(cmd: list[str], *, capture: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, capture_output=capture, text=True, check=False)


def cluster_available() -> bool:
    p = _run(["kubectl", "cluster-info"])
    return p.returncode == 0


def namespace_exists() -> bool:
    p = _run(["kubectl", "get", "namespace", NAMESPACE, "-o", "name"])
    return p.returncode == 0 and NAMESPACE in p.stdout


def ensure_namespace() -> subprocess.CompletedProcess[str]:
    if namespace_exists():
        return _run(["kubectl", "get", "namespace", NAMESPACE])
    return _run(["kubectl", "create", "namespace", NAMESPACE])


def prefetch_image() -> subprocess.CompletedProcess[str]:
    """Pull the image onto the current node before a warm run."""
    return _run(["kubectl", "run", "prefetch", "--image", PREFETCH_IMAGE,
                 "-n", NAMESPACE, "--rm", "-i", "--restart=Never",
                 "--attach=false"], check=False) if cluster_available() else subprocess.CompletedProcess[str](args=[], returncode=1)


def apply_pod() -> subprocess.CompletedProcess[str]:
    return _run(["kubectl", "apply", "-f", str(POD_YAML), "-n", NAMESPACE])


def pod_ready() -> bool:
    p = _run(
        ["kubectl", "get", "pod", "-l", LABEL_SELECTOR, "-n", NAMESPACE,
         "-o", "jsonpath={.items[0].status.conditions[?(@.type=='Ready')].status}"],
    )
    return p.returncode == 0 and p.stdout.strip() == "True"


def running_started_at_epoch_ns() -> int | None:
    """.status.containerStatuses[0].state.running.startedAt as epoch nanoseconds."""
    p = _run(
        ["kubectl", "get", "pod", "-l", LABEL_SELECTOR, "-n", NAMESPACE,
         "-o", "jsonpath={.items[0].status.containerStatuses[0].state.running.startedAt}"],
    )
    if p.returncode != 0 or not p.stdout.strip():
        return None
    try:
        t = datetime.datetime.fromisoformat(p.stdout.strip().replace("Z", "+00:00"))
        return int(t.timestamp() * 1_000_000_000)
    except Exception:
        return None


def submit_epoch_ns() -> int:
    return time.time_ns()


def poll_until_ready_or_running(deadline_ns: int):
    """Return (running_ns, ready_ns). ready_ns may be None if deadline passes before Ready."""
    running_ns = None
    ready_ns = None
    while time.time_ns() < deadline_ns:
        ns = running_started_at_epoch_ns()
        if ns is not None and running_ns is None:
            running_ns = ns
        if pod_ready() and ready_ns is None:
            ready_ns = time.time_ns()
            break
        time.sleep(0.05)
    return running_ns, ready_ns


def record_one(warm: bool, prefetch: bool) -> dict:
    ensure_namespace()
    if warm and prefetch:
        _ = prefetch_image()
    submit_ns = submit_epoch_ns()
    rc = apply_pod()
    deadline_ns = submit_ns + 30_000_000_000  # 30 s budget per attempt
    running_ns, ready_ns = poll_until_ready_or_running(deadline_ns)
    elapsed_running_ms = None if running_ns is None else (running_ns - submit_ns) / 1_000_000
    elapsed_ready_ms = None if ready_ns is None else (ready_ns - submit_ns) / 1_000_000
    return {
        "warm": warm,
        "before_pull": prefetch,
        "ok": rc.returncode == 0 and running_ns is not None,
        "running_ms": elapsed_running_ms,
        "ready_ms": elapsed_ready_ms,
        "pod_yaml": str(POD_YAML),
        "when_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }


def measurement() -> dict:
    if not cluster_available():
        return {
            "ok": False,
            "reason": "no cluster",
            "command": f"kubectl apply -f {POD_YAML} -n {NAMESPACE}",
            "hint": "measure running.startedAt and Ready, not .status.startTime; pre-pull the image for warm runs and run N iterations",
        }

    results = []
    # Warm: prefetch once, then iterate
    results.append(record_one(warm=True, prefetch=True))
    for _ in range(ITERATIONS - 1):
        results.append(record_one(warm=True, prefetch=False))

    # Cold: let the node pull on first use; no prefetch
    results.append(record_one(warm=False, prefetch=False))
    for _ in range(ITERATIONS - 1):
        results.append(record_one(warm=False, prefetch=False))

    warm_running = [r["running_ms"] for r in results if r["warm"] and r["running_ms"] is not None]
    warm_ready = [r["ready_ms"] for r in results if r["warm"] and r["ready_ms"] is not None]
    cold_running = [r["running_ms"] for r in results if not r["warm"] and r["running_ms"] is not None]
    cold_ready = [r["ready_ms"] for r in results if not r["warm"] and r["ready_ms"] is not None]

    def stats(seq):
        if not seq:
            return None
        s = {
            "n": len(seq),
            "min_ms": min(seq),
            "max_ms": max(seq),
            "mean_ms": mean(seq),
            "median_ms": median(seq),
        }
        if len(seq) >= 2:
            try:
                s["stdev_ms"] = stdev(seq)
            except Exception:
                s["stdev_ms"] = None
        return s

    return {
        "ok": True,
        "target_low_ms": 150,
        "target_high_ms": 300,
        "warm_running": stats(warm_running),
        "warm_ready": stats(warm_ready),
        "cold_running": stats(cold_running),
        "cold_ready": stats(cold_ready),
        "in_target_warm_running": (stats(warm_running) is not None) and (
            150 <= stats(warm_running)["mean_ms"] <= 300
        ),
        "iterations": ITERATIONS,
        "pod_yaml": str(POD_YAML),
    }


if __name__ == "__main__":
    r = measurement()
    if not r.get("ok"):
        print(json.dumps(r, indent=2))
        sys.exit(1)
    print(json.dumps(r, indent=2))
    sys.exit(0)
