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

**Not complete.** The visual design-system change is not evidence that the equations and variable conventions of all 20 chapters have been independently audited. That work remains a separate chapter-by-chapter gate.

Initial targeted spot-check only: Chapter 09's Y-basis example is internally consistent. For |+i> = (|0> + i|1>)/√2, applying S† and then H gives |0>; hence the displayed Y-basis probabilities [1, 0] match the code. The text correctly describes the total matrix as H S†. This single check does not certify Chapter 09 or any other chapter as fully audited.

## Required next steps

1. Run the exact-head CI and bilingual site workflow for the design-system PR.
2. Review the newly captured per-chapter SVG screenshots, not only computed-style assertions, in both languages, both viewports and both schemes.
3. Revisit Chapter 02's mobile SVD matrix arrangement and dense diagram labels in Chapters 04, 07, 08 and 17.
4. Continue the formula/variable audit from Chapter 01 through Chapter 20, checking definitions, basis/endianness conventions, dimensions, normalization, conjugate-transpose notation, code and notebook agreement.
5. After each chapter-specific correction, rerun the affected tests and retain before/after screenshots. Do not mark a chapter complete from CI alone.

## Evidence ledger

| Item | Evidence | Status |
|---|---|---|
| Baseline CI | run 48823229435, exact main SHA | Passed |
| Baseline site/public audit | run 48823229274, exact main SHA | Passed |
| Baseline screenshot archive | artifact 16546360241; 4,900 PNGs generated | Downloaded |
| Previous manual figure review | Figure screenshots were absent because of lazy-load capture ordering | Superseded; harness corrected |
| Representative panel review | 10 captures, including mobile dense-panel examples | Reviewed |
| Candidate per-chapter figure capture | Run 48946203981, artifact 16604952575; 5,388 PNG captures including frame/endpoints/full artwork | Captured; 390px default-scheme visual review completed, remaining schemes/viewports pending |
| Public SVG readiness gate | Run 48946203981, artifact 16604882853 | Passed: 80/80 chapter/viewport checks |
| All 20 chapters' mathematical notation | No full independent audit yet | Pending |
| Chapter 05/06 figure captures | Omitted by the prior MathJax-only screenshot branch | Corrected in candidate |
| Global design-system candidate | Head 005df7eab7c435f8735364336d89d1bf6108d059; CI 48946203991; site 48946203981 | CI/build/audit passed; Persian scroll-origin correction now pending exact-head rerun |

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
and native ArrowRight/ArrowLeft scrolling. This correction is awaiting a new
exact-head browser run and visual review; it is not yet marked accepted.

### Chapter 02 matrix comparison at phone widths

The exact 4268032 screenshot showed the SVD panel's three 2×2 matrices as tall
separate cards, obscuring the comparison. At 360–640px, show the original and
approximation next to each other in reading order, followed by a shallow
residual row. Inner numeric ordering stays left-to-right in both languages.
The prior flow remains at 320px and desktop. Local Chromium over the exact
build plus the candidate CSS passed all 12 language/width/scheme combinations,
preserving reset, 90% initial energy, rank-two zero residual and no overflow.
At 390px the panel went from 1311→1142px (EN) and 1323→1142px (FA);
all four mobile renders were inspected. Python examples, models and outputs
are unchanged. Verify the hosted candidate before accepting deployment.
