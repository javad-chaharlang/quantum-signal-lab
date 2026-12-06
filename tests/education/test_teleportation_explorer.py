"""Validate all ideal teleportation branches and bilingual model parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_teleportation_explorer_parity():
    en = ROOT / "en" / "javascripts" / "teleportation-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "teleportation-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_teleportation_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(const theta of [0,30,60,90,120,180])
for(const phi of [0,90,180,270,360])
for(const m0 of [0,1])
for(const m1 of [0,1]){
    const q=calculate(theta,phi,m0,m1);
    close(q.probability,.25);
    close(q.fidelity,1);
    q.after.forEach((v,i)=>v.forEach((x,j)=>close(x,q.input[i][j])));
}
let q=calculate(0,0,0,1);
close(q.before[1][0],1);close(q.before[0][0],0);
q=calculate(90,0,1,0);
close(q.before[1][0],-Math.SQRT1_2);
assert.throws(()=>calculate(181,0,0,0),RangeError);
assert.throws(()=>calculate(90,361,0,0),RangeError);
assert.throws(()=>calculate(90,0,2,0),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "teleportation-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
