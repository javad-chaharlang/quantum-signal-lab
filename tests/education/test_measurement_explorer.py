"""Test ideal measurement estimates and finite-look interval calculations."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_measurement_explorer_parity():
    en = ROOT / "en" / "javascripts" / "measurement-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "measurement-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_measurement_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
const q=calculate(60,100,25,.05,16);
close(q.p,.25);close(q.hat,.25);close(q.z,.5);
close(q.lo,.25-Math.sqrt(Math.log(40)/200));
close(q.hi,.25+Math.sqrt(Math.log(40)/200));
assert.equal(q.coverage,93);
close(calculate(0,100,0,.05,4).lo,0);
close(calculate(180,100,100,.05,4).hi,1);
assert.equal(calculate(90,100,50,.05,4).coverage,18);
assert.ok(calculate(60,10000,2500,.05,16).hi<q.hi);
assert.ok(calculate(60,100,25,.01,16).hi>q.hi);
for(const args of [[-1,100,25,.05,16],[60,0,0,.05,16],
    [60,100,101,.05,16],[60,100,25,0,16],[60,100,25,.05,0]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "measurement-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
