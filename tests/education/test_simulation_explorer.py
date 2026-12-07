"""Validate dense memory floor and fixed-look sampling budgets."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_simulation_explorer_parity():
    en = ROOT / "en" / "javascripts" / "simulation-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "simulation-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_simulation_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
let q=calculate(10,.05,.05);
assert.equal(q.stateBytes,16384);
assert.equal(q.densityBytes,16777216);
assert.equal(q.shots,738);
for(let n=1;n<40;n++){
    q=calculate(n,.05,.05);
    const next=calculate(n+1,.05,.05);
    assert.equal(next.stateBytes,2*q.stateBytes);
    assert.equal(next.densityBytes,4*q.densityBytes);
    assert.equal(next.shots,q.shots);
}
assert.ok(calculate(10,.01,.05).shots>q.shots);
assert.ok(calculate(10,.05,.01).shots>q.shots);
for(const args of [[0,.05,.05],[41,.05,.05],[10,0,.05],[10,.05,1]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "simulation-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
