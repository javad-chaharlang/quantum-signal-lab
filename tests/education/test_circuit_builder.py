"""Validate circuit builder statevector identities and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_circuit_builder_parity():
    en = ROOT / "en" / "javascripts" / "circuit-builder.js"
    fa = ROOT / "fa" / "javascripts" / "circuit-builder.js"
    assert en.read_bytes() == fa.read_bytes()


def test_circuit_builder_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
const vector=(a,b)=>a.forEach((v,i)=>close(v,b[i]));
const g=(gate,target)=>({gate,target});
const bell=[g("H",0),g("CX",1)];
vector(calculate([]).p,[1,0,0,0]);
vector(calculate([g("X",0)]).p,[0,1,0,0]);
vector(calculate([g("X",1)]).p,[0,0,1,0]);
vector(calculate(bell).p,[.5,0,0,.5]);
vector(calculate([...bell,g("Z",0)]).state[3],[-Math.SQRT1_2,0]);
vector(calculate([...bell,g("CX",1),g("H",0)]).p,[1,0,0,0]);
vector(calculate([g("X",1),g("CX",0)]).p,[0,0,0,1]);
vector(calculate([g("Y",0)]).state[1],[0,1]);
vector(calculate([g("H",1),g("S",1)]).state[2],[0,Math.SQRT1_2]);
for(const gate of ["H","X","Y","Z","S","T","CX"])
for(const target of [0,1]){
    const q=calculate([...bell,g(gate,target)]);
    close(q.p.reduce((a,b)=>a+b,0),1);
}
assert.throws(()=>calculate([g("bad",0)]),RangeError);
assert.throws(()=>calculate([g("X",2)]),RangeError);
assert.throws(()=>calculate(Array(33).fill(g("H",0))),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "circuit-builder.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
