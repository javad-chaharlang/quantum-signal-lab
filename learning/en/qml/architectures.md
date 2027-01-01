# QCNN wiring and hybrid architectures

<div class="section-model model-chip" aria-hidden="true"></div>

Number a 2×2 patch from 0 to 3 in row-major order. The first three variants of the [vision experiment](../image/vision.md) share four circuit angles and two classifier parameters. Only the first pairing changes.

| Model | First pair | Second pair |
|---|---|---|
| Rows | 0, 1 | 2, 3 |
| Columns | 0, 2 | 1, 3 |
| Diagonals | 0, 3 | 1, 2 |

## Forward pass and optimization

- **cnn2** uses two bias-free 2×2 filters, ReLU, spatial averaging and a linear classifier.
- **cnn_qnn** takes the two classical averages through tanh and scales by π/2 for angle encoding.
- **qcq** averages the four row-QCNN Z expectations in top and bottom pairs and scales by π/2. These classical values feed a fresh two-qubit register.
- Both hybrid heads add trainable offsets to two Ry rotations, then apply CX(1,0). The Z expectation on wire 0 equals the product of the two final angle cosines. The implementation uses this closed form, tested against Qiskit, followed by a learned scale and bias.

Classical L-BFGS-B uses numerical derivatives to update the filter and head together, minimizing training logistic loss plus 0.001 times the squared parameter norm. Test images never enter the optimizer.

## Exact simulation

| Model | Parameters | Logical CX per image | Accuracy % | SD in percentage points |
|---|---:|---:|---:|---:|
| `rows` | 6 | 12 | 82.0 | 9.92 |
| `columns` | 6 | 12 | 80.5 | 4.85 |
| `diagonals` | 6 | 12 | 91.0 | 3.74 |
| `cnn2` | 11 | 0 | 68.5 | 11.02 |
| `cnn_qnn` | 12 | 1 | 87.0 | 8.86 |
| `qcq` | 8 | 13 | 88.5 | 8.75 |
| `contrast` | 0 | 0 | 97.5 | 1.58 |

Each of seeds 42–46 uses the same 80 training and 40 held-out images for all models. SD is the population standard deviation across seeds. Logical gate counts exclude repetitions and hardware routing. Parameter budgets vary across families.

**The strongest baseline is a classical rule.** Compare mean absolute differences of adjacent pixels along width and height. Predict vertical when variation across width is at least as large. This uses prior knowledge of the task. These reused synthetic splits support exploration only. Confirming a selected architecture requires fresh data.

## Reproduce from source

```bash
git clone https://github.com/javad-chaharlang/quantum-signal-lab.git
cd quantum-signal-lab
python -m pip install -e ".[dev]"
python -m pytest tests/test_vision.py tests/test_qml.py
python -m qseb.qml
```

[Python](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/src/qseb/qml.py) · [JSON](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/results/qml/architectures.json) · [Tests](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/tests/test_qml.py)
