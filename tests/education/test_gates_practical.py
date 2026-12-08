"""Validate gate experiments in both language editions."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_gates_practical_parity():
    en = ROOT / "en" / "javascripts" / "gates-practical.js"
    fa = ROOT / "fa" / "javascripts" / "gates-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_gates_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const g=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
const norm=r=>close(r.p.reduce((a,b)=>a+b,0),1);
close(g.single("Y",0,60).v[1][1],1);
close(g.single("RY",0,60).p[1],.25);
close(g.single("RX",0,60).v[1][1],-.5);
close(g.single("RZ",0,60).p[0],1);
for(const gate of ["I","X","Y","Z","H","S","Sdg","T","Tdg","RX","RY","RZ","P","U"])
for(const i of [-1,0,1])for(const angle of [-180,0,60,360]){
    norm(g.single(gate,i,angle,45,-30));
    const a=g.single(gate,0,angle,45,-30).v,b=g.single(gate,1,angle,45,-30).v;
    let re=0,im=0;
    for(let j=0;j<2;j++){re+=a[j][0]*b[j][0]+a[j][1]*b[j][1];
        im+=a[j][0]*b[j][1]-a[j][1]*b[j][0];}
    close(re,0);close(im,0);
}
close(g.controlled("X",1,60).p[3],1);
close(g.controlled("X",2,60).p[2],1);
close(g.controlled("P",-1,60).v[1][1],0);
close(g.controlled("RZ",-1,60).v[1][1],-.25);
close(g.exchange("iSWAP",1).v[2][1],1);
close(g.interaction("XX",0,90).v[3][1],-Math.SQRT1_2);
close(g.interaction("YY",0,90).v[3][1],Math.SQRT1_2);
close(g.interaction("ZZ",0,90).p[0],1);
for(const i of [-1,0,1,2,3])for(const axis of ["XX","YY","ZZ"]){
    norm(g.interaction(axis,i,37));
}
close(g.triple("CCX",3).p[7],1);
close(g.triple("CSWAP",3).p[5],1);
close(g.triple("CCZ",7).v[7][0],-1);
for(const n of [3,4])for(let pattern=0;pattern<2**(n-1);pattern++){
    for(let i=0;i<2**n;i++){
        const expected=(i&(2**(n-1)-1))===pattern?i^(2**(n-1)):i;
        close(g.multi("X",i,60,n,pattern).p[expected],1);
    }
    norm(g.multi("RY",-1,60,n,pattern));
    norm(g.multi("P",-1,60,n,pattern));
}
close(g.multi("RY",7,60,4,7).p[15],.25);
assert.deepEqual(g.conjugation("H"),[0,0,1]);
assert.deepEqual(g.conjugation("S"),[0,1,0]);
close(g.conjugation("T")[0],Math.SQRT1_2);
assert.throws(()=>g.single("invalid",0,0),RangeError);
assert.throws(()=>g.multi("X",0,60,3,4),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "gates-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
