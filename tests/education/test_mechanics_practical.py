"""Validate chapter-three quantum mechanics models and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_mechanics_practical_parity():
    en = ROOT / "en" / "javascripts" / "mechanics-practical.js"
    fa = ROOT / "fa" / "javascripts" / "mechanics-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_mechanics_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
close(m.born(.3,90,1).probability,.7);
assert.equal(m.born(1,90,1).conditional,null);
assert.equal(m.born(0,0,1).conditional,1);
for(const axis of ["X","Z"])close(m.observe(.5,90,axis).mean,0);
close(m.observe(.5,90,"Y").mean,1);
close(m.observe(.5,90,"Y").variance,0);
close(m.evolve(2,Math.PI/4).p,.5);
close(m.evolve(0,6.3).p,0);
close(m.uncertainty(.5,0).product,1);
close(m.uncertainty(.5,0).lower,1);
close(m.uncertainty(.5,90).lower,0);
close(m.composite(.5).localPurity,.5);
close(m.composite(1).localPurity,1);
close(m.damping(.25,0,0).q,.25);
close(m.damping(.25,0,0).purity,.625);
close(m.damping(0,.5,90).im,-.5);
for(const p of [0,.25,.5,.75,1])for(const phi of [0,45,90,180,270,360]){
    const u=m.uncertainty(p,phi);
    assert.ok(u.product+1e-12>=u.lower);
    close(m.damping(0,p,phi).purity,1);
    close(m.damping(1,p,phi).purity,1);
    close(m.damping(1,p,phi).q,1);
}
assert.throws(()=>m.born(-1,0,0),RangeError);
assert.throws(()=>m.observe(.5,0,"I"),RangeError);
assert.throws(()=>m.evolve(5,1),RangeError);
assert.throws(()=>m.damping(-1,.5,0),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "mechanics-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
