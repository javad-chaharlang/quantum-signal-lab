"""Validate advanced teaching models and bilingual parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_advanced_practical_parity():
    en = ROOT / "en" / "javascripts" / "advanced-practical.js"
    fa = ROOT / "fa" / "javascripts" / "advanced-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_advanced_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`actual=${a}, expected=${b}`);
close(m.vqe(180).energy,-1);
close(m.vqe(180+Math.atan(.5)*180/Math.PI).gap,0);
for(let theta=0;theta<=360;theta+=5)assert.ok(m.vqe(theta).gap>=-1e-12);
close(m.qaoa(90,22.5).cut,1);
close(m.qaoa(270,22.5).cut,0);
for(const g of [0,45,90,180,270,360])for(const b of [0,22.5,90,180]){
    close(m.qaoa(g,b).p.reduce((s,p)=>s+p,0),1);
}
close(m.vqc(.4,.7).gradient,-Math.sin(1.1));
close(m.adiabatic(.5).gap,Math.SQRT2);
close(m.adiabatic(0).gap,2);
close(m.trotter(0,8).error,0);
let previous=Infinity;
for(const r of [1,2,4,8,16,32,64]){
    const e=m.trotter(.7,r);
    assert.ok(e.error<previous);previous=e.error;assert.equal(e.gates,2*r);
}
assert.ok(m.trotter(.7,16).error<.04);
// Independent matrix multiplication: compare the Frobenius norm divided by sqrt(2).
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const mm=(a,b)=>Array.from({length:4},(_,i)=>{
    const row=i>>1,col=i&1;
    return add(mul(a[2*row],b[col]),mul(a[2*row+1],b[2+col]));
});
for(const t of [.1,.7,1.3,2])for(const r of [1,2,5,16]){
    const c=Math.cos(t/r),s=Math.sin(t/r);
    const rx=[[c,0],[0,-s],[0,-s],[c,0]],rz=[[c,-s],[0,0],[0,0],[c,s]];
    let u=[[1,0],[0,0],[0,0],[1,0]];
    for(let i=0;i<r;i++)u=mm(rz,mm(rx,u));
    const a=Math.cos(Math.SQRT2*t),v=Math.sin(Math.SQRT2*t)/Math.SQRT2;
    const exact=[[a,-v],[0,-v],[0,-v],[a,v]];
    const error=Math.sqrt(u.reduce((s,[x,y],i)=>s+(x-exact[i][0])**2+
        (y-exact[i][1])**2,0)/2);
    close(m.trotter(t,r).error,error);
}
for(const coin of [0,1])for(let steps=0;steps<=12;steps++){
    const r=m.walk(steps,coin);
    close(r.quantum.reduce((a,b)=>a+b,0),1);
    close(r.classical.reduce((a,b)=>a+b,0),1);
    for(let j=0;j<4;j++)if(j%2!==steps%2)close(r.quantum[j],0);
}
close(m.walk(1,0).quantum[1],.5);
close(m.hhl(2,.5).success,.625);
close(m.hhl(2,.5).solution[0],2/Math.sqrt(5));
for(const k of [1,2,4,8])for(const p of [0,.5,1]){
    const r=m.hhl(k,p);close(r.solution.reduce((a,b)=>a+b*b,0),1);
}
for(const a of [-1,-.7,0,.3,1])for(const b of [-1,0,1]){
    const r=m.block(a,b);
    r.diagonal.forEach((v,i)=>close(v*v+r.complement[i]**2,1));
}
for(let d=1;d<=12;d++)for(let j=0;j<=100;j++){
    const x=-1+2*j/100;
    close(m.chebyshev(x,d),Math.cos(d*Math.acos(x)));
}
assert.throws(()=>m.trotter(1,0),RangeError);
assert.throws(()=>m.hhl(0,.5),RangeError);
assert.throws(()=>m.chebyshev(1.1,3),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "advanced-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
