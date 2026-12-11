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

const programming = require("../../learning/en/javascripts/programming-practical.js");
assert.deepEqual(programming.completeness(7, 4), [3, 1]);
assert.deepEqual(programming.completeness(63, 6), [6, 0]);
assert.throws(() => programming.completeness(64, 6));
close(programming.bell(Math.PI / 3)[1], 0.25);
assert.deepEqual(programming.storage(3), [128, 1024]);
assert.deepEqual(programming.storage(4), [256, 4096]);
assert.deepEqual(programming.simulator(1, 1), [0, 1, 1]);
assert.deepEqual(programming.simulator(1, 2), [0, 0, 1]);
close(programming.sampledZ(400, 100)[0], 0.5);
close(programming.sampledZ(100, 25)[1] / programming.sampledZ(1600, 400)[1], 4);
assert.throws(() => programming.sampledZ(10, 11));
assert.deepEqual(programming.linePlan(3), [2, 4, 13]);
assert.equal(programming.exchange(0).support, "00, 11");
assert.equal(programming.exchange(1).support, "00, 01");
assert.deepEqual(
  require("../../learning/fa/javascripts/programming-practical.js").storage(8),
  programming.storage(8)
);

const resources = require("../../learning/en/javascripts/resources-practical.js");
assert.equal(resources.grover(8)[0], 256);
assert.equal(resources.grover(8)[1], 12);
assert.ok(resources.grover(12)[2] > 0.99);
assert.deepEqual(resources.decomposition(2), [2, 14, 12]);
assert.deepEqual(resources.tSchedule(0), [4, 4]);
assert.deepEqual(resources.tSchedule(1), [4, 2]);
assert.deepEqual(resources.cleanParity(5), [6, 5, 5, 10]);
assert.deepEqual(resources.denseInput(10), [1024, 16384]);
assert.deepEqual(resources.readoutBudget(16, 0.05, 0.05), [1293, 20688]);
assert.throws(() => resources.readoutBudget(16, 0, 0.05));
close(resources.anyFault(0.001, 1000)[0], 1 - 0.999 ** 1000);
assert.deepEqual(resources.anyFault(0, 1000), [0, 0]);
close(resources.paired(0)[1], 0.34);
assert.equal(resources.paired(1)[0], 4);
assert.deepEqual(
  require("../../learning/fa/javascripts/resources-practical.js").cleanParity(5),
  resources.cleanParity(5)
);

// V2 chapter 01: intermediate amplitudes, normalization and basis comparison.
const introV2 = require("../../learning/en/javascripts/intro-practical.js");
const introV2FA = require("../../learning/fa/javascripts/intro-practical.js");
for (const phi of [0, 60, 90, 180, 240, 360]) {
  for (const stage of [0, 1, 2]) {
    const amps = introV2.stageAmplitudes(phi, stage);
    const probs = amps.map(([re, im]) => re*re+im*im);
    close(probs[0]+probs[1], 1);
    close(probs[0], stage===2 ? introV2.interference(phi)[0] : .5);
    assert.deepEqual(amps, introV2FA.stageAmplitudes(phi, stage));
  }
}
close(introV2.stageAmplitudes(90, 1)[1][1], Math.SQRT1_2);
assert.throws(() => introV2.stageAmplitudes(60, 3));
assert.deepEqual(introV2.comparison("Z").mixture, [.5,0,0,.5]);
assert.deepEqual(introV2.comparison("X").mixture, [.25,.25,.25,.25]);
assert.deepEqual(introV2.comparison("X"), introV2FA.comparison("X"));
assert.throws(() => introV2.comparison("Y"));

// Chapter 02 V2: exact analytic boundaries and bilingual parity.
{
  const m = require("../../learning/en/javascripts/math-practical.js");
  const f = require("../../learning/fa/javascripts/math-practical.js");
  assert.deepEqual(m.tensor(90,180),f.tensor(90,180));
  close(m.tensor(90,180).factors[0][0],Math.SQRT1_2);
  close(m.tensor(90,180).p[1],0.5);
  close(m.inner(90).overlap,0.5);
  close(m.inner(180).overlap,0);
  assert.equal(m.complex(0,0).phi,null);
  assert.deepEqual(m.svd(1,3,1).kept,[0,3]);
  assert.deepEqual(m.svd(3,3,1).kept,[3,0]);
  assert.equal(m.svd(0,0,1).energy,null);
  close(m.svd(3,1,1).energy,0.9);
  close(m.svd(3,1,0).error,Math.sqrt(10));
  close(m.svd(3,1,2).error,0);
  assert.throws(()=>m.svd(1,3,3));
}

// Chapter 05 V2: compare both bases, desired cloning and conditional branches.
{
  const m = require("../../learning/en/javascripts/phenomena-practical.js");
  const f = require("../../learning/fa/javascripts/phenomena-practical.js");
  assert.deepEqual(m.correlation(0).x,[.25,.25,.25,.25]);
  assert.deepEqual(m.correlation(1).x,[.5,0,0,.5]);
  for(const theta of [0,45,90,135,180]) {
    const c=m.cloning(theta),s=m.signalling(theta);
    close(c.desired.reduce((a,b)=>a+b,0),1);
    close((s.conditional[0]+s.other[0])/2,.5);
    assert.deepEqual(c,f.cloning(theta));
  }
  assert.deepEqual(m.kickback(3).signs,[1,-1,-1,1]);
  assert.throws(()=>m.correlation(-1));
}

// Chapter 07 V2: exact phases and selected control subspaces.
{
  const g = require("../../learning/en/javascripts/gates-practical.js");
  const f = require("../../learning/fa/javascripts/gates-practical.js");
  for(const name of ["I","X","Y","Z","H","S","Sdg","T","Tdg"]) {
    for(const i of [-1,0,1]) {
      const a=g.single(name,i,60);
      close(a.p.reduce((x,y)=>x+y,0),1);
      assert.deepEqual(a,f.single(name,i,60));
    }
  }
  close(g.single("Y",0,60).v[1][1],1);
  close(g.single("Y",1,60).v[0][1],-1);
  close(g.controlled("X",1,60).p[3],1);
  close(g.multi("X",2,60,3,2).p[6],1);
  close(g.multi("X",2,60,3,0).p[2],1);
  close(g.interaction("YY",0,90).v[3][1],Math.SQRT1_2);
}

// Chapter 07: independent X readout and interaction/exchange phase checks.
{
  const g = require("../../learning/en/javascripts/gates-practical.js");
  close(g.xPlus(g.single("I",-1,60)),1);
  close(g.xPlus(g.single("S",-1,60)),0.5);
  close(g.xPlus(g.single("T",-1,60)),(1+Math.SQRT1_2)/2);
  close(g.xPlus(g.single("Z",-1,60)),0);
  close(g.interaction("XX",0,90).v[3][1],-Math.SQRT1_2);
  close(g.interaction("YY",0,90).v[3][1],Math.SQRT1_2);
  close(g.exchange("iSWAP",1).v[2][1],1);
  close(g.multi("P",15,90,4,7).v[15][1],1);
  close(g.multi("X",6,60,4,7).p[6],1);
}

// Chapter 08 V2: cleanup, nonzero targets, conditional rotations and mixedness.
{
  const c = require("../../learning/en/javascripts/circuit-practical.js");
  const f = require("../../learning/fa/javascripts/circuit-practical.js");
  for(const a of [0,1]) for(const b of [0,1]) for(const s of [0,1]) for(const k of [0,1]) {
    const r=c.adder(a,b,s,k,false);
    assert.equal(r.sum,s^(a^b));
    assert.equal(r.carry,k^(a&b));
    assert.deepEqual(r,f.adder(a,b,s,k,false));
  }
  for(const stage of [0,1,2,3]) close(c.workspace(stage).p.reduce((x,y)=>x+y,0),1);
  assert.deepEqual(c.workspace(3).v,[.5,-.5,-.5,.5,0,0,0,0]);
  close(c.mux(2,90).one,.5);
  for(const a of [0,1,2,3]) for(const [angle,support] of [[0,[a]],[60,[a,a+4]],[180,[a+4]]]) {
    const result=c.mux(a,angle);
    assert.deepEqual(result.block,[a,a+4]);
    assert.deepEqual(result.support,support);
    assert.deepEqual(result,f.mux(a,angle));
  }
  close(c.dynamic(.5,true).xx,1);
  close(c.dynamic(.5,false).purity,.5);
  close(c.resetPair(true).coherence,0);
  assert.throws(()=>c.mux(4,90));
}
