# Interactive Quantum Circuit Builder

Two qubits start in 00. Append up to 32 gates, undo the last gate or clear the circuit. CX uses the other wire as its control. Outputs use |q1 q0⟩ ordering and show real/imaginary amplitude pairs and exact probabilities. No hardware or shot sampling is involved.

<div id="circuit-builder"></div>

Try the Bell preset, then append Z on q0: probabilities stay unchanged but the 11 amplitude changes sign. Undo restores the original Bell state.

[Return to circuit design](08.md)
