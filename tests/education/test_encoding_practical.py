"""Validate bounded encoding and finite-shot models in both languages."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_encoding_practical_parity():
    en = ROOT / "en" / "javascripts" / "encoding-practical.js"
    fa = ROOT / "fa" / "javascripts" / "encoding-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_encoding_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`actual=${a}, expected=${b}`);
for(let n=1;n<=6;n++)for(let w=0;w<2**n;w++){
    const r=m.word(w,n);assert.equal(r.label.length,n);
    assert.equal(r.gates.reduce((s,j)=>s+2**j,0),w);
}
const a=m.amplitude(3,-4,2);
close(a.norm,Math.sqrt(29));close(a.p[1],16/29);close(a.xmean,-24/29);
close(m.amplitude(3,4,2).xmean,24/29);
assert.equal(m.amplitude(0,0,0).p,null);
for(const scale of [Number.MIN_VALUE,1e-200,1,5]){
    const scaled=m.amplitude(scale,-scale,0);
    assert.equal(scaled.norm,Math.hypot(scale,scale));
    close(scaled.v[0][0],Math.SQRT1_2);
    close(scaled.v[1][0],-Math.SQRT1_2);
    close(scaled.p.reduce((s,v)=>s+v,0),1);
    close(scaled.xmean,-1);
}
const imaginary=m.amplitude(0,0,Number.MIN_VALUE);
close(imaginary.v[2][1],1);close(imaginary.p[2],1);close(imaginary.xmean,0);
assert.throws(()=>m.amplitude(5.01,0,0),RangeError);
for(let x=0;x<=100;x++)close(m.angle(x/100).decoded,x/100);
for(let phi=0;phi<=360;phi+=5){
    const r=m.phase(phi);r.p.forEach(p=>close(p,.25));
    close(r.interference.reduce((s,p)=>s+p,0),1);
}
assert.equal(m.probability([0,0,0,0]),null);
assert.equal(m.probability([0,0,1,1]).low,null);
const d=m.probability([1,2,3,4]);close(d.p[3],.4);
close(Math.sin(d.root/2)**2,.7);close(Math.sin(d.low/2)**2,2/3);
close(Math.sin(d.high/2)**2,4/7);
for(let x=0;x<=255;x++){
    const r=m.frqi([0,x,170,255]);close(r.decoded[1],x);
    close(r.joint.reduce((s,p)=>s+p,0),1);
    for(let i=0;i<4;i++)close(r.joint[i]+r.joint[i+4],.25);
}
const shot=m.sampleFrqi([0,85,170,255],1,42);
assert.equal(shot.decoded.filter(x=>x===null).length,3);
const s=m.sampleFrqi([0,85,170,255],8192,42);
assert.deepEqual(s,m.sampleFrqi([0,85,170,255],8192,42));
assert.equal(s.counts.reduce((a,b)=>a+b,0),8192);
close(s.decoded[0],0);close(s.decoded[3],255);
assert.ok(Math.abs(s.decoded[1]-85)<8);
assert.deepEqual(m.neqr([0,1,3,2]).indices,[0,5,11,14]);
assert.equal(m.neqr([0,1,3,2]).writes,4);
for(let l=1;l<=4;l++){
    close(m.kernel(.1,.2,l),1);
    const v=m.feature(.7,.5,l);close(v.reduce((s,[a,b])=>s+a*a+b*b,0),1);
    assert.ok(m.kernel(.7,.5,l)>=0&&m.kernel(.7,.5,l)<=1);
}
close(m.hamiltonian(.7,.4).angle,.56);
close(m.hamiltonian(0,3).pX,1);
assert.throws(()=>m.word(8,3),RangeError);
assert.throws(()=>m.frqi([0,1,2,256]),RangeError);
assert.throws(()=>m.feature(0,0,0),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "encoding-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
