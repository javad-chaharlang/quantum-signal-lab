"""Validate the explicit swap-routing strategy and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_routing_explorer_parity():
    en = ROOT / "en" / "javascripts" / "routing-explorer.js"
    fa = ROOT / "fa" / "javascripts" / "routing-explorer.js"
    assert en.read_bytes() == fa.read_bytes()


def test_routing_explorer_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const {calculate}=require(process.argv[1]);
assert.deepEqual(calculate(4,"line",0,3,true),{path:[0,1,2,3],distance:3,swaps:4,cx:13});
assert.deepEqual(calculate(4,"line",3,0,false),{path:[3,2,1,0],distance:3,swaps:2,cx:7});
assert.deepEqual(calculate(4,"complete",0,3,true),{path:[0,3],distance:1,swaps:0,cx:1});
for(let n=2;n<=8;n++)
for(let a=0;a<n;a++)
for(let b=0;b<n;b++)if(a!==b){
    const q=calculate(n,"line",a,b,false);
    assert.equal(q.distance,Math.abs(a-b));
    assert.equal(q.cx,3*(q.distance-1)+1);
    assert.equal(q.path[0],a);
    assert.equal(q.path.at(-1),b);
}
for(const args of [[1,"line",0,1,true],[4,"line",1,1,true],[4,"star",0,3,true]]){
    assert.throws(()=>calculate(...args),RangeError);
}
"""
    path = ROOT / "en" / "javascripts" / "routing-explorer.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
