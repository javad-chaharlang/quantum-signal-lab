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
