"""Latih MLP kecil untuk angka 8x8 dan ekspor bobotnya ke src/model/weights.json."""

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import affine_transform
from sklearn.datasets import load_digits
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier

SEED = 7
HIDDEN = (32, 16)
AUGMENT = 24
OUT = Path(__file__).resolve().parent.parent / "src" / "model" / "weights.json"


def augment(images: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Rotasi, geser, dan skala acak kecil pada tiap gambar 8x8."""
    out = np.empty_like(images)
    center = np.array([3.5, 3.5])
    for i, image in enumerate(images):
        angle = np.deg2rad(rng.uniform(-12, 12))
        scale = rng.uniform(0.9, 1.12, size=2)
        shear = rng.uniform(-0.12, 0.12)
        cos, sin = np.cos(angle), np.sin(angle)
        matrix = np.array([[cos, -sin], [sin, cos]]) @ np.array([[1, 0], [shear, 1]]) / scale
        shift = rng.uniform(-0.6, 0.6, size=2)
        offset = center - matrix @ (center + shift)
        out[i] = affine_transform(image, matrix, offset=offset, order=1)
    # Variasi ketebalan tinta.
    return np.clip(out * rng.uniform(0.85, 1.2, size=(len(out), 1, 1)), 0, 16)


def main() -> None:
    rng = np.random.default_rng(SEED)
    digits = load_digits()
    train_x, test_x, train_y, test_y = train_test_split(
        digits.images, digits.target, test_size=0.2, stratify=digits.target, random_state=SEED
    )

    batches = [train_x] + [augment(train_x, rng) for _ in range(AUGMENT)]
    x = np.concatenate(batches).reshape(-1, 64) / 16
    y = np.tile(train_y, len(batches))

    model = MLPClassifier(
        hidden_layer_sizes=HIDDEN,
        activation="relu",
        alpha=0.02,
        batch_size=128,
        learning_rate_init=1.5e-3,
        max_iter=60,
        early_stopping=True,
        n_iter_no_change=8,
        random_state=SEED,
    )
    model.fit(x, y)

    flat_test = test_x.reshape(-1, 64) / 16
    predicted = model.predict(flat_test)
    probs = model.predict_proba(flat_test)
    matrix = confusion_matrix(test_y, predicted)
    accuracy = float((predicted == test_y).mean())

    # Contoh per angka: jawaban benar dengan keyakinan median, bukan yang paling mudah.
    samples = []
    for digit in range(10):
        idx = np.flatnonzero((test_y == digit) & (predicted == digit))
        idx = idx[np.argsort(probs[idx, digit])]
        samples.append(test_x[idx[len(idx) // 2]].astype(int).ravel().tolist())

    payload = {
        "layers": [64, *HIDDEN, 10],
        "weights": [np.round(w, 4).ravel().tolist() for w in model.coefs_],
        "biases": [np.round(b, 4).tolist() for b in model.intercepts_],
        "samples": samples,
        "parity": [
            {"input": test_x[i].astype(int).ravel().tolist(), "probs": np.round(probs[i], 5).tolist()}
            for i in range(5)
        ],
        "metrics": {
            "accuracy": round(accuracy, 4),
            "testCount": int(len(test_y)),
            "trainCount": int(len(train_y)),
            "perClass": [
                {"correct": int(matrix[d, d]), "total": int(matrix[d].sum())} for d in range(10)
            ],
        },
    }
    OUT.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"akurasi uji {accuracy:.4f} dari {len(test_y)} gambar, {OUT.stat().st_size / 1024:.0f} KB")
    print([f"{matrix[d, d]}/{matrix[d].sum()}" for d in range(10)])


if __name__ == "__main__":
    main()
