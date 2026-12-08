"""Validate capstone models, missing observations, and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_capstone_practical_parity():
    en = ROOT / "en" / "javascripts" / "capstone-practical.js"
    fa = ROOT / "fa" / "javascripts" / "capstone-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_capstone_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`actual=${a}, expected=${b}`);
for(let b=2;b<=6;b++)for(let x=-(2**(b-1));x<2**(b-1);x++){
    const r=m.audio(x,b);
    assert.equal(r.offset-2**(b-1),x);
    assert.equal(r.twos>=2**(b-1)?r.twos-2**b:r.twos,x);
}
assert.deepEqual(m.audio(-3,3),{offset:1,twos:5,width:6});
const r=m.image(85,8192,42);
close(r.p,.25);assert.deepEqual(r,m.image(85,8192,42));
assert.ok(Math.abs(r.frqi-85)<8);assert.equal(r.neqr,85);
close(m.image(0,8192,42).frqi,0);
close(m.image(255,8192,42).frqi,255);
for(let seed=1;seed<100;seed++){
    const s=m.image(85,1,seed);
    if(!s.hits){assert.equal(s.frqi,null);assert.equal(s.neqr,null);}
}
for(let k=-3;k<=3;k++)for(const b of [0,1]){
    const s=m.toggle(k,b);
    assert.notEqual(s.out,4);
    assert.equal(m.toggle(Math.round(s.decoded*4),b).out,s.word);
}
assert.equal(m.toggle(-3,0).blocked,true);
for(const a of [0,1])for(const b of [0,1]){
    const h=m.hiding(a,b);
    assert.deepEqual(h.extracted,[a,b]);
    assert.deepEqual(h.restored,[0,1,2,3]);
}
close(m.hiding(1,0).mse,.5);
close(m.kernel(.4,1.4),Math.cos(.5)**2);
close(m.kernel(.4,.4),1);
assert.deepEqual(m.choose(4).best,{cx:6,depth:9,seed:3});
for(let k=1;k<=4;k++)assert.equal(m.choose(k).rows.length,k);
close(m.assess([0,0,2]).ber,.5);
close(m.assess([0,0,2]).failure,2/3);
assert.equal(m.assess([0,1,2]).decision,"inconclusive");
assert.equal(m.assess([0,1,1]).decision,"accept");
assert.equal(m.assess([2,2,2]).ber,null);
assert.equal(m.quality(10,15).mse,50);
assert.equal(m.quality(10,0).psnr,null);
assert.equal(m.quality(0,15).psnr,Infinity);
for(let mask=0;mask<=15;mask++){
    const q=m.quality(10,mask);
    close(q.coverage,mask.toString(2).replaceAll("0","").length/4);
}
assert.throws(()=>m.toggle(-4,0),RangeError);
assert.throws(()=>m.assess([0,1,3]),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "capstone-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
