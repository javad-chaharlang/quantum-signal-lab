"""Validate channel-specific Bloch coordinates and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_noise_explorer_parity():
    en = ROOT / "en" / "javascripts" / "noise-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "noise-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_noise_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
let q=calculate("amplitude",.36);
close(q.x,.8);close(q.z,.36);close(q.p1,.32);close(q.fidelity,.9);
close(q.purity,(1+.64+.1296)/2);
q=calculate("amplitude",1);
close(q.p1,0);close(q.purity,1);close(q.fidelity,.5);
for(const kind of ["phase","depolarizing"]){
    q=calculate(kind,1);
    close(q.p1,.5);close(q.purity,.5);close(q.fidelity,.5);
}
for(const kind of ["amplitude","phase","depolarizing"])
for(let i=0;i<=100;i++){
    q=calculate(kind,i/100);
    assert.ok(q.x*q.x+q.z*q.z<=1+1e-12);
    assert.ok(q.purity>=.5 && q.purity<=1+1e-12);
}
for(const args of [["bad",0],["phase",-1],["amplitude",NaN]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "noise-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
