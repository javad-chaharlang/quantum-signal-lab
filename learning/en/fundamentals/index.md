# Quantum computing fundamentals

<div class="section-model model-sphere" aria-hidden="true"></div>

[01–03 · Foundations](01.md) · [04–08 · Circuits](04.md) · [09–12 · Information](09.md) · [13–15 · Algorithms and hardware](13.md) · [16–20 · Noise and resources](16.md)

[نسخه فارسی](https://javad-chaharlang.github.io/quantum-signal-lab/fa/fundamentals/)

A university-oriented path from mathematics to circuit design and resource analysis, tailored to audio, imaging and machine learning. Prerequisites: introductory programming and high-school mathematics; Chapter 2 develops linear algebra.

The 20 chapters build from state vectors and measurement to algorithms, hardware, and signal-processing applications. Each row links to the chapter's explanations, examples, and exercises.

| Chapter | Topic | Scope | Status |
|---|---|---|---|
| 01 | [Introduction to quantum computing](01.md) | Classical/quantum computation; double-slit analogy; superposition/interference; scope and limits | Published |
| 02 | [Mathematical foundations](02.md) | Complex numbers, linear algebra, inner products, eigensystems, tensor products, probability, SVD | Published |
| 03 | [Quantum mechanics for computation](03.md) | Postulates, Born rule, observables, Hamiltonian, Schrödinger evolution, commutators, open systems | Published |
| 04 | [Qubit and state representation](04.md) | Basis, normalization, relative/global phase, Bloch sphere, pure/mixed states, qudits | Published |
| 05 | [Quantum phenomena](05.md) | Superposition, interference, entanglement, coherence, no-cloning, no-signalling | Published |
| 06 | [Multi-qubit systems](06.md) | Registers, Bell/GHZ/W, Schmidt decomposition, bit order, ancilla | Published |
| 07 | [Quantum gates](07.md) | Pauli, H, phase, rotations, controlled gates, Toffoli, Fredkin, Clifford+T | Published |
| 08 | [Quantum circuit design](08.md) | Composition, reversible logic, uncomputation, oracle, multiplexer, dynamic circuits | Published |
| 09 | [Quantum measurement](09.md) | Bases, projective/POVM, shots, expectation, intervals, tomography, coverage | Published |
| 10 | [Quantum information theory](10.md) | Density matrices, partial trace, entropy, fidelity, trace distance, channels, CHSH, Holevo | Published |
| 11 | [Quantum protocols](11.md) | Teleportation, dense coding, swapping, SWAP/Hadamard tests, BB84/E91 | Published |
| 12 | [Quantum data encoding](12.md) | Basis, amplitude, angle, phase, feature maps, state preparation, loading and readout | Published |
| 13 | [Fundamental quantum algorithms](13.md) | Deutsch-Jozsa, BV, Simon, Grover, QFT, QPE, Shor, QAE | Published |
| 14 | [Advanced and hybrid algorithms](14.md) | VQE/QAOA, HHL, simulation, Trotter, walks, block encoding, QSP/QSVT | Published |
| 15 | [Hardware and architecture](15.md) | Physical/logical qubits, modalities, connectivity, native gates, T1/T2, NISQ/FTQC | Published |
| 16 | [Quantum noise](16.md) | Pauli, damping, depolarization, relaxation, readout, SPAM, leakage, crosstalk | Published |
| 17 | [Error mitigation and correction](17.md) | Readout mitigation, ZNE, PEC, stabilizer/CSS/surface codes, syndrome, thresholds | Published |
| 18 | [Quantum programming](18.md) | Qiskit, Aer, Sampler/Estimator, transpilation, OpenQASM, simulation, reproducibility | Published |
| 19 | [Complexity and resources](19.md) | P/BPP/BQP/QMA, query/circuit costs, qubits, depth, T count, state prep, sampling, baselines | Published |
| 20 | [Specialization bridge](20.md) | Audio, image, QML, AI for Quantum, multimedia security | Published |

## How to study

Read the explanation and work through the example by hand before running the code. In an interactive lab, change one setting at a time and compare the result with your prediction. Identify whether the displayed number is an exact model result or a sampled estimate. After Chapter 20, use the audio or image workshop to compare complete reconstruction workflows.

[Installation](../start/install.md) · [Original quick start](../start/fundamentals.md)

## Core references

- Nielsen and Chuang, *Quantum Computation and Quantum Information*, 10th anniversary edition, Cambridge University Press, 2010.
- [IBM Quantum Learning: Basics of quantum information](https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information)
- [MIT Quantum Information Science I](https://openlearninglibrary.mit.edu/courses/course-v1%3AMITx%2B8.370.1x%2B1T2018/about)
- [Qiskit bit ordering](https://quantum.cloud.ibm.com/docs/en/qiskit/bit-ordering)
