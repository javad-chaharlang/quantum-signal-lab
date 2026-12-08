"""Validate exact teaching models and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_algorithms_practical_parity():
    en = ROOT / "en" / "javascripts" / "algorithms-practical.js"
    fa = ROOT / "fa" / "javascripts" / "algorithms-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_algorithms_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`actual=${a}, expected=${b}`);
for(const a of [0,1])for(const b of [0,1]){
    close(m.deutsch(a,b)[a^b],1);
}
for(let n=1;n<=6;n++)for(let s=0;s<2**n;s++)for(const offset of [0,1]){
    const p=m.linear(n,s,offset);
    close(p[s],1);close(p.reduce((a,b)=>a+b,0),1);
}
for(let n=2;n<=4;n++)for(let s=1;s<2**n;s++){
    for(let rows=0;rows<n;rows++){
        const r=m.simon(n,s,rows);
        assert.equal(r.allowed.length,2**(n-1));
        assert.equal(r.equations.length,rows);
        assert.equal(r.candidates.length,2**(n-rows)-1);
        assert.ok(r.candidates.includes(s));
        if(rows===n-1)assert.deepEqual(r.candidates,[s]);
    }
}
close(m.grover(3,1,2).p,.9453125);
close(m.grover(2,1,1).p,1);
for(let n=1;n<=4;n++)for(let j=0;j<2**n;j++){
    const f=m.qft(n,j,false),g=m.qft(n,j,true);
    f.forEach(([a,b],k)=>{close(a*a+b*b,1/2**n);close(a,g[k][0]);close(b,-g[k][1]);});
}
for(let n=1;n<=6;n++){
    for(let y=0;y<2**n;y++)close(m.qpe(n,y/2**n)[y],1);
    for(const phi of [0,.03,.19,.375,.63,.999,1]){
        const p=m.qpe(n,phi);close(p.reduce((a,b)=>a+b,0),1);
    }
}
assert.deepEqual(m.orderDemo(15,2).factors.sort((a,b)=>a-b),[3,5]);
assert.equal(m.orderDemo(15,14).reason,"minus-one");
assert.equal(m.orderDemo(21,4).reason,"odd");
assert.equal(m.orderDemo(15,3).reason,"noncoprime");
const a=Math.sin(Math.PI/8)**2,r=m.qae(3,a);
close(r.probabilities[1],.5);close(r.probabilities[7],.5);close(r.mean,a);
for(const a of [0,.15,.4,.7,1]){
    const r=m.qae(5,a);
    close(r.probabilities.reduce((s,p)=>s+p,0),1);
    assert.ok(r.mean>=-1e-10&&r.mean<=1+1e-10);
}
assert.throws(()=>m.linear(3,8),RangeError);
assert.throws(()=>m.simon(3,0,2),RangeError);
assert.throws(()=>m.grover(3,8,1),RangeError);
assert.throws(()=>m.qpe(3,1.1),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "algorithms-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
