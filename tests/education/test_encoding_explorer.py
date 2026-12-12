"""Validate encoding explorer normalization, sign sensitivity and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_encoding_explorer_parity():
    en = ROOT / "en" / "javascripts" / "encoding-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "encoding-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_encoding_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
let q=calculate(3,4,.5);
close(q.norm,5);close(q.amplitude[0],.6);close(q.amplitude[1],.8);
close(q.probabilities[0],.36);close(q.probabilities[1],.64);
close(q.xmean,.96);close(q.angleP,.5);
q=calculate(3,-4,.5);
close(q.probabilities[0],.36);close(q.probabilities[1],.64);
close(q.xmean,-.96);
q=calculate(6,8,1);
close(q.norm,10);close(q.probabilities[0],.36);close(q.angleP,1);
q=calculate(0,0,0);
assert.equal(q.amplitude,null);assert.equal(q.probabilities,null);
close(q.angleP,0);
for(const scale of [Number.MIN_VALUE,1e-200,1,10]){
    q=calculate(scale,-scale,.5);
    assert.equal(q.norm,Math.hypot(scale,scale));
    close(q.amplitude[0],Math.SQRT1_2);
    close(q.amplitude[1],-Math.SQRT1_2);
    close(q.probabilities.reduce((s,v)=>s+v,0),1);
    close(q.xmean,-1);
}
q=calculate(0,Number.MIN_VALUE,.5);
close(q.amplitude[1],1);close(q.probabilities[1],1);close(q.xmean,0);
for(const a of [-10,-3,0,3,10])
for(const b of [-10,-4,0,4,10]){
    q=calculate(a,b,.25);
    if(a||b)close(q.probabilities.reduce((s,v)=>s+v,0),1);
}
for(const args of [[11,0,0],[0,0,1.1],[NaN,0,0]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "encoding-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
