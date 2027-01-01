# Interactive QML Lab

<div class="section-model model-chip" aria-hidden="true"></div>

This plan covers 24 publishing days, starting when the first lesson goes live. All interactive activities below are planned.

Available now: [Vision Lab](../image/vision.md) and [architecture comparison](architectures.md).

## Learning sequence

- [M01 · Data and controls](#m01)
- [M02 · Classical path](#m02)
- [M03 · Quantum encoding](#m03)
- [M04 · Circuit and measurement](#m04)
- [M05 · Hybrid architectures](#m05)
- [M06 · Loss and optimization](#m06)
- [M07 · Training and robustness](#m07)
- [M08 · Evaluation and reproduction](#m08)

## M01

**Data and controls**

| Day | Interaction and expected output | Status |
|---|---|---|
| D01 | Select a noisy 4×4 image and seed → reproduce its pixels and label | Planned |
| D02 | Inspect train, validation and test IDs → verify zero overlap | Planned |
| D03 | Adjust the contrast threshold on validation data → freeze the baseline | Planned |

## M02

**Classical path**

| Day | Interaction and expected output | Status |
|---|---|---|
| D04 | Slide a 2×2 window → highlight its four source pixels | Planned |
| D05 | Change a classical kernel → recompute one feature map cell by hand | Planned |
| D06 | Pool features and vary the classifier bias → inspect the predicted probability | Planned |

## M03

**Quantum encoding**

| Day | Interaction and expected output | Status |
|---|---|---|
| D07 | Scale a pixel into a rotation angle → check both endpoints | Planned |
| D08 | Map four pixels to four wires → trace a selected pixel to its gate | Planned |
| D09 | Switch row, column and diagonal pairing → display the affected connections | Planned |

## M04

**Circuit and measurement**

| Day | Interaction and expected output | Status |
|---|---|---|
| D10 | Toggle entangling gates → compare joint probabilities | Planned |
| D11 | Select a measured wire → derive its Z expectation from probabilities | Planned |
| D12 | Repeat finite-shot sampling → compare estimates with the exact reference | Planned |

## M05

**Hybrid architectures**

| Day | Interaction and expected output | Status |
|---|---|---|
| D13 | Freeze the quantum filter → identify the weights updated in the classical head | Planned |
| D14 | Enable trainable patch QCNN angles → trace a feature into the prediction | Planned |
| D15 | Switch CNN–QNN and QCQ paths → label tensor shapes at each boundary | Planned |

## M06

**Loss and optimization**

| Day | Interaction and expected output | Status |
|---|---|---|
| D16 | Change the target and prediction → calculate binary cross-entropy | Planned |
| D17 | Shift one eligible rotation → check the gradient against finite differences | Planned |
| D18 | Step the optimizer → show updated weights, new prediction and loss before and after | Planned |

## M07

**Training and robustness**

| Day | Interaction and expected output | Status |
|---|---|---|
| D19 | Replay epochs → plot training and validation loss and accuracy | Planned |
| D20 | Sweep readout error at fixed shots → compare with zero noise | Planned |
| D21 | Sweep shots at fixed noise → report spread and total measurement cost | Planned |

## M08

**Evaluation and reproduction**

| Day | Interaction and expected output | Status |
|---|---|---|
| D22 | Compare frozen models on paired test splits → report per-seed differences and uncertainty | Planned |
| D23 | Export JSON → record revision, seed, split IDs, parameters, layout, shots, noise and history | Planned |
| D24 | Reload the run in both languages → verify predictions within declared tolerance on desktop and mobile | Planned |

## Daily publication checklist

Take the next ID in order. Create matching pages such as `qml/d01.md` in both languages. Include the question, prerequisite, fixed input, adjustable control, steps, reference output, interpretation, limitation and one exercise with an answer.

Label analytical calculations, live simulation and replay. Test reset, keyboard controls, mobile layout and bilingual output parity on the same input. After both strict builds pass, link the ID to the lesson and record the publication date and test evidence in the status cell. Keep failed checks in review.

By D18 a learner should be able to trace a full training step. By D24 a saved run should be reproducible. Real-world datasets and audio follow this initial sequence.
