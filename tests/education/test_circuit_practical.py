"""Validate circuit-design experiments and boundary cases in both languages."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_circuit_practical_parity():
    en = ROOT / "en" / "javascripts" / "circuit-practical.js"
    fa = ROOT / "fa" / "javascripts" / "circuit-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_circuit_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
close(m.sequence("HZH",0,false).p[1],1);
close(m.sequence("XH",0,false).v[1],-Math.SQRT1_2);
close(m.sequence("HX",0,false).v[1],Math.SQRT1_2);
for(const word of ["HZH","XH","HX"])for(const i of [0,1]){
    close(m.sequence(word,i,true).p[i],1);
}
// Appending the same sequence is accidentally correct for the palindrome only.
for(const i of [0,1]){
    const palindrome=m.sequence("HZH",i,true,true);
    close(palindrome.v[i],1);
    close(palindrome.v[1-i],0);
    const nonpalindrome=m.sequence("XH",i,true,true);
    close(nonpalindrome.v[i],0);
    close(nonpalindrome.v[1-i],i===0?-1:1);
}
for(const a of [0,1])for(const b of [0,1])
for(const s of [0,1])for(const c of [0,1]){
    const r=m.adder(a,b,s,c,false);
    assert.equal(r.sum,s^a^b);assert.equal(r.carry,c^(a&b));
    assert.equal(m.adder(a,b,s,c,true).index,a+2*b+4*s+8*c);
}
for(let stage=0;stage<4;stage++){
    const r=m.workspace(stage);close(r.p.reduce((a,b)=>a+b,0),1);
    close(r.p.slice(4).reduce((a,b)=>a+b,0),r.ancilla);
}
assert.deepEqual(m.workspace(3).v,[.5,-.5,-.5,.5,0,0,0,0]);
for(let mark=0;mark<4;mark++){
    close(m.oracle(mark).v[mark],-.5);
    assert.deepEqual(m.oracle(mark).p,[.25,.25,.25,.25]);
}
for(let a=0;a<4;a++)for(const theta of [0,60,90,180]){
    const r=m.mux(a,theta);close(r.p[a+4],m.binding(theta)[1]);
    close(r.p.reduce((a,b)=>a+b,0),1);
}
close(m.dynamic(.5,true).xx,1);close(m.dynamic(.5,false).purity,.5);
assert.deepEqual(m.dynamic(.5,true).p,m.dynamic(.5,false).p);
close(m.resetPair(true).purity,.5);
assert.deepEqual(m.resetPair(true).p,[.5,0,.5,0]);
assert.deepEqual(m.resources(2),{logical:3,cx:12,u:19,total:31});
assert.throws(()=>m.adder(2,0,0,0,false),RangeError);
assert.throws(()=>m.mux(4,60),RangeError);
assert.throws(()=>m.resources(9),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "circuit-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
