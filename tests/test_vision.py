import numpy as np
import pytest
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

from qseb.vision import bars, encode, experiment, kernel, measure, patches, readout


def test_patches():
    image = np.arange(16).reshape(1, 4, 4) / 15
    p = patches(image)
    np.testing.assert_array_equal(p[0, 1], np.array([2, 3, 6, 7]) / 15)
    with pytest.raises(ValueError):
        patches(image * 2)


def test_reference():
    p = patches(np.random.default_rng(42).random((2, 4, 4)))
    theta = [0.1, -0.5, 0.3, 1.2]
    assert kernel(theta).count_ops()["cx"] == 3
    for patch, z in zip(p.reshape(-1, 4), readout(encode(p), theta).ravel(), strict=True):
        qc = QuantumCircuit(4)
        for i, x in enumerate(patch):
            qc.ry(np.pi * x, i)
        qc.compose(kernel(theta), inplace=True)
        p0 = Statevector.from_instruction(qc).probabilities([0])[0]
        assert z == pytest.approx(2 * p0 - 1, abs=1e-10)


def test_noise():
    rng = np.random.default_rng(9)
    z = np.array([1.0, -1.0])
    np.testing.assert_array_equal(measure(z, rng, flip=1.0), -z)
    with pytest.raises(ValueError):
        measure(z, rng, shots=0)
    with pytest.raises(ValueError):
        bars(3, rng)


def test_training():
    rows = experiment()["models"]
    assert len(rows) == 3
    for row in rows.values():
        assert 0 <= row["accuracy"] <= 1
        assert row["loss_after"] <= row["loss_before"] + 1e-7
    assert rows["fixed_quanvolution"]["trainable"] == 2
    assert rows["patch_qcnn"]["trainable"] == 6
