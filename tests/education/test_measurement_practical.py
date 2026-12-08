"""Validate measurement models, statistical assumptions and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_measurement_practical_parity():
    en = ROOT / "en" / "javascripts" / "measurement-practical.js"
    fa = ROOT / "fa" / "javascripts" / "measurement-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_measurement_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
close(m.basis(90,90,"Y").p[0],1);
close(m.basis(90,90,"X").p[0],.5);
close(m.basis(90,90,"Z").p[0],.5);
assert.equal(m.partial(1,"1").p,null);
assert.deepEqual(m.partial(.5,"all").p,[.5,0,0,.5]);
assert.deepEqual(m.partial(.5,"0").p,[1,0,0,0]);
close(m.trine(0)[0],2/3);
close(m.trine(120)[1],2/3);
for(let phi=0;phi<=360;phi+=5)close(m.trine(phi).reduce((a,b)=>a+b,0),1);
const shot=m.shots(60,8192,42);
close(shot.p,.25);assert.deepEqual(shot,m.shots(60,8192,42));
assert.ok(Math.abs(shot.hat-.25)<.03);
assert.equal(m.shots(0,128,42).k,0);
assert.equal(m.shots(180,128,42).k,128);
const ci=m.interval(100,25,.05,.05);
assert.equal(ci.budget,738);close(ci.lo,.25-Math.sqrt(Math.log(40)/200));
assert.equal(m.interval(100,0,.05,.05).lo,0);
assert.equal(m.interval(100,100,.05,.05).hi,1);
close(m.coverage(1,1,.05).exact,1);
close(m.coverage(2,2,.05).exact,.5);
close(m.coverage(4,3,.05).exact,0);
assert.equal(m.coverage(16,93,.05).budget,93);
for(const K of [2,4,16,64]){
    let previous=0;
    for(const n of [1,8,32,93,512]){
        const r=m.coverage(K,n,.05);
        assert.ok(r.exact+1e-12>=r.bound);
        assert.ok(r.exact+1e-12>=previous);
        previous=r.exact;
    }
}
const r=m.tomography(.8,.8,.8);
assert.ok(r.minEigen<0);close(Math.hypot(...r.projected),1);
close(r.projectedMinEigen,0);
close(m.tomography(0,0,.6).minEigen,.2);
const sh=m.shadow(8192,42);
assert.deepEqual(sh,m.shadow(8192,42));
assert.ok(Math.abs(sh.estimate-1)<.06);
close(sh.se,Math.sqrt(2/8192));
assert.throws(()=>m.interval(100,101,.05,.05),RangeError);
assert.throws(()=>m.shots(60,0,42),RangeError);
assert.throws(()=>m.coverage(0,5,.05),RangeError);
assert.throws(()=>m.tomography(1.1,0,0),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "measurement-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
