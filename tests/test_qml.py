import numpy as np
import pytest
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

from qseb.qml import MODELS, WIRING, compare, contrast, parity_head, predict, wire
from qseb.vision import bars


def test_direction():
    x = np.zeros((1, 4, 4))
    x[:, :, 2] = 1
    assert contrast(x)[0] > 0
    assert contrast(x.transpose(0, 2, 1))[0] < 0
    p = np.arange(16).reshape(1, 4, 4) / 15
    for name, ids in WIRING.items():
        np.testing.assert_array_equal(wire(p, name)[0, 0], np.array([0, 1, 4, 5])[list(ids)] / 15)
    with pytest.raises(ValueError):
        wire(x, "bad")
    with pytest.raises(ValueError):
        predict(x, [], "bad")


def test_readout_against_qiskit():
    z = np.array([[0.2, 0.9], [-1.2, 0.45]])
    theta = np.array([0.3, -0.1])
    for angles, result in zip(z + theta, parity_head(z, theta), strict=True):
        circuit = QuantumCircuit(2)
        circuit.ry(angles[0], 0)
        circuit.ry(angles[1], 1)
        circuit.cx(1, 0)
        assert result == pytest.approx(
            2 * Statevector.from_instruction(circuit).probabilities([0])[0] - 1
        )


def test_replay():
    rng = np.random.default_rng(42)
    bars(80, rng)
    x, y = bars(40, rng)
    result = compare()
    assert set(result["models"]) == set(MODELS)
    for name, row in result["models"].items():
        logits = predict(x, row["weights"], name)
        assert np.mean(np.where(logits >= 0, 1, -1) == y) == row["accuracy"]
        assert row["loss_after"] <= row["loss_before"] + 1e-8
