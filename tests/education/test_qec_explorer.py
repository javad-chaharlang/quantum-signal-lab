"""Validate three-qubit syndrome lookup and ideal repetition failure."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_qec_explorer_parity():
    en = ROOT / "en" / "javascripts" / "qec-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "qec-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_qec_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(const [e,s] of [[-1,"00"],[0,"01"],[1,"11"],[2,"10"]]){
    const q=calculate(.1,e,3);
    assert.equal(q.syndrome,s);
    assert.equal(q.correction,e);
    close(q.logical,.028);
}
close(calculate(.1,0,5).logical,.00856);
close(calculate(.1,0,7).logical,.002728);
for(const n of [3,5,7]){
    close(calculate(0,-1,n).logical,0);
    close(calculate(.5,-1,n).logical,.5);
    for(let i=0;i<=50;i++)assert.ok(calculate(i/100,-1,n).logical<=i/100+1e-12);
}
for(const args of [[.6,0,3],[.1,3,3],[.1,0,4]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "qec-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
