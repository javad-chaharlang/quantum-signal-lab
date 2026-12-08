"""Check chapter 06 exact browser models and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_register_practical_parity():
    en = ROOT / "en" / "javascripts" / "register-practical.js"
    fa = ROOT / "fa" / "javascripts" / "register-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_register_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
for(let q=1;q<=3;q++)for(let w=0;w<2**q;w++)for(let a=0;a<4;a++){
    const s=m.register(q,w,a);
    assert.equal(s.bits,a.toString(2).padStart(2,"0")+w.toString(2).padStart(q,"0"));
    close(s.j,parseInt(s.bits,2));
}
for(let k=0;k<4;k++)for(let l=0;l<4;l++){
    const x=m.bell(k).v,y=m.bell(l).v;
    close(x.reduce((s,v,i)=>s+v*y[i],0),Number(k===l));
}
for(const kind of [0,1]){
    const s=m.tripartite(kind);
    close(s.p.reduce((a,b)=>a+b,0),1);
    close(s.reduced.reduce((a,row,i)=>a+row[i],0),1);
    close(s.p.reduce((a,v,i)=>a+(i&1?v:0),0),s.local[1]);
    close(s.reduced[1][2],kind?1/3:0);
}
close(m.tripartite(1).negativity,(Math.sqrt(5)-1)/6);
close(m.schmidt(60,0).entropy,.8112781244591328);
close(m.schmidt(90,180).xx,-1);
for(const t of [0,30,90,180]){
    close(m.schmidt(t,0).entropy,m.schmidt(t,270).entropy);
}
for(const stage of [0,1,2]){
    const s=m.ancilla(stage);
    close(s.p.reduce((a,b)=>a+b,0),1);
    close(s.p.reduce((a,p,j)=>a+(j&1?p:0),0),s.ancilla[1]);
    close(s.x,stage===1?0:1);
}
for(let mask=0;mask<16;mask++){
    const s=m.encoding(mask);
    for(let a=0;a<4;a++)close(s.p[2*a]+s.p[2*a+1],.25);
    close(s.p.reduce((a,b)=>a+b,0),1);
}
assert.deepEqual(m.encoding(6).indices,[0,3,5,6]);
assert.equal(m.readout(2,1).output,"01");
for(let b=0;b<4;b++){
    assert.equal(m.readout(b,0).input,m.readout(b,0).output);
    assert.equal(m.readout(b,1).input,m.readout(b,1).output.split("").reverse().join(""));
}
assert.throws(()=>m.register(2,4,0),RangeError);
assert.throws(()=>m.encoding(16),RangeError);
assert.throws(()=>m.schmidt(181,0),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "register-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
