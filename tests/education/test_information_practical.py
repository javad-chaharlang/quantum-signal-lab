"""Validate exact information models and language parity."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2] / "learning"


def test_information_practical_parity():
    en = ROOT / "en" / "javascripts" / "information-practical.js"
    fa = ROOT / "fa" / "javascripts" / "information-practical.js"
    assert en.read_bytes() == fa.read_bytes()


def test_information_practical_model():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for browser model validation")
    script = """
const assert=require("node:assert/strict");
const m=require(process.argv[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`actual=${a}, expected=${b}`);
close(m.purity(0).purity,.5);close(m.purity(1).purity,1);
close(m.mutual(.5,true).mutual,2);close(m.mutual(.5,false).mutual,1);
close(m.mutual(0,true).mutual,0);
close(m.entropies(1,90).vn,0);close(m.entropies(1,90).shannon,1);
close(m.entropies(.5,0).vn,.8112781244591328);
for(let theta=0;theta<=180;theta+=5){
    const d=m.distance(theta);close(d.f+d.d*d.d,1);
    const opt=m.discriminate(theta,theta/2-90);
    close(opt.success,d.success);
    for(let b=-180;b<=180;b+=15){
        assert.ok(m.discriminate(theta,b).success<=d.success+1e-12);
    }
    for(const p of [0,.2,.5,.8,1]){
        const h=m.holevo(theta,p);
        close(h.eigen.reduce((a,b)=>a+b,0),1);
        assert.ok(h.chi<=h.labelEntropy+1e-12);
    }
}
close(m.holevo(90,.5).chi,.6008760366928562);
close(m.holevo(180,.5).chi,1);
for(const gamma of [0,.3,.5,1]){
    const a=m.damping(gamma);
    close(a.choi.reduce((x,y)=>x+y,0),2);
    assert.ok(a.choi.every(x=>x>=0));
    close(a.p.reduce((x,y)=>x+y,0),1);
}
close(m.chsh(1,45).value,2*Math.SQRT2);
close(m.chsh(0,45).value,Math.SQRT2);
for(const v of [0,.25,.5,.75,1]){
    close(m.chsh(v,Math.atan(v)*180/Math.PI).value,2*Math.sqrt(1+v*v));
}
assert.throws(()=>m.purity(2),RangeError);
assert.throws(()=>m.holevo(181,.5),RangeError);
assert.throws(()=>m.chsh(-1,45),RangeError);
"""
    path = ROOT / "en" / "javascripts" / "information-practical.js"
    subprocess.run([node, "-e", script, str(path)], check=True, timeout=30)
