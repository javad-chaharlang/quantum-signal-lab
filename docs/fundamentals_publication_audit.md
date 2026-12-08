# Fundamentals curriculum: final publication audit

Scope: first bilingual teaching edition, chapters 01–20. The published scientific
package remains v0.6.0; the learning site is a separate documentation deployment.

## Verified baseline

- All 20 chapter pairs exist and contain 157 independent Python examples.
- English and Persian Python blocks are identical, and all 40 chapter pages link
  to their executed chapter notebook and adjacent chapters where applicable.
- Chapter 20 PR #65: [CI](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/47777703328)
  and [bilingual site](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/47777703289)
  succeeded. The capstone was executed against the installed released package,
  not just the working-tree implementation.
- Main commit `42042c0f39f29da301ae3a172a64f31d74e478e6`:
  [CI](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/47778120609)
  recorded 544 passing tests on each of Python 3.10, 3.11 and 3.12; package coverage
  was 84%. Its successful bilingual build and deployment are
  [here](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/47778120486).

## Regression checks

The audit adds a complete-curriculum test and checks every chapter route in
Chromium, in both languages and at 390px/1280px. It checks language, computed
reading direction, visible heading, downloadable executed notebook, absence of
notebook error outputs, and page-level horizontal overflow. Existing homepage
design and 17 interactive explorer tests remain mandatory.

## Scope and limits

These are first-edition university-oriented learning chapters, not an exhaustive
graduate textbook or a claim that every cited algorithm has been fully
implemented. Chapter 13 illustrates Shor's classical order postprocessing;
Chapter 14 introduces QSVT through a bounded scalar example; Chapter 17 includes
conceptual discussion of more advanced codes; Chapter 18 compares other
frameworks conceptually. No paid hardware run, production QML classifier,
cryptographic proof, independent peer review or scientific superiority claim
is implied. Browser regression and screenshots do not replace manual visual
and pedagogical review.

Public entry points:
[English](https://javad-chaharlang.github.io/quantum-signal-lab/fundamentals/) ·
[Persian](https://javad-chaharlang.github.io/quantum-signal-lab/fa/fundamentals/).

## Repeating the public Practical Edition check

Run the public-site check after a successful Pages deployment and compare results
with the intended release SHA. The check requests every public chapter and its
linked executed notebook in both languages at 390px and 1280px. It verifies
language and reading direction, notebook execution, matching Python examples,
numbered output panels, browser errors and document overflow. It reports
mounted interactive experiment counts separately; their presence is not a
substitute for interaction, scientific or instructional acceptance tests.

```bash
python -m pip install playwright
python -m playwright install chromium
python scripts/audit_public_fundamentals.py --report artifacts/public-audit.json
```

On 2026-12-08, the 20 English and 20 Persian pages and linked executed
notebooks were publicly reachable. Each language had 157 executed code examples
and all examples had inline output panels. An independent Chromium pass
recorded 76/80 route-viewport checks. English chapters 05, 06, 07 and 12 had
page widths of 393, 395, 410 and 401 pixels at a 390-pixel viewport, caused by
long inline mathematics. Injecting the candidate stylesheet into those live
pages reduced each to 390 pixels; the Persian equivalents already fit and
continued to fit. That injection is not a public deployment. The final gate is
a successful Pages job followed by an unmodified live audit. Scientific and
educational review should remain marked separately per chapter.

## Explanatory coverage revision

Baseline for the editorial review: `c3157d7` on `main`. All 20 chapters
were read as paired Persian and English sources. The existing chapters had
mathematical definitions, 157 executable examples, and exercises. A recurring
gap was the step between a formula and what the learner should calculate or
look for in a result. The revised pages supply that step for all 171 numbered
sections in each language, including the numbered interactive labs. Six
additional labs now have a concrete comparison or a predicted result. The
introductory text in chapters 07, 13, and 14 now prepares readers for the
sequence of calculations in those chapters.

| Chapter | Numbered sections revised in each language | Coverage added |
| --- | ---: | --- |
| 01 · Introduction | 6 | Path interference, signed amplitudes, shot variation, Bell readout, and what an address register lets us observe |
| 02 · Mathematics | 7 | Complex-plane quadrants, projection, matrix classification, index order, rotations, sampling uncertainty, and SVD energy |
| 03 · Quantum mechanics | 7 | A circuit that links the postulates, normalized measurement branches, expectations, time evolution, uncertainty, and partial trace |
| 04 · Qubits | 8 | Normalization, both kinds of phase, Pauli readout, the Bloch ball, qutrits, and decoding intensity |
| 05 · Quantum phenomena | 8 | Recombining coherent amplitudes, Bell correlations, fringe visibility, cloning, no-signalling, and phase kickback |
| 06 · Registers | 8 | Register indexing, Bell decoding, loss in GHZ and W, Schmidt coefficients, cleanup, and classical bit mapping |
| 07 · Gates | 10 | Matrix columns, phases, rotation axes, controlled phases, exchange, Toffoli and Fredkin, open controls, and Clifford conjugation |
| 08 · Circuits | 9 | Composing and undoing circuits, half-adders, clean oracles, multiplexing, parameter sweeps, feed-forward, and compiler costs |
| 09 · Measurement | 9 | Basis choice, joint outcomes, measurement instruments, counts, shot budgets, address coverage, tomography, and shadows |
| 10 · Information | 9 | Ensemble equivalence, entropy, distinguishability, noisy channels, accessible information, and CHSH |
| 11 · Protocols | 9 | Teleportation branches, Bell encoding and swapping, overlap tests, BB84 sifting, E91 statistics, and network loss |
| 12 · Encoding | 11 | Choosing a representation, signed data, invertible angles, conditional probabilities, feature maps, operator encoding, and padding |
| 13 · Fundamental algorithms | 11 | Oracle interfaces, explicit interference patterns, Simon constraints, Grover iteration count, QFT and QPE, order finding, and QAE |
| 14 · Advanced algorithms | 9 | Measured energy, MaxCut, parameter shift, adiabatic gaps, Trotter error, walks, HHL readout, and scalar-to-matrix transformations |
| 15 · Hardware | 10 | Logical qubits, selectivity and leakage, ion and photon models, conditional interactions, routing, lifetimes, and calibration |
| 16 · Noise | 8 | Basis-dependent errors, depolarizing parameters, damping, readout asymmetry, coherent accumulation, leakage, and readout bias |
| 17 · Mitigation and correction | 8 | Readout correction, extrapolation bias, signed sampling, symmetry yield, code syndromes, and logical failure |
| 18 · Programming | 8 | Reproducible runs, binding and mapping, simulation choices, primitive outputs, layout, interchange, and experiment records |
| 19 · Resources | 8 | Input size, synthesis and scheduling, ancilla cost, structure of the data, simultaneous uncertainty, and paired comparisons |
| 20 · Specializations | 8 | Audio and image contracts, coherent operations, hiding distortion, matched ML baselines, erasures, and reconstruction coverage |

The teaching examples use the assumptions stated next to each result. The
gate chapter explains what happens to amplitudes before predicting readout.
The algorithm chapters follow the preparation, transformation, and measured
output, with oracle cost treated separately from circuit construction.
Application chapters connect their metrics to the unit of observation and
the treatment of missing data.

Verification references include [Qiskit bit ordering](https://quantum.cloud.ibm.com/docs/en/qiskit/bit-ordering),
[IBM's Grover derivation](https://quantum.cloud.ibm.com/learning/en/courses/fundamentals-of-quantum-algorithms/grover-algorithm/grover-algorithm-description),
and the [QSVT paper](https://arxiv.org/abs/1806.01838).

The local candidate passed 574 Python tests and the JavaScript analytic model
suite. All 157 original examples ran through the chapter notebook builder
with an in-process IPython runner, producing both languages' notebook and
output artifacts. Both MkDocs strict builds succeeded.

### Coverage after the fundamentals

The wider learning site was inventoried in both languages for subject coverage
and the type of exercise it offers.

| Learning track | Evidence in the current material |
| --- | --- |
| Quantum audio and imaging | Six method lessons have a mathematical model, a worked encoding, executable code, reconstruction and validation evidence, and an exercise. |
| Interactive representation lab | A common mathematical model and three guided investigations cover bit words, intensity encodings, and address occupancy. |
| Audio and image workshops | Two executable, matched reconstruction protocols compare conditional quality and coverage. |
| Coherent processing | The operations lesson has one executable demonstration and concentrates on the reversible operation model. It has no separate graded exercise or interactive activity on that page. |
| Research and benchmarks | The comparison pages explain metrics and point to benchmark protocols and evidence. They serve as research references. |

The editorial changes in this revision cover the 20 fundamentals chapters and
their study map. The specialization tracks were checked for coverage and
chapter-to-lab continuity.

## Final teaching and interaction review

The independent baseline was the live bilingual site from commit `4ab27d6`.
The review covered both chapter texts, formula layout, worked examples,
exercise/solution pairs, executable notebooks and interactive results.

| Finding across the curriculum | Resolution |
| --- | --- |
| Correctly rendered chapters could still lack a guided interactive investigation. Chapter 15 had three for eight examples. | Use all eight reviewed hardware investigations, including trapped-ion entanglement, dual-rail optics, conditional phase, spin precession and routing. Each states the ideal-model assumption. |
| All 149 exercise answers per language were visible next to their questions. | Separate the questions from a keyboard-operable solution disclosure in every chapter. The capstone exercises ask for concrete encodings, reconstruction metrics and decisions. |
| Range controls lacked a shared visible current value, and long code outputs had no explicit labeled keyboard focus. | Show slider values next to their labels, keep them synchronized with keyboard changes and resets, and give scrolling output a visible focus style and its localized output label. |
| The capstone image panel described global samples as local shots. A fixed seed could not demonstrate a missing address at one shot. | Label the total shot budget across the four addresses. Seeds 42 and 4096 give observed-zero and unobserved cases at the same one-shot budget. |
| The reconstruction panels used color to convey missing pixels and omitted a side-by-side reference in the quality experiment. | Give each value or erasure a visible label, display the reference beside the reconstruction, and preserve the address order in both languages. |
| The amplitude-estimation example used radians in a section where phase-estimation output is expressed in turns. The resource estimate could be read as a necessary sample minimum. | State both units for QAE eigenphases and identify the per-address sample bound as sufficient. |

The browser investigations are analytical or synthetic teaching models.
Displayed execution panels are actual notebook text. The 157 investigations
and 157 executed examples in each language are checked separately.
