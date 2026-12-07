"""Validate resource accounting and bilingual model parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_resource_explorer_parity():
    en = ROOT / "en" / "javascripts" / "resource-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "resource-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_resource_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
let q=calculate(8,16,.05,.05);
assert.equal(q.N,256);
assert.equal(q.rounds,12);
assert.equal(q.stateBytes,4096);
assert.equal(q.perAddress,1293);
assert.equal(q.conditionalTotal,20688);
for(let n=2;n<=30;n++){
    q=calculate(n,1,.05,.05);
    assert.ok(q.groverSuccess>.9);
    assert.equal(q.perAddress,738);
    assert.equal(q.stateBytes,16*2**n);
}
assert.ok(calculate(8,16,.01,.05).perAddress>1293);
for(const args of [[1,1,.05,.05],[8,257,.05,.05],[8,0,.05,.05],[8,1,0,.05]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "resource-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
