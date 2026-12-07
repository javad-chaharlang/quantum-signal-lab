"""Validate reconstruction metrics, missing observations, and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_capstone_explorer_parity():
    en = ROOT / "en" / "javascripts" / "capstone-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "capstone-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_capstone_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
let q=calculate(10,15);
assert.equal(q.coverage,1);
assert.equal(q.mse,50);
assert.ok(Math.abs(q.psnr-10*Math.log10(65025/50))<1e-10);
q=calculate(10,13);
assert.equal(q.coverage,.75);
assert.ok(Math.abs(q.mse-100/3)<1e-10);
q=calculate(0,15);
assert.equal(q.mse,0);
assert.equal(q.psnr,Infinity);
q=calculate(10,0);
assert.equal(q.coverage,0);
assert.equal(q.mse,null);
assert.equal(q.psnr,null);
for(const error of [0,85])for(let mask=0;mask<16;mask++){
    q=calculate(error,mask);
    assert.ok(q.candidate.every(x=>x>=0&&x<=255));
    assert.equal(q.coverage,q.visible.filter(Boolean).length/4);
}
for(const args of [[-1,15],[86,15],[10,-1],[10,16],[10,1.5]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "capstone-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
