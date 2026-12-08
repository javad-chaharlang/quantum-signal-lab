"""Validate exact chapter 05 browser models and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_phenomena_practical_parity():
    en = ROOT / "en" / "javascripts" / "phenomena-practical.js"
    fa = ROOT / "fa" / "javascripts" / "phenomena-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_phenomena_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(let n=1;n<=4;n++){
    const s=m.uniform(n);close(s.N*s.p,1);close(s.amplitude**2,s.p);
}
close(m.fringe(60).p,.75);
close(m.fringe(180,.4).p,.3);
close(m.fringe(180,.4).purity,.58);
for(const phi of [0,60,90,180,270,360]){
    close(m.fringe(phi,0).p,.5);
    close(m.fringe(phi,1).p,Math.cos(phi*Math.PI/360)**2);
}
for(const l of [0,.4,1]){
    const s=m.correlation(l);
    close(s.xx,l);close(s.zz,1);close(s.purity,(1+l*l)/2);
    assert.deepEqual(s.p,[.5,0,0,.5]);
}
close(m.cloning(0).fidelity,1);
close(m.cloning(90).fidelity,.5);
close(m.cloning(180).fidelity,1);
for(const theta of [0,30,90,120,180]){
    const s=m.signalling(theta),v=m.transfer(theta),c=m.cloning(theta);
    assert.deepEqual(s.unconditional,[.5,.5]);
    close(s.conditional[0],Math.cos(theta*Math.PI/360)**2);
    close(s.conditional[0]+s.conditional[1],1);
    close(v.environment,Math.sin(theta*Math.PI/360)**2);
    close(v.system,0);close(v.joint.reduce((a,b)=>a+b,0),1);
    close(c.p.reduce((a,b)=>a+b,0),1);
    const actual=[c.a,0,0,c.b];
    const desired=[c.a*c.a,c.a*c.b,c.b*c.a,c.b*c.b];
    close(c.fidelity,actual.reduce((s,x,i)=>s+x*desired[i],0)**2);
}
for(let mask=0;mask<4;mask++){
    const k=m.kickback(mask);
    // Independent Walsh-Hadamard transform of all four phase signs.
    for(let y=0;y<4;y++){
        let amp=0;
        for(let x=0;x<4;x++){
            const parity=((x&y)&1)+(((x&y)>>1)&1);
            amp+=(-1)**parity*k.signs[x]/4;
        }
        close(k.p[y],amp*amp);
    }
}
assert.throws(()=>m.uniform(1.5),RangeError);
assert.throws(()=>m.fringe(0,1.1),RangeError);
assert.throws(()=>m.cloning(-1),RangeError);
assert.throws(()=>m.kickback(4),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "phenomena-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
