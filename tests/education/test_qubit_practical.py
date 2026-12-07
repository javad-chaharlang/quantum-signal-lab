"""Validate qubit preparation, phase invariance, qudit and intensity models."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_qubit_practical_parity():
    en = ROOT / "en" / "javascripts" / "qubit-practical.js"
    fa = ROOT / "fa" / "javascripts" / "qubit-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_qubit_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
let s=m.state(60,90);
close(s.a,Math.sqrt(3)/2);close(s.bi,.5);close(s.p[2],.75);
s=m.state(60,45);close(s.x,Math.sqrt(6)/4);close(s.y,s.x);
for(const theta of [0,30,90,180])for(const phi of [0,45,90,180,270,360]){
    s=m.state(theta,phi);
    close(s.x*s.x+s.y*s.y+s.z*s.z,1);
    close(s.a*s.a+s.br*s.br+s.bi*s.bi,1);
    for(const axis of ["X","Y","Z"]){
        const p=m.measurement(theta,phi,axis);close(p[0]+p[1],1);
    }
}
for(const g of [0,45,180,360]){
    close(m.phase(0,g).pX,1);close(m.phase(180,g).pX,0);
    close(m.phase(180,g).pZ,.5);
}
close(m.state(90,0,.6).purity,.68);
close(m.state(90,0,0).purity,.5);
close(m.measurement(90,90,"Y")[0],1);
close(m.measurement(90,270,"Y")[0],0);
for(const d of [2,3,4,5])for(let k=0;k<d;k++){
    const v=m.qudit(d,k);
    close(v.length,d);
    for(const [a,b] of v)close(a*a+b*b,1/d);
    for(let j=0;j<d;j++){
        const w=m.qudit(d,j);let re=0,im=0;
        for(let i=0;i<d;i++){re+=v[i][0]*w[i][0]+v[i][1]*w[i][1];
            im+=v[i][0]*w[i][1]-v[i][1]*w[i][0];}
        close(re,j===k?1:0);close(im,0);
    }
}
close(m.intensity(5,15).p,.25);
for(const M of [15,31,255])for(let i=0;i<=M;i++){
    close(m.intensity(i,M).reconstructed,i);
}
assert.throws(()=>m.state(181,0),RangeError);
assert.throws(()=>m.qudit(3,3),RangeError);
assert.throws(()=>m.intensity(16,15),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "qubit-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
