# Roadmap and contribution

[نسخه فارسی این صفحه](https://javad-chaharlang.github.io/quantum-signal-lab/fa/research/roadmap/)

## Available now

Version 0.6.0 covers audio, images and controlled operations. The [QML lab](../qml/index.md) uses newer source code. On noisy 4×4 bars, a classical contrast rule averaged 97.5% accuracy across five seeds. The diagonal quantum layout averaged 91%. These are simulation results on a small teaching task.

## Next steps

1. Trace one patch from encoding through measurement, loss and parameter updates. Export settings and compare both language versions.
2. Repeat the comparison on fresh, identical splits with classical controls. Report uncertainty and circuit costs.
3. Independently validate FRQI reconstruction accuracy and shot budgets.
4. Evaluate watermark detection and message recovery separately before training security models. Keep all variants of each source in one data split.

[Full research roadmap](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/ROADMAP.md) · [Contributing](https://github.com/javad-chaharlang/quantum-signal-lab/blob/main/CONTRIBUTING.md) · [Issues](https://github.com/javad-chaharlang/quantum-signal-lab/issues)


## Three development tracks

- **Education** · [Curriculum](../fundamentals/index.md) → [13 lab categories](../labs/index.md) → [24-day QML plan](../qml/lab-plan.md).
- **Research** · [Open questions](projects.md) → validation → information hiding → security-oriented QML → steganalysis. AI for Quantum and secure medical imaging depend on independent evidence.
- **Software** · [Released builds](https://github.com/javad-chaharlang/quantum-signal-lab/releases) · [Reproduction guide](reproduce.md). Upcoming targets are v0.7 for hiding, v0.8 for security-oriented QML and v0.9 for steganalysis.

## How to read status

A published lesson can describe an experimental method. A tested implementation can still await scientific validation. Only tagged releases have version numbers. Planned topics are listed here without empty lesson pages.
