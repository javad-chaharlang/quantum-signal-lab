"""Validate quantum protocol models and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_protocols_practical_parity():
    en = ROOT / "en" / "javascripts" / "protocols-practical.js"
    fa = ROOT / "fa" / "javascripts" / "protocols-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_protocols_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`actual=${a}, expected=${b}`);
for(const theta of [0,30,60,90,180])for(const phi of [0,45,90,180,270,360]){
    let meanF=0;
    for(const a of [0,1])for(const b of [0,1]){
        const before=m.teleport(theta,phi,a,b,false);
        const after=m.teleport(theta,phi,a,b,true);
        close(before.prob,.25);close(after.f,1);
        meanF+=before.f/4;
        for(let i=0;i<2;i++)for(let j=0;j<2;j++)close(after.after[i][j],after.input[i][j]);
    }
    close(meanF,.5);
    close(m.average(theta,phi,false).f,.5);
    close(m.average(theta,phi,true).f,1);
}
const dense=[];
for(const a of [0,1])for(const b of [0,1]){
    const r=m.dense(a,b);assert.equal(r.index,a+2*b);
    dense.push(r.v);close(r.v.reduce((s,v)=>s+v*v,0),1);
    for(let i=0;i<4;i++)close(r.p[i],i===a+2*b?1:0);
    const sw=m.swapping(a,b,false);
    close(sw.prob,.25);close(sw.v.reduce((s,v)=>s+v*v,0),1);
    const corrected=m.swapping(a,b,true);
    close(corrected.v[0],Math.SQRT1_2);close(corrected.v[3],Math.SQRT1_2);
    close(corrected.v[1],0);close(corrected.v[2],0);
}
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    close(dense[i].reduce((s,v,k)=>s+v*dense[j][k],0),i===j?1:0);
}
close(m.dense(1,1).v[1],-Math.SQRT1_2);
close(m.swap(0,1).p0,1);close(m.swap(90,1).p0,.75);
close(m.swap(180,1).p0,.5);close(m.swap(180,0).p0,.75);
close(m.hadamard(90,true).p0,1);close(m.hadamard(90,false).p0,.5);
close(m.hadamard(270,true).p0,0);
close(m.bb84(0).qber,0);close(m.bb84(.5).qber,.125);close(m.bb84(1).qber,.25);
close(m.e91(1,45).chsh,2*Math.SQRT2);
close(m.e91(0,45).chsh,Math.SQRT2);
close(m.e91(0,45).matchingZ,1);
assert.throws(()=>m.teleport(60,0,2,0,true),RangeError);
assert.throws(()=>m.swap(90,2),RangeError);
assert.throws(()=>m.bb84(-1),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "protocols-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
