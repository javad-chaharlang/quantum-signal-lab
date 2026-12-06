"""Validate Grover rotations and explicitly matched classical reference."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_grover_explorer_parity():
    en = ROOT / "en" / "javascripts" / "grover-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "grover-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_grover_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
let q=calculate(2,1,1);
close(q.quantum,1);
close(q.classical,1-(3/4)**2);
assert.equal(q.firstPeak,1);
q=calculate(3,1,2);
close(q.quantum,121/128);
assert.equal(q.firstPeak,2);
assert.ok(calculate(3,1,3).quantum<q.quantum);
for(let n=2;n<=8;n++)
for(const m of [1,2,2**n-1]){
    q=calculate(n,m,0);
    close(q.quantum,m/2**n);
    close(q.classical,m/2**n);
    for(let r=1;r<=32;r++){
        const next=calculate(n,m,r);
        assert.ok(next.quantum>=0 && next.quantum<=1);
        assert.ok(next.classical>=q.classical && next.classical<=1);
        q=next;
    }
}
for(const args of [[1,1,0],[3,0,0],[3,8,0],[3,1,-1],[3,1,257]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "grover-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
