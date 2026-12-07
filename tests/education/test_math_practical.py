"""Validate chapter-two analytical models and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_math_practical_parity():
    en = ROOT / "en" / "javascripts" / "math-practical.js"
    fa = ROOT / "fa" / "javascripts" / "math-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_math_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
close(m.complex(1,1).r,Math.SQRT2);
close(m.complex(-1,1).phi,135);
close(m.complex(-1,-1).phi,-135);
assert.equal(m.complex(0,0).phi,null);
close(m.inner(180).overlap,0);
close(m.inner(90).imag,.5);
close(m.inner(90).overlap,.5);
assert.equal(m.spectral("S").hermitian,false);
assert.equal(m.spectral("H").unitary,true);
const t=m.tensor(90,180);
close(t.p[1],.5);close(t.p[3],.5);
close(m.tensor(180,0).p[2],1);
close(m.tensor(0,180).p[1],1);
for(const a of [0,30,90,180])for(const b of [0,30,90,180]){
    close(m.tensor(a,b).p.reduce((x,y)=>x+y,0),1);
}
close(m.rotation(60).p,.25);
close(m.rotation(360).c,-1);
close(m.statistics(.25,64).variance,.75);
close(m.statistics(.25,64).mean,-.5);
close(m.statistics(.25,256).se,m.statistics(.25,64).se/2);
close(m.statistics(1,16).se,0);
close(m.svd(3,1,1).error,1);
close(m.svd(3,1,1).energy,.9);
assert.deepEqual(m.svd(1,3,1).kept,[0,3]);
close(m.svd(3,1,2).error,0);
assert.equal(m.svd(0,0,1).energy,null);
assert.throws(()=>m.complex(5,0),RangeError);
assert.throws(()=>m.spectral("Y"),RangeError);
assert.throws(()=>m.statistics(.5,0),RangeError);
assert.throws(()=>m.svd(1,2,3),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "math-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
