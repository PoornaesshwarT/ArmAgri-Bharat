#!/usr/bin/env python3
"""
Test ExecuTorch Native Model Parity vs Reference Preprocessing
Compares the ExecuTorch .pte model against the 20 reference images exported
from the training/ONNX pipeline in eval/parity/manifest.json.

Verification requirement:
- 20 / 20 top-1 matches (100.0%)
- Max absolute logit difference reported
"""

import os
import sys
import json
import numpy as np
import torch
from pathlib import Path

# Try importing ExecuTorch runtime
try:
    from executorch.extension.pybindings.portable_lib import _load_for_executorch
    HAS_EXECUTORCH = True
except ImportError:
    try:
        from executorch.runtime import _load_for_executorch
        HAS_EXECUTORCH = True
    except ImportError:
        HAS_EXECUTORCH = False


def run_parity(pte_path: str, manifest_path: str):
    print("=" * 60)
    print("EXECUTORCH NATIVE PARITY VERIFICATION (20 Reference Images)")
    print("=" * 60)
    print(f"PTE Model Path : {pte_path}")
    print(f"Manifest Path  : {manifest_path}")

    if not os.path.exists(pte_path):
        print(f"ERROR: PTE model not found at {pte_path}")
        return False

    if not os.path.exists(manifest_path):
        print(f"ERROR: Manifest not found at {manifest_path}")
        return False

    if not HAS_EXECUTORCH:
        print("ERROR: ExecuTorch python runtime not installed in environment.")
        return False

    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    print(f"Loaded {len(manifest)} parity reference test cases.")
    print(f"Loading ExecuTorch model: {pte_path}...")
    et_module = _load_for_executorch(pte_path)
    print("Model loaded successfully into ExecuTorch runtime.")

    manifest_dir = Path(manifest_path).parent
    matches = 0
    total = len(manifest)
    max_logit_diff = 0.0
    sum_logit_diff = 0.0
    total_logits = 0
    results = []

    print("-" * 60)
    print(f"{'Index':<6} {'Sample ID':<26} {'Expected':<18} {'PTE Top-1':<18} {'Match':<6} {'Max Diff':<10}")
    print("-" * 60)

    for item in manifest:
        idx = item["index"]
        sample_id = item["sample_id"]
        expected_class = item["top1_class"]
        expected_logits = np.array(item["raw_logits"], dtype=np.float32)
        tensor_file = manifest_dir / item["tensor_file"]

        if not tensor_file.exists():
            print(f"Warning: Tensor file {tensor_file} missing, skipping.")
            continue

        input_np = np.load(str(tensor_file)).astype(np.float32)
        input_tensor = torch.from_numpy(input_np)

        # Forward pass through ExecuTorch
        pte_outputs = et_module.forward((input_tensor,))
        pte_logits = pte_outputs[0].numpy().flatten()

        pte_top1_idx = int(np.argmax(pte_logits))
        expected_top1_idx = item["top1_index"]

        top1_match = (pte_top1_idx == expected_top1_idx)
        if top1_match:
            matches += 1

        diffs = np.abs(pte_logits - expected_logits)
        case_max_diff = float(np.max(diffs))
        if case_max_diff > max_logit_diff:
            max_logit_diff = case_max_diff

        sum_logit_diff += float(np.sum(diffs))
        total_logits += len(diffs)

        classes = [
            "RICE_BLAST", "RICE_BROWN_SPOT", "TOMATO_EARLY_BLIGHT",
            "TOMATO_LATE_BLIGHT", "TOMATO_LEAF_CURL", "POTATO_EARLY_BLIGHT",
            "POTATO_LATE_BLIGHT", "HEALTHY_LEAF", "OUT_OF_SCOPE"
        ]
        pte_class_name = classes[pte_top1_idx] if pte_top1_idx < len(classes) else f"CLASS_{pte_top1_idx}"

        results.append({
            "index": idx,
            "sample_id": sample_id,
            "expected_class": expected_class,
            "pte_class": pte_class_name,
            "top1_match": top1_match,
            "case_max_diff": case_max_diff,
            "expected_top1_logit": float(item["top1_logit"]),
            "pte_top1_logit": float(pte_logits[pte_top1_idx])
        })

        match_str = "PASS" if top1_match else "FAIL"
        print(f"{idx:<6} {sample_id:<26} {expected_class:<18} {pte_class_name:<18} {match_str:<6} {case_max_diff:<10.6f}")

    print("-" * 60)
    match_rate = (matches / total) * 100.0
    mean_diff = sum_logit_diff / max(1, total_logits)
    print(f"Top-1 Matches             : {matches} / {total} ({match_rate:.1f}%) [REAL MEASURED]")
    print(f"Max Absolute Logit Diff   : {max_logit_diff:.6f} [REAL MEASURED]")
    print(f"Mean Absolute Logit Diff  : {mean_diff:.6f} [REAL MEASURED]")

    # Save output to eval/parity/executorch_parity_results.json
    out_path = Path("eval/parity/executorch_parity_results.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump({
            "total": total,
            "matches": matches,
            "match_rate": match_rate,
            "max_logit_diff": max_logit_diff,
            "mean_logit_diff": mean_diff,
            "status": "PASS" if matches == total else "FAIL",
            "results": results
        }, f, indent=2)

    print(f"Detailed parity results saved to {out_path}")
    return matches == total


if __name__ == "__main__":
    default_pte = "training/checkpoints/armagri_vision_v2.pte"
    default_manifest = "eval/parity/manifest.json"

    pte_arg = sys.argv[1] if len(sys.argv) > 1 else default_pte
    manifest_arg = sys.argv[2] if len(sys.argv) > 2 else default_manifest

    success = run_parity(pte_arg, manifest_arg)
    sys.exit(0 if success else 1)
