"""Validate pure-state information quantities and bilingual model parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_information_explorer_parity():
    en = ROOT / "en" / "javascripts" / "information-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "information-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_information_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
let q=calculate(0);
close(q.f,1);close(q.d,0);close(q.success,.5);close(q.chi,0);
q=calculate(180);
close(q.f,0);close(q.d,1);close(q.success,1);close(q.chi,1);
q=calculate(90);
close(q.f,.5);close(q.d,Math.SQRT1_2);
close(q.success,(1+Math.SQRT1_2)/2);
assert.ok(Math.abs(q.chi-.6008760367)<1e-9);
for(let a=0;a<=180;a++){
    q=calculate(a);
    close(q.f+q.d*q.d,1);
    assert.ok(q.chi>=0 && q.chi<=1);
    close(q.success,(1+q.d)/2);
}
for(const a of [-1,181,NaN])assert.throws(()=>calculate(a),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "information-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
