"""Validate the exact single-qubit energy model and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_variational_explorer_parity():
    en = ROOT / "en" / "javascripts" / "variational-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "variational-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_variational_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
close(calculate(0).energy,1);
close(calculate(90).energy,.5);
close(calculate(180).energy,-1);
close(calculate(270).energy,-.5);
const optimum=180+Math.atan(.5)*180/Math.PI;
close(calculate(optimum).energy,-Math.sqrt(1.25));
close(calculate(optimum).gradient,0);
for(let t=0;t<=360;t++)assert.ok(calculate(t).energy>=-Math.sqrt(1.25)-1e-12);
for(const t of [-1,361,NaN])assert.throws(()=>calculate(t),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "variational-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
