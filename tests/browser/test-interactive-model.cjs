const assert = require("node:assert/strict");
const model = require("../../learning/en/javascripts/interactive-model.js");
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a+" != "+b);
let r = model.calculate("qrda",4,11,2,128);
assert.equal(r.outcomes[0].bits,"0101011"); assert.equal(r.outcomes[0].index,43);
r = model.calculate("frqa",3,-3,1,128); assert.equal(r.wordString,"101");
r = model.calculate("qrds",5,-1.25,2,128); assert.equal(r.outcomes[0].index,91);
assert.throws(()=>model.calculate("qrds",5,-4,2,128));
assert.throws(()=>model.calculate("qrds",5,0.1,2,128));
r=model.calculate("qrma",3,-3,5,128); assert.equal(r.channel,1); assert.equal(r.time,2); assert.equal(r.outcomes[0].index,45);
r=model.calculate("neqr",8,170,2,128); assert.equal(r.qubits,12); assert.equal(r.outcomes[0].index,682);
r=model.calculate("frqi",8,85,1,128); close(r.p1,0.25); close(r.outcomes[1].probability,1/64); assert.equal(r.qubits,5);
close(model.coverageProbability(2,2),0.5); close(model.coverageProbability(3,3),2/9); close(model.coverageProbability(8,3),0);
close(model.coverageProbability(8,8192),1);
const a=model.sample(r,128,42), b=model.sample(r,128,42); assert.deepEqual(a,b); assert.ok(a.hits>=a.ones); assert.ok(a.coverage<=1);
for(const name of ["qrda","frqa","qrds","qrma","frqi","neqr"]){
 const v=model.calculate(name,4,0,0,128);
 close(v.outcomes.reduce((sum,o)=>sum+o.probability,0),1/v.K);
 assert.equal(model.sample(v,8192,42).estimate,0);
}
assert.deepEqual(require("../../learning/fa/javascripts/interactive-model.js").calculate("frqi",8,85,1,128),r);
console.log("Analytic model, boundaries, register ordering, seeded sampling and occupancy checks passed");

const hardware = require("../../learning/en/javascripts/hardware-practical.js");
const hardwareFA = require("../../learning/fa/javascripts/hardware-practical.js");
close(hardware.transmon(5, -0.25).f12, 4.75);
close(hardware.transmon(5, -0.25).separationMHz, 250);
close(hardware.transmon(5, 0).separationMHz, 0);
assert.throws(() => hardware.transmon(5, 0.5));
const lifetime = hardware.lifetime(100, 80, 20);
close(lifetime.excited, Math.exp(-0.2));
close(lifetime.coherence, Math.exp(-0.25));
close(lifetime.tphi, 400 / 3);
assert.equal(hardware.lifetime(100, 200, 0).tphi, Infinity);
assert.equal(hardware.lifetime(100, 205, 0), null);
close(hardware.readout(0.4, 0.03, 0.08).q1, 0.386);
close(hardware.readout(0.4, 0.03, 0.08).amplification, 1 / 0.89);
for (const p of [0, 0.4, 1]) {
  close(hardware.readout(p, 0.5, 0.5).q1, 0.5);
  assert.equal(hardware.readout(p, 0.5, 0.5).amplification, Infinity);
  close(hardware.readout(p, 1, 1).q1, 1-p);
  assert.deepEqual(hardware.readout(p, 0.03, 0.08), hardwareFA.readout(p, 0.03, 0.08));
}
assert.throws(() => hardware.readout(NaN, 0, 0));

const noisePractical = require("../../learning/en/javascripts/noise-practical.js");
const noisePracticalFA = require("../../learning/fa/javascripts/noise-practical.js");
const {pauli, depolarize, damping, thermal, readout, coherent, leakage, fidelity} = noisePractical;
assert.deepEqual(pauli(0.5), [0.5, 0]);
assert.deepEqual(pauli(1), [1, -1]);
assert.deepEqual(depolarize(1), [0, 0.75]);
close(damping(0.3, 0.6)[1], 0.3 * Math.sqrt(0.7));
assert.deepEqual(damping(1, 1), [0, 0]);
assert.deepEqual(thermal(0, 100, 200), [1, 1]);
assert.equal(thermal(1, 100, 201), null);
close(thermal(20, 100, 80)[0], Math.exp(-0.2));
close(readout(0.4, 0.03, 0.12)[1], 0.37);
close(readout(0, 0.03, 0.12)[1], 0.03);
const oneStepNoise = coherent(0.1, 1);
close(oneStepNoise[0], oneStepNoise[1]);
assert.ok(coherent(0.1, 10)[0] > coherent(0.1, 10)[1]);
assert.deepEqual(coherent(0.1, 0), [0, 0]);
close(leakage(Math.PI / 2)[0], 1);
assert.deepEqual(fidelity(1), [0, 0.5]);
assert.deepEqual(fidelity(0), [0.5, 1]);
assert.throws(() => damping(1.1, 1));
assert.deepEqual(noisePracticalFA.thermal(20, 100, 80), thermal(20, 100, 80));

const {inverse: qecInverse, zne, pec, echo, repetition, steane, logical} =
  require("../../learning/en/javascripts/qec-practical.js");
close(qecInverse(0.255, 0.04, 0.1)[1], 0.25);
assert.equal(qecInverse(0.2, 0.4, 0.6)[1], null);
assert.ok(qecInverse(0.01, 0.04, 0.1)[1] < 0);
assert.deepEqual(zne(0), [1, 1, 1]);
assert.ok(zne(0.1)[2] > zne(0.1)[0]);
close(pec(0.1)[2], 1.5625);
assert.deepEqual(pec(0.5), [null, null, null]);
assert.deepEqual(echo(0.4, 0.4), [0, 0]);
close(echo(Math.PI, 0)[1], 1);
for (const mask of [0, 1, 2, 4]) assert.equal(repetition(mask)[2], 0);
for (const mask of [3, 5, 6, 7]) assert.equal(repetition(mask)[2], 1);
assert.deepEqual(repetition(2), ["11", 0, 0]);
assert.deepEqual(steane(3, 3), ["011", "011"]);
close(logical(0.1)[1], 0.028);
assert.equal(logical(0.5)[1], 0.5);
assert.deepEqual(require("../../learning/fa/javascripts/qec-practical.js").repetition(6), repetition(6));
