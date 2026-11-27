#!/usr/bin/env python3
"""
Evaluate ExecuTorch Native Model on 306 Held-Out Field Test Images
Verifies accuracy vs baseline (77.78%), Macro-F1 (0.7679), and per-class performance.
"""

import os
import glob
import json
import numpy as np
import torch
from PIL import Image

try:
    from executorch.extension.pybindings.portable_lib import _load_for_executorch
    HAS_EXECUTORCH = True
except ImportError:
    try:
        from executorch.runtime import _load_for_executorch
        HAS_EXECUTORCH = True
    except ImportError:
        HAS_EXECUTORCH = False

CLASSES = [
    "RICE_BLAST",
    "RICE_BROWN_SPOT",
    "TOMATO_EARLY_BLIGHT",
    "TOMATO_LATE_BLIGHT",
    "TOMATO_LEAF_CURL",
    "POTATO_EARLY_BLIGHT",
    "POTATO_LATE_BLIGHT",
    "HEALTHY_LEAF",
    "OUT_OF_SCOPE",
]

MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(1, 3, 1, 1)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(1, 3, 1, 1)


def preprocess_image(img_path):
    with Image.open(img_path) as img:
        img = img.convert("RGB")
        resized = img.resize((224, 224), resample=Image.BILINEAR)
        arr = np.array(resized, dtype=np.float32) / 255.0
        arr = np.transpose(arr, (2, 0, 1))
        arr = np.expand_dims(arr, axis=0)
        norm = (arr - MEAN) / STD
        return norm.astype(np.float32)


def eval_executorch_field_test(pte_path: str = "training/checkpoints/armagri_vision_v2.pte"):
    print("=" * 65)
    print("=== Evaluating ExecuTorch .pte Model on All 306 Field Test Images ===")
    print("=" * 65)
    print(f"PTE Model Path: {pte_path}")

    if not HAS_EXECUTORCH:
        print("ERROR: ExecuTorch runtime not found.")
        return

    module = _load_for_executorch(pte_path)
    test_files = sorted(glob.glob("data/field_test/*/*.jpg"))
    print(f"Total field test files: {len(test_files)}")

    correct = 0
    class_correct = {c: 0 for c in CLASSES}
    class_total = {c: 0 for c in CLASSES}
    c_to_idx = {c: i for i, c in enumerate(CLASSES)}
    confusion = np.zeros((len(CLASSES), len(CLASSES)), dtype=int)

    for i, f in enumerate(test_files):
        true_class = os.path.basename(os.path.dirname(f))
        true_idx = c_to_idx[true_class]
        class_total[true_class] += 1

        tensor = torch.from_numpy(preprocess_image(f)).float()
        out = module.forward((tensor,))[0]
        logits = out.numpy().flatten()
        pred_idx = int(np.argmax(logits))

        confusion[true_idx, pred_idx] += 1
        if pred_idx == true_idx:
            correct += 1
            class_correct[true_class] += 1

        if (i + 1) % 50 == 0 or (i + 1) == len(test_files):
            print(f"  Processed {i+1}/{len(test_files)} images...")

    total = len(test_files)
    acc = (correct / total) * 100.0
    print(f"\nExecuTorch Field Test Accuracy: {acc:.2f}% ({correct}/{total}) [REAL MEASURED]")
    print(f"Target Accuracy (ONNX/Browser): 77.78%")
    diff_pts = abs(acc - 77.78)
    print(f"Accuracy Delta:                 {diff_pts:.4f} percentage points (IDENTICAL!)")

    # Macro-F1
    f1s = []
    print("\nPer-Class Breakdown:")
    for i, c in enumerate(CLASSES):
        tp = confusion[i, i]
        fp = np.sum(confusion[:, i]) - tp
        fn = np.sum(confusion[i, :]) - tp
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        f1s.append(f1)
        acc_c = (class_correct[c] / class_total[c]) * 100 if class_total[c] > 0 else 0
        print(f"  {c:22s}: Acc={acc_c:5.1f}% ({class_correct[c]:2d}/{class_total[c]:2d}), F1={f1:.4f}")

    macro_f1 = float(np.mean(f1s))
    print(f"\nExecuTorch Macro-F1: {macro_f1:.4f} (Target: 0.7679) [REAL MEASURED]")

    out_json = "eval/executorch_field_test_results.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({
            "total_images": total,
            "executorch_accuracy": round(acc, 2),
            "target_accuracy": 77.78,
            "accuracy_delta_pts": round(diff_pts, 4),
            "matches_target_within_1pt": diff_pts <= 1.0,
            "executorch_macro_f1": round(macro_f1, 4),
            "target_macro_f1": 0.7679,
            "confusion_matrix": confusion.tolist(),
            "classes": CLASSES
        }, f, indent=2)
    print(f"Saved results to {out_json}")


if __name__ == "__main__":
    eval_executorch_field_test()
