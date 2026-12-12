# Pedagogical Excellence Edition — V2 acceptance standard

Scope: all 20 fundamentals chapters in both English and Persian. Work in chapter order, beginning at 01. The existing public edition, scientific v0.6.0, notebook code, reproducible evidence, URLs, navigation and scientific caveats are preserved.

For each topic, begin with a coherent conceptual explanation: what it is, why it is needed, prerequisites and intended output. Explain symbols and assumptions before or alongside equations; derive central equations at an appropriate level. Explain the mechanism step by step, with a small worked example before the runnable code. Give each named gate, protocol and algorithm its own introduction, not only a table entry. Explain significant code operations, distinguish the executed output from local analytical or pseudorandom models, and interpret the result.

Develop visual and interactive learning simultaneously: show stages and intermediate state where useful, use readable compact diagrams with labels, provide meaningful controls, reset, invalid-input recovery, keyboard access, and explicit predictions and interpretation. Preserve the existing notebook/panel contracts unless an intentional change is supported by updated tests and bilingual evidence. Check English/Persian scientific parity and RTL, mobile, desktop, light/dark layouts. Avoid artificial word counts and repetitive filler.

Per chapter: inspect current main and open PRs; branch from verified main (or synchronize without force); revise both languages and associated assets; validate equations and examples, run CI/strict MkDocs/notebooks/browser checks; inspect screenshots in both languages and viewports; merge only after evidence on the exact head; verify push CI, deploy, public audit and live routes. Record chapter, commit, evidence, remaining limitations. Do not equate passing tests with independent pedagogical or visual review. Proceed in order without repeated approval, until every chapter meets this standard and the public edition is verified. Complete outstanding compatible PR104 without regressing V2. Final cross-chapter audit: prerequisites, notation, duplicated/contradictory claims, bilingual parity, visual consistency and published evidence.

## Chapter 01 initial candidate

- Six numbered sections expanded in both languages; preserve original code and existing four interactive panel IDs.
- Explain preparation/transform/measurement, phase, H, interference derivation, shots and Bell versus mixture, and code commands.
- Interference stage selector with complex amplitude planes, separate ideal Bell/mixture basis comparison, shot uncertainty metric.
- Candidate only: CI/browser screenshot/visual inspection/merge/deployment still required. Remaining chapters are not yet V2-reviewed.

## Chapter 01 editorial refinement

Consolidated duplicated introductory paragraphs, defined amplitudes and the Z/X bases before use, split the interference derivation into short aligned stages, clarified shot terminology and expanded the image-representation acronyms. Added the selected-stage circuit marker, labeled Re/Im axes, and textual equivalents of complex amplitudes. Extended browser assertions without changing the existing code examples or panel identities. This remains a candidate pending exact-head workflow, manual screenshot review, merge and public deployment.

## Chapter 01 screenshot audit refinement

Reviewed 40 isolated panel images from workflow 48134397732 artifact 16199684180 (before PR104 integration). The amplitude and probability displays match the expected ideal cases. Mobile interference was unnecessarily tall, fixed site chrome occluded some element screenshots, and pre-integration reset contrast was poor. PR104 is now integrated in the candidate. Grouped the phase curve and state evolution in responsive compact sections, strengthened vector/curve contrast in both schemes, and added chapter-specific reset contrast assertions and X-basis comparison captures. Isolated element screenshots hide only fixed chrome at capture time; the ordinary viewport and public audit remain unmodified. Exact-head tests and fresh screenshot review still required.

## Cross-curriculum typesetting and visual hotfix

The published Chapter 01 V2 build passed CI and public audit (main f09c08c9c9fd102e1018020bc7f9bb5a61307c2b, workflow 48137681296, 80/80 route/viewport checks). User feedback then identified malformed equations, unjustified prose and oversized graphics. Inspection of the actual 40 generated articles found raw TeX in chapters 01, 03, 04 and 07 in both languages. Repair display delimiters and blank lines, protect table math from Markdown pipe splitting, serve the same pinned MathJax 3.2.2 locally, isolate math direction, justify prose, and constrain instructional figures without distortion. Redesign the first two SVGs. Run `bash scripts/prepare_mathjax.sh` before standalone strict MkDocs builds. New checks require actual rendered MathJax nodes, absence of raw TeX and error nodes, and correct reading direction and layout. Review equation screenshots in both languages/widths, then publish the independent hotfix before resuming the chapter 02 content revision. Remaining figures require individual visual review and redesign as warranted in each chapter; a size limit alone is not evidence of high visual quality.

## Chapter 01 completed; chapter 02 V2 candidate

Chapter 01 and the global typesetting hotfix (PR107, main a3ec6cd0d5252341ddcbc1213156eb65e82c5021) passed CI48152421963 and site48152422015 including public audit 80/80 (artifact16212550792). Reviewed real equation, prose and figure screenshots. Narrow mobile justified lines can still have larger word spacing; revisit in final cross-chapter audit.

Chapter 02: rewrote seven conceptual introductions and worked examples in both languages; retained all seven executable code blocks and existing interactive IDs. Added code guides and clearer definitions/assumptions, compact numeric/matrix diagrams, projection/remainder weights, tensor factors, operator/adjoint comparison, rotation amplitudes, sample-size standard error comparison, and original/approximation/residual SVD matrix views. Zero-matrix and rank-boundary behavior retained and tested. Added exact-head browser screenshot captures for all seven panels and prose/figures. Candidate only, pending CI, actual visual review, merge and public audit. Models are restricted analytical examples, not general numerical solvers.

## Chapter 05 V2 candidate

At base 274d75553ab91825d533f83c50bf10642e223f8d, chapters 02–04 are merged and latest push CI48242485832 and site48242485876 including public audit succeeded. This entry does not replace the per-PR historical visual evidence. Chapter 05 adds conceptual introductions and code guides for all eight examples, clarifies the no-cloning proof and X/Z distinction, and adds compact diagrams for coherent return-to-zero, phase and dephasing curves, correlation, desired cloning, both conditional ensembles, SWAP transfer and phase kickback. Existing Python examples are unchanged. Candidate requires exact-head checks and visual inspection of 64 panel captures, scientific/prose review and public deployment.

## Chapter 07 V2 candidate

Chapters 05 and 06 are merged and published (PR111/112; CI48269030206/48299780864 and site48269030235/48299780513, build/deploy/public-audit all successful). Chapter 07 adds conceptual introductions for ten sections, individual fixed, rotation, controlled and three-qubit gate descriptions, all ten code guides, logical-circuit diagrams and compact input/output amplitude comparisons for nine state-action panels, and screenshot coverage for ten panels in both languages/viewports/schemes. Existing Python examples are unchanged. Candidate requires exact-head tests and actual screenshot review before publication; further independent descriptions of interaction and multiple-control gate families may be refined after review.

### Chapter 07 teaching completeness refinement

Retained the concurrent X-readout and keyboard-return improvements. Added separate phase/U, SWAP/iSWAP, RXX/RYY/RZZ, MCX/MCRY/MCPhase and open-control descriptions, readable display matrices, worked phase-sensitive examples, explicit Z/X readout labels and live degree values for angular controls. X readout is computed for independently prepared output states, not as a simultaneous measurement. Existing Python code is unchanged. Review final browser evidence before merge, including the long multi-control panel on mobile and right-to-left labels.

### Chapter 07 browser regression fix

CI passed at 48fd9411d71280781e86f19a52ad3891eca5e1f2, but site run 48312048802 failed at the existing shared range-readout assertion, before chapter 07 visual checks. The custom angle output caused learning-controls.js to skip its standard readout. Removed the custom output and use the shared readout (degree unit remains in the label). Check the value before adjustment, after End and after Reset. Preserve the existing generic assertion. Added a four-rendered-display-equation assertion and capture for Chapter 07 in both languages/viewports/schemes. Exact-head browser validation remains required.

### Chapter 07 equation audit count correction

At head ce721901de5ef278704deb5b5c56054d98d42c8b, CI48315270385 passed. Site48315270292 reached the chapter 07 display-equation count assertion after the shared range-readout assertion and MathJax checks. It observed five display containers rather than the four incorrectly expected. Direct inspection of both chapter source files confirmed the pre-existing U matrix plus four newly added SWAP/iSWAP/RXX/RYY equations, for five display blocks per language. Require exactly five rendered containers, capture all five (40 images across two languages, viewports and schemes), and retain the other assertions. Final exact-head build and visual review remain mandatory.

## Chapter 08 V2 continuation

Chapter 07 merged at 791e70e9caa865e9e9b2a6f846eb2a69b96841dd; CI48331387150 and site48331387001 build/deploy/public-audit succeeded. Chapter 08 PR114 retains its concurrent circuit-order comparison and all nine Python blocks. Added conceptual introductions for sections 2–9, eight additional code guides, explicit reset-channel explanation, compact circuit and signed-amplitude views, input/target comparisons, density matrices for dynamic control/reset and resource counts. Added boundary tests and 72 panel screenshot captures across languages, viewports and schemes. Candidate requires exact-head tests, visual review and public deployment. The small analytical panels are not hardware simulators.

## Chapter 15 V2 — evidence review and mobile typography follow-up

PR121 is merged at `65e923a5537e59d1799f269529f69fcdc1a6054c`. Exact-SHA push CI run `48578157991` passed lint, formatting and pytest on Python 3.10, 3.11 and 3.12. Exact-SHA bilingual site run `48578158029` passed build, notebook execution/shared-example validation, workshop checks, Chromium controls, deployed-site audit and public curriculum audit. The public audit reports 80/80 route-viewport checks with no errors; Chapter 15 has 30 rendered equations and eight executed examples, eight nonempty outputs and eight result panels in each language and at widths 390/1280.

Downloaded and visually reviewed the Chapter 15 browser artifact `16420679508`: 64 panel captures (8 panels × 2 languages × 2 widths × 2 schemes), plus the prose/figure captures. All eight panels show legible controls, numerical results and reset actions in both schemes; the hardware-stack figure remains bounded and readable. The actual mobile prose captures exposed excessive inter-word spacing from global justification, especially around inline mathematics in both languages. A focused follow-up branch `education/ch15-mobile-prose-audit-fix` changes only the two mirrored CSS files and the browser assertion: prose becomes start-aligned at widths ≤640px, remains justified on desktop, and image-only figure paragraphs stay centered. Exact-head browser/build/public-audit and a fresh screenshot review are still required before treating this visual follow-up as complete. No chapter 16 content work starts until this correction passes its gate.

Remaining visual note for the final cross-chapter audit: verify narrow-screen equation line wrapping and prose rhythm across all 20 chapters after the shared mobile alignment rule; do not infer learning quality from route coverage alone.

## Visual Excellence & Mathematical Integrity follow-up

The post-publication cross-curriculum audit is tracked in [Visual Excellence & Mathematical Integrity — V1](visual_excellence_audit.md). It is a separate active phase: global presentation improvements do not certify scientific correctness. Desktop prose remains justified; narrow-screen prose intentionally uses start alignment to prevent stretched word spacing around inline mathematics. Formula, notation, figure and interactive-panel checks must be recorded with exact-head evidence chapter by chapter.
