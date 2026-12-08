"""Validate all five additional hardware models and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_hardware_completion_parity():
    en = ROOT / "en" / "javascripts" / "hardware-practical.js"
    fa = ROOT / "fa" / "javascripts" / "hardware-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_hardware_completion_models():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(let theta=0;theta<=360;theta++){
    const r=m.ion(theta);
    close(r.p00+r.p11,1);
    close(r.concurrence,2*Math.sqrt(r.p00*r.p11));
}
close(m.ion(90).concurrence,1);
close(m.ion(180).concurrence,0);
for(let theta=0;theta<=90;theta++) {
    const r=m.photon(theta);close(r.p0+r.p1,1);
}
close(m.photon(45).p1,.5);
close(m.rydberg(2,Math.PI/2).real,-1);
close(m.rydberg(2,Math.PI/2).concurrence,1);
close(m.rydberg(0,4).concurrence,0);
close(m.spin(2,Math.PI/4).p1,.5);
close(m.spin(2,Math.PI/2).p1,1);
for(let d=1;d<=8;d++)for(const restore of [0,1]){
    const r=m.route(d,restore);
    assert.equal(r.swaps,(d-1)*(1+restore));
    assert.equal(r.cx,3*r.swaps+1);
}
assert.deepEqual(m.route(2,1),{swaps:2,cx:7,width:3});
assert.throws(()=>m.route(2.5,1),RangeError);
assert.throws(()=>m.ion(-1),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "hardware-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
