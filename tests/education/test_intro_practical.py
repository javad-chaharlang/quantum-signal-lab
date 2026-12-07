"""Validate chapter-one models, reproducible sampling and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_intro_practical_parity():
    en = ROOT / "en" / "javascripts" / "intro-practical.js"
    fa = ROOT / "fa" / "javascripts" / "intro-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_intro_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {hadamard,interference,sample,bell}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(const bit of [0,1]){
    let r=hadamard(bit,true);
    close(r.probabilities[0],.5);close(r.probabilities[1],.5);
    close(r.xmean,bit?-1:1);
    assert.deepEqual(hadamard(bit,false).probabilities,[1-bit,bit]);
}
for(const [phi,p] of [[0,1],[60,.75],[90,.5],[120,.25],[180,0],[240,.25],[360,1]]){
    const r=interference(phi);close(r[0],p);close(r[0]+r[1],1);
}
assert.deepEqual(bell(true),[.5,0,0,.5]);
assert.deepEqual(bell(false),[.5,0,.5,0]);
assert.deepEqual(sample(0,128,42),[0,128]);
assert.deepEqual(sample(1,128,42),[128,0]);
const counts=sample(.5,8192,42);
assert.deepEqual(counts,sample(.5,8192,42));
assert.equal(counts[0]+counts[1],8192);
assert.ok(Math.abs(counts[0]/8192-.5)<.03);
assert.throws(()=>sample(.5,0,42),RangeError);
assert.throws(()=>sample(.5,128,0),RangeError);
assert.throws(()=>interference(-1),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "intro-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
