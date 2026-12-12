# QSL Visual Excellence & Mathematical Integrity — V1

**Status:** active; global design-system candidate in review. This document distinguishes observed evidence from work still pending.

## Verified baseline

- Repository: javad-chaharlang/quantum-signal-lab.
- Baseline main: 0155ec4871d8987e5ef31805f6474322f545bdd2.
- Exact-SHA CI: [run 48823229435](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/48823229435), completed successfully.
- Exact-SHA bilingual site build/deploy/public audit: [run 48823229274](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/48823229274), completed successfully.
- Screenshot artifact: [artifact 16546360241](https://github.com/javad-chaharlang/quantum-signal-lab/actions/runs/48823229274). The downloaded archive contains 4,900 PNG captures; this is generated coverage, not a claim that every image was manually inspected.

## Baseline manual visual review

All 20 chapter pages contain one standalone instructional SVG in each language. The earlier screenshot loop placed figure captures inside the MathJax-specific branch, which intentionally excludes Chapters 05 and 06; those chapters therefore had figure styling checks but no figure screenshots. The capture loop is now independent of the equation branch and records both the scrollable figure frame and the complete SVG image for all 20 chapters, in both languages, at 390px and 1280px, in default and slate schemes.

Ten representative interactive-panel captures were also inspected, including the Chapter 01 shot panel, Chapter 02 SVD panel, Chapter 09 measurement panel, and Chapter 14 HHL panel across mobile/desktop where available.

### Observations from the actual captures

1. The SVG artwork is generally crisp and its navy/teal visual language is coherent. Some labels in dense circuit and Bloch-sphere diagrams remain small at 390px; these require figure-specific redesign rather than indiscriminate scaling.
2. Chapter SVGs are currently rendered as ordinary image paragraphs. In the slate scheme, the page background remains visible around the pale SVG canvas, producing inconsistent dark framing. A shared, theme-aware figure surface is warranted.
3. Most practical panels have a functional but visually weak hierarchy: controls are bare labels, numerical output blocks have little separation from explanatory prose, and reset actions are smaller than the primary controls.
4. Dense mobile investigations can become unnecessarily tall. Chapter 02's three SVD matrix views are a concrete follow-up candidate; their numerical cells must remain readable if the layout is compacted.
5. Desktop prose remains justified. At widths up to 640px it intentionally becomes start-aligned because the prior screenshot review found stretched word spacing around inline mathematics. This is a readability exception, not an omitted justification fix.

## Global design-system candidate

The current branch introduces presentation-only changes to the identical English/Persian shared stylesheet:

- Theme-aware secondary plot color for the slate and default schemes.
- A clearer interactive-panel frame, accent edge, spacing and elevation.
- Individually grouped control fields with consistent input dimensions.
- A distinct numerical result surface and explanatory note treatment.
- Larger, consistent reset targets.
- Theme-aware common bar and SVG plot marks.
- Figure-card framing for instructional SVGs, with intrinsic image proportions preserved.
- A two-column mobile control grid between 360px and 640px; range controls keep a full-width row. Below 360px controls return to one column.

No quantum model, numerical calculation, scientific claim, Python example, notebook output, route, or homepage category is changed.

The browser regression checks computed styles for every chapter's interactive panels and its single instructional SVG figure in both languages and at 390px/1280px. Dense SVGs retain a readable 40rem minimum canvas inside a horizontally scrollable figure card; the mobile card includes a bilingual swipe hint. All 19 scrollable Persian instructional diagrams have an explicit LTR frame, while Persian article prose remains RTL; keyboard navigation and the initial left-origin position are checked. The test verifies positive rendered image dimensions, frame scroll coverage, panel/figure boundaries, result and control hierarchy, reset target size, and the compact mobile control layout. It captures both the visible frame and the complete vector figure, including Chapters 05 and 06. The existing interaction, notebook, equation, typography, and page-overflow checks remain intact.

## Mathematical-integrity audit status

**Core mathematical-consistency pass: completed for all 20 chapters.** This is an internal, code-backed review of the principal identities, conventions, worked calculations and their connection to the executable examples. It is not a claim that every research statement or literature comparison has received independent external peer review.

| Chapter | Principal checks completed | Result |
|---|---|---|
| 01 — Introduction | Complex-amplitude addition, normalization, Born probabilities, Hadamard/phase interference, shot uncertainty | Consistent |
| 02 — Mathematical foundations | Complex conjugation and inner products, adjoints, tensor ordering, matrix exponential/rotations, SVD truncation and Frobenius residual | Consistent |
| 03 — Quantum mechanics | Born rule, projectors/Kraus operators, density-matrix trace and positivity, Pauli expectations, Schrödinger evolution, commutators and uncertainty | Consistent |
| 04 — State representation | Bloch coordinates and Pauli signs, pure/mixed-state radius, purity, measurement-basis changes, qudit Fourier state, intensity-angle inversion | Consistent; mixed-state figure corrected |
| 05 — Quantum phenomena | Superposition/interference, Bell correlations versus mixtures, dephasing, no-cloning, no-signalling and phase kickback | Consistent |
| 06 — Registers and entanglement | Qiskit little-endian index convention, Bell/GHZ/W states, partial traces, Schmidt probabilities, ancilla parity and coherent uncomputation | Consistent; joint-state restoration assertion strengthened |
| 07 — Quantum gates | Pauli/H/S/T matrices, rotation signs, Euler/phase convention, controlled gates, SWAP/iSWAP and Pauli-product interactions | Consistent |
| 08 — Circuit design | Operator order and inverse sequence, reversible adder, compute–use–uncompute, phase oracle, multiplexed rotations and reset channel | Consistent; non-palindromic same-order comparison clarified |
| 09 — Measurement | Projective measurement, conditional/joint distributions, POVM completeness, shot bounds, address occupancy, tomography and shadow weighting | Consistent |
| 10 — Quantum information | Density/purity, partial trace and entropy, squared fidelity/trace distance, Helstrom success, Choi/Kraus conventions, Holevo information and CHSH bound | Consistent |
| 11 — Communication | Teleportation correction bits, dense coding, entanglement swapping, SWAP-test overlap, Hadamard-test real part, BB84/E91 scope | Consistent |
| 12 — Data encoding | Basis/amplitude/angle/phase/probability encodings, FRQI conditional versus joint probabilities, NEQR words, feature-map fidelity and Hamiltonian phase readout | Consistent |
| 13 — Algorithms | Oracle phase kickback, Deutsch–Jozsa/Bernstein–Vazirani/Simon, Grover angle, QFT/QPE sign convention, Shor order verification and QAE phase-pair mapping | Consistent |
| 14 — Advanced algorithms | VQE variational lower bound and Bloch direction, QAOA cost/mixer, parameter-shift factor, adiabatic gap, product-formula order, HHL success versus conditional state, QSP Chebyshev identity | Consistent |
| 15 — Hardware | Transmon anharmonicity, XX entangling action, conditional Rydberg phase, coherence-time relation and readout inversion | Consistent |
| 16 — Noise | Explicit depolarizing convention and Pauli weights, amplitude/phase damping, channel composition, T1/T2 decay, asymmetric readout and coherent-error accumulation | Consistent |
| 17 — Mitigation and correction | Readout inversion, Richardson extrapolation, PEC signed coefficients and squared one-norm, dynamical decoupling, repetition/phase-flip/Shor/CSS relations and logical error rate | Consistent |
| 18 — Programming | Qiskit bit/classical-register ordering, statevector/density memory scaling, estimator versus sampler, ±1 Hoeffding radius and layout-aware transpilation | Consistent |
| 19 — Complexity/resources | Grover scaling, Toffoli/T/CX accounting, workspace cleanup, state-preparation/readout costs, per-address Bernoulli union bound and occupancy probability | Consistent |
| 20 — QSL specializations | Signed fixed-point examples, FRQI/NEQR conditional/joint readout, reversible signal operations, LSB distortion/MSE/PSNR, matched QML baseline and security/erasure distinctions | Consistent |

### Interactive-lab screenshot origin

The human-review captures for the 17 interactive lab pages now explicitly disable scroll restoration, return to scroll position zero, and assert that the page title begins below the fixed navigation header before saving default/slate screenshots. This prevents a prior interaction's scroll position from clipping the title in an otherwise valid page capture.

### Cross-language and execution evidence

- The 20 English and 20 Persian chapter files each contain **157 Python teaching blocks**. All 157 English/Persian pairs are byte-for-byte identical; the repository regression checks this for every chapter.
- CI executes every Python block in a fresh namespace. On the exact candidate head, the suite reports 657 passing tests on each of Python 3.10, 3.11 and 3.12.
- The latest exact-head built-curriculum audit (run 48973446976, artifact 16617625104) checks 80 page variants (20 chapters × 2 languages × 2 viewport widths). It records 3,000 rendered equations in English and 2,962 in Persian across the two widths, 314 executed-example instances per language, 314 nonempty text-output instances per language, and zero audit errors.
- The mathematical review explicitly checked convention-sensitive items rather than comparing formula strings alone: Qiskit bit order, Pauli-Y sign, phase and inverse-gate order, density-matrix normalization, Bernoulli versus ±1 Hoeffding ranges, depolarizing λ versus total Pauli-error probability, PEC one-norm versus its square, and FRQI conditional versus joint probability.
- Remaining limitation: this pass checks internal consistency and the declared models. It does not establish a quantum advantage, device-level performance, cryptographic security, or correctness of every external literature claim. Those claims must retain their stated scope and evidence requirements.

## Required next steps

1. Exact-head CI and the bilingual built-curriculum audit have passed; preserve these checks on any later commit.
2. The 5,364-image browser artifact is captured. Representative English/Persian mobile figures and the Chapter 02 SVD panels have been visually inspected in the exact-head artifact; the full archive remains available for further sampling.
3. The core mathematical-consistency pass for Chapters 01–20 is complete. Any future scientific-content change must still receive a chapter-specific derivation/code/notebook review and exact-head test rerun.
4. The candidate is ready for promotion after exact-head build, browser, screenshot and mathematical checks. The public deployment and live-site audit must still pass after merge.
5. Keep research-claim boundaries explicit: no inferred quantum advantage, hardware performance, or cryptographic security from these educational simulations.

## Evidence ledger

| Item | Evidence | Status |
|---|---|---|
| Baseline CI | run 48823229435, exact main SHA | Passed |
| Baseline site/public audit | run 48823229274, exact main SHA | Passed |
| Baseline screenshot archive | artifact 16546360241; 4,900 PNGs generated | Downloaded |
| Previous manual figure review | Figure screenshots were absent because of lazy-load capture ordering | Superseded; harness corrected |
| Representative panel review | 10 captures, including mobile dense-panel examples | Reviewed |
| Exact-head per-chapter figure capture | Run 48973446976, artifact 16617185907; 5,364 PNG captures (142,609,503 bytes), including initial frame, left/right endpoints and isolated full artwork | Captured; representative EN/FA figure and mobile SVD captures manually inspected across 390px/1280px and default/slate |
| Built-curriculum SVG/readiness gate | Run 48973446976, artifact 16617625104 | Passed: 80/80 chapter/language/viewport checks; zero errors |
| All 20 chapters' core mathematical consistency | 157 mirrored Python blocks per language; code parity, convention-sensitive equations and worked calculations reviewed | Completed; external literature-claim peer review remains distinct |
| Chapter 05/06 figure captures | Omitted by the prior MathJax-only screenshot branch | Corrected in candidate |
| Exact-head candidate | Head ad8ed9a32d2765e84939d40797e5f6a6cc212671; CI 48973446951; bilingual build 48973446976 | CI passed on Python 3.10/3.11/3.12; browser regression passed; built audit 80/80 with zero errors; deployment/public audit skipped because this is an open PR |

### Distinguish the scroll frame from the full artwork

Manual review of exact candidate artifact 16564303981 found that six sampled
mobile `figure-full` captures were not full artwork: Chromium clipped the image
at its parent frame or included unrelated page content. Do not count those
captures as full images. The replacement tracks three kinds of evidence
separately: the actual initial frame; the physical left and right endpoints
when the frame scrolls; and the standalone SVG at the displayed artwork size in
an isolated viewport which must contain every edge. The standalone image is
not proof of the integrated reading order. In particular, some Persian circuit
frames still reveal the right/output end first; directional artwork needs its
own scroll-order check and correction.

Manual review of the exact-head 390px default-scheme captures found a
direction defect beyond the originally annotated circuit subset: nine Persian
figures (Chapters 02, 03, 05, 06, 10, 13, 16, 19 and 20) opened at the physical
right/output edge. This was visible by comparing each initial frame against
its independently captured left and right endpoints. The correction extends
the explicit left-to-right, keyboard-focusable frame to all 19 scrollable
Persian instructional diagrams (Chapters 01–03 and 05–20); Chapter 04 remains
a responsive, non-scrolling Bloch figure. The generic localized region label
now describes horizontal figure navigation rather than incorrectly calling
every item a circuit. English remains LTR and Persian article prose remains
RTL. The browser regression is expanded from 10 to all 19 Persian frames and
checks the frame direction, accessible label, initial left-origin position,
and native ArrowRight/ArrowLeft scrolling. The correction passed the
exact-head browser regression on run 48954836271. The artifact records initial,
left-endpoint and right-endpoint views for all 19 Persian diagrams at both
viewport widths and both color schemes; the mobile initial frames and endpoint
contact sheets were manually inspected. The accessible region label is
localized and the article remains RTL.

### Chapter 02 matrix comparison at phone widths

The exact 4268032 screenshot showed the SVD panel's three 2×2 matrices as tall
separate cards, obscuring the comparison. At 360–640px, show the original and
approximation next to each other in reading order, followed by a shallow
residual row. Inner numeric ordering stays left-to-right in both languages.
The prior flow remains at 320px and desktop. Local Chromium over the exact
build plus the candidate CSS passed all 12 language/width/scheme combinations,
preserving reset, 90% initial energy, rank-two zero residual and no overflow.
At 390px the panel went from 1311→1142px (EN) and 1323→1142px (FA).
The exact-head hosted build regenerated EN/FA SVD screenshots at 390px and
1280px in default and slate schemes; the 390px default renders were manually
inspected and retain readable side-by-side matrices and a separate residual row.
Python examples and numerical outputs remain unchanged.
