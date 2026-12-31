"""Quantum Signal Lab: matched image experiments with explicit patch wiring."""

import json

import numpy as np
from scipy.optimize import minimize

from .vision import bars, encode, patches, readout

WIRING = {"rows": (0, 1, 2, 3), "columns": (0, 2, 1, 3), "diagonals": (0, 3, 1, 2)}
MODELS = (*WIRING, "cnn2", "cnn_qnn", "qcq")


def wire(images, layout):
    """Select the physical pixel on each logical wire before the first pooling step."""
    if layout not in WIRING:
        raise ValueError(f"Unknown layout: {layout}")
    return patches(images)[..., list(WIRING[layout])]


def parity_head(z, theta):
    """Exact Z0 after Ry(z_i + theta_i) and CX(1,0) on a fresh two-qubit register."""
    return np.prod(np.cos(z + theta), axis=1)


def _prepare(x, model):
    p = wire(x, model if model in WIRING else "rows")
    return p if model.startswith("cnn") else encode(p)


def _logits(x, w, model):
    if model in WIRING:
        return readout(x, w[:4]).mean(axis=1) * w[4] + w[5]
    if model == "qcq":
        maps = readout(x, w[:4])
        # Classical pooling across top and bottom pairs, followed by angle re-encoding.
        angles = np.pi / 2 * maps.reshape(-1, 2, 2).mean(axis=2)
        return w[6] * parity_head(angles, w[4:6]) + w[7]
    h = np.maximum(x @ w[:8].reshape(4, 2), 0).mean(axis=1)
    if model == "cnn2":
        return h @ w[8:10] + w[10]
    return w[10] * parity_head(np.pi / 2 * np.tanh(h), w[8:10]) + w[11]


def predict(images, weights, model):
    """Return one signed logit per image using a stored model row."""
    if model not in MODELS:
        raise ValueError(f"Unknown model: {model}")
    return _logits(_prepare(images, model), np.asarray(weights), model)


def _fit(model, train, y, test, truth, init):
    x = _prepare(train, model)

    def loss(w):
        return np.logaddexp(0, -y * _logits(x, w, model)).mean() + 0.001 * (w @ w)

    fit = minimize(loss, init, method="L-BFGS-B", options={"maxiter": 100})
    scores = predict(test, fit.x, model)
    return dict(
        weights=fit.x.tolist(),
        parameters=len(init),
        loss_before=float(loss(init)),
        loss_after=float(fit.fun),
        converged=bool(fit.success),
        evaluations=int(fit.nfev),
        accuracy=float(np.mean(np.where(scores >= 0, 1, -1) == truth)),
        cx_per_image=12 if model in WIRING else {"cnn2": 0, "cnn_qnn": 1, "qcq": 13}[model],
    )


def contrast(images):
    """Vertical lines vary more along the width than along the height."""
    patches(images)
    return np.abs(np.diff(images, axis=2)).mean(axis=(1, 2)) - np.abs(np.diff(images, axis=1)).mean(
        axis=(1, 2)
    )


def compare(seed=42):
    """Use one identical split for all models, matching the original vision experiment."""
    rng = np.random.default_rng(seed)
    train, y = bars(80, rng)
    test, truth = bars(40, rng)
    q = rng.normal(size=4)
    filters = rng.normal(size=8)
    init = {name: np.r_[q, 1.0, 0.0] for name in WIRING}
    init.update(
        cnn2=np.r_[filters, 1.0, -1.0, 0.0],
        cnn_qnn=np.r_[filters, 0.3, -0.3, 1.0, 0.0],
        qcq=np.r_[q, 0.3, -0.3, 1.0, 0.0],
    )
    return {
        "seed": seed,
        "contrast_accuracy": float(np.mean(np.where(contrast(test) >= 0, 1, -1) == truth)),
        "models": {m: _fit(m, train, y, test, truth, init[m]) for m in MODELS},
    }


if __name__ == "__main__":
    print(json.dumps([compare(i) for i in range(42, 47)], indent=2, allow_nan=False))
