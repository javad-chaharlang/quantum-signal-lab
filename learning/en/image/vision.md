# Quantum Vision Lab

<div class="section-model model-chip" aria-hidden="true"></div>

Can a learned circuit recognize the direction of a noisy line? This teaching experiment isolates the effect of training a quantum filter by comparing it with the same filter held fixed.

## From pixels to a prediction

Each 4×4 image contains one bright horizontal or vertical line at a random position. Add independent Gaussian noise (standard deviation 0.38) and clip to [0, 1]. Each seed generates 80 training images and 40 independent test images with balanced labels.

1. Split each image into four non-overlapping 2×2 patches. Use row-major order. All models share one filter across patches.
2. The CNN computes a four-weight dot product and ReLU. The quantum models encode pixel x on its own wire with Ry(πx). This is local angle encoding, distinct from FRQI and NEQR.
3. Apply the same two Ry angles to pairs (0,1) and (2,3). CNOTs 1→0 and 3→2 combine each pair. Stop using wires 1 and 3. Rotate wires 0 and 2 independently, apply CNOT 2→0, and read Z on wire 0. This implements pooling by ignoring inactive wires. Each patch uses four qubits, three CNOTs and logical depth five including encoding, before transpilation.
4. Average the four patch responses. A learned scalar weight and bias give a logit. Predict vertical for a nonnegative logit. L-BFGS-B minimizes logistic loss plus 0.001 times the squared parameter norm using numerical derivatives. The fixed model freezes the four circuit angles. The other models update the filter and head together.

## Five independent runs

| Model | Parameters | Exact accuracy ± SD | 256 shots | 256 shots + 5% flip |
|---|---:|---:|---:|---:|
| CNN | 6 | 66.5% ± 7.7 pp | — | — |
| Fixed quanvolution | 2 | 58.5% ± 9.7 pp | 57.1% | 57.2% |
| Patch QCNN | 6 | 82.0% ± 9.9 pp | 81.1% | 81.2% |

Seeds 42–46 use identical splits across models within each run. SD is the population standard deviation in percentage points across runs. Exact simulation evaluates the local observable with Qiskit operators and NumPy. The tests cross-check it against Qiskit Statevector.

For each trained quantum model, sample each patch 256 times, repeating the test 30 times per seed and condition. The last column independently flips each measured bit with probability 0.05. This models symmetric readout errors only. Small increases can occur by sampling variation. These are simulated measurements, with no device execution or gate noise.

The CNN has just one filter. Five small synthetic splits cannot establish quantum advantage or generalization to natural images. Try varying the line contrast or adding a second classical filter before drawing conclusions.

## Reproduce from source

Use a fresh environment. The reference run used Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0 and Qiskit 2.6.3. The command line runs seed 42. The Python snippet reproduces all five runs. Numerical optimization can vary by platform.

```bash
git clone https://github.com/javad-chaharlang/quantum-signal-lab.git
cd quantum-signal-lab
python -m pip install -e ".[dev]"
python -m pytest tests/test_vision.py
python -m qseb.vision
```

```python
import json
from qseb.vision import experiment

runs = [experiment(seed) for seed in range(42, 47)]
print(json.dumps(runs, indent=2))
```

[Python](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/src/qseb/vision.py) · [JSON](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/results/vision/bars.json) · [Tests](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/tests/test_vision.py)
