"""Small reproducible patch QCNN experiment. Run with python -m qseb.vision."""

import json

import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Operator
from scipy.optimize import minimize


def bars(n, rng):
    """Balanced noisy 4x4 images with one bright horizontal (-1) or vertical (+1) line."""
    if n < 2 or n % 2:
        raise ValueError("Use a positive even sample count")
    y = rng.permutation(np.tile([-1, 1], n // 2))
    x = np.zeros((n, 4, 4))
    for image, label, line in zip(x, y, rng.integers(4, size=n), strict=True):
        if label == 1:
            image[:, line] = 1
        else:
            image[line, :] = 1
    return np.clip(x + rng.normal(0, 0.38, x.shape), 0, 1), y


def patches(images):
    """Four disjoint 2x2 patches, each flattened in row-major order."""
    x = np.asarray(images, dtype=float)
    if (
        x.ndim != 3
        or x.shape[1:] != (4, 4)
        or not np.isfinite(x).all()
        or np.any((x < 0) | (x > 1))
    ):
        raise ValueError("Expected finite (n,4,4) images in [0,1]")
    return x.reshape(-1, 2, 2, 2, 2).transpose(0, 1, 3, 2, 4).reshape(-1, 4, 4)


def kernel(theta):
    """Apply shared pair filters, retain wires 0 and 2, then pool onto wire 0."""
    a, b, c, d = theta
    qc = QuantumCircuit(4)
    for i in (0, 2):
        qc.ry(a, i)
        qc.ry(b, i + 1)
        qc.cx(i + 1, i)
    qc.ry(c, 0)
    qc.ry(d, 2)
    qc.cx(2, 0)
    return qc


def encode(p):
    """Batch amplitudes for Ry(pi*x) on wires 0..3, little endian."""
    p = p.reshape(-1, 4)
    state = np.ones((len(p), 1))
    for angle in (p * np.pi / 2).T:
        state = np.hstack([state * np.cos(angle[:, None]), state * np.sin(angle[:, None])])
    return state


def readout(state, theta):
    """Exact Pauli Z expectation on wire zero for each patch."""
    u = Operator(kernel(theta)).data.real
    observable = u.T @ (np.tile([1, -1], 8)[:, None] * u)
    return np.sum((state @ observable) * state, axis=1).reshape(-1, 4).clip(-1, 1)


def measure(z, rng, shots=256, flip=0.0):
    """Sample independent symmetric readout flips. No gate noise."""
    if not isinstance(shots, int) or shots <= 0 or not 0 <= flip <= 1:
        raise ValueError("Invalid shots or flip probability")
    return 2 * rng.binomial(shots, (1 + (1 - 2 * flip) * z) / 2) / shots - 1


def experiment(seed=42):
    """Train on 80 generated images and score 40 independent images once."""
    rng = np.random.default_rng(seed)
    train, y = bars(80, rng)
    test, truth = bars(40, rng)
    initial = rng.normal(size=4)
    result = {}
    for name in ("cnn", "fixed_quanvolution", "patch_qcnn"):
        p = patches(train)
        state = encode(p)

        def features(w, p=p, state=state, name=name):
            if name == "cnn":
                return np.maximum(p @ w, 0)
            return readout(state, w)

        def score(z, w):
            return w[4] * z.mean(axis=1) + w[5]

        def loss(w, features=features, score=score):
            return np.logaddexp(0, -y * score(features(w[:4]), w)).mean() + 0.001 * (w @ w)

        fixed = name == "fixed_quanvolution"
        bounds = [(v, v) if fixed else (None, None) for v in initial] + [(None, None)] * 2
        fit = minimize(
            loss,
            np.r_[initial, 1.0, 0.0],
            method="L-BFGS-B",
            bounds=bounds,
            options={"maxiter": 100},
        )
        w = fit.x
        held = patches(test)
        z = features(w[:4], held, encode(held))

        def accuracy(z, w=w, score=score):
            return float(np.mean(np.where(score(z, w) >= 0, 1, -1) == truth))

        row = {
            "accuracy": accuracy(z),
            "loss_before": float(loss(np.r_[initial, 1.0, 0.0])),
            "loss_after": float(fit.fun),
            "evaluations": int(fit.nfev),
            "converged": bool(fit.success),
            "trainable": 2 if fixed else 6,
            "weights": w.tolist(),
        }
        if name != "cnn":
            qc = QuantumCircuit(4)
            for i in range(4):
                qc.ry(np.pi / 2, i)
            qc.compose(kernel(w[:4]), inplace=True)
            row.update(depth=qc.depth(), cx=int(qc.count_ops()["cx"]), qubits=4)
            for flip in (0.0, 0.05):
                samples = [accuracy(measure(z, rng, flip=flip)) for _ in range(30)]
                row[f"accuracy_256shots_flip_{flip}"] = {
                    "mean": float(np.mean(samples)),
                    "sd": float(np.std(samples)),
                }
        result[name] = row
    return {"seed": seed, "models": result}


if __name__ == "__main__":
    print(json.dumps(experiment(), indent=2, allow_nan=False))
