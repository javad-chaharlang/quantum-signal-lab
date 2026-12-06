/* Ideal teleportation: conditional Pauli errors and classical correction. */
(function(){
  "use strict";
  function calculate(theta,phi,m0,m1){
    if(!Number.isFinite(theta)||theta<0||theta>180||!Number.isFinite(phi)||phi<0||phi>360||![0,1].includes(m0)||![0,1].includes(m1))throw new RangeError("inputs");
    const a=theta*Math.PI/360,b=phi*Math.PI/180;
    const input=[[Math.cos(a),0],[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b)]];
    const x=s=>[s[1],s[0]],z=s=>[s[0],s[1].map(v=>-v)];
    let before=input;if(m0)before=z(before);if(m1)before=x(before);
    let after=before;if(m1)after=x(after);if(m0)after=z(after);
    const overlap=[0,0];
    for(let i=0;i<2;i++){
      overlap[0]+=input[i][0]*after[i][0]+input[i][1]*after[i][1];
      overlap[1]+=input[i][0]*after[i][1]-input[i][1]*after[i][0];
    }
    return {input,before,after,probability:.25,fidelity:overlap[0]**2+overlap[1]**2};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("teleportation-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qil-controls"><label>θ (°)<input id="te-theta" type="range" min="0" max="180" value="60"></label>'+
      '<label>φ (°)<input id="te-phi" type="range" min="0" max="360" value="90"></label>'+
      '<label>m0<select id="te-m0"><option>0</option><option>1</option></select></label>'+
      '<label>m1<select id="te-m1"><option>0</option><option>1</option></select></label></div>'+
      '<div class="qil-controls"><button class="md-button" id="te-correct">'+t("Apply correction","اعمال تصحیح")+'</button></div>'+
      '<pre dir="ltr" id="te-state" aria-live="polite"></pre>';
    const el=id=>document.getElementById("te-"+id);let corrected=false;
    function refresh(){
      const m0=Number(el("m0").value),m1=Number(el("m1").value);
      const q=calculate(Number(el("theta").value),Number(el("phi").value),m0,m1);
      const f=v=>(Math.abs(v)<1e-12?0:v).toFixed(4),state=s=>s.map((v,i)=>"("+v.map(f).join(", ")+")|"+i+"⟩").join(" + ");
      const correction=(m1?"X":"")+(m0?"Z":"")||"I";
      el("state").textContent="Input: "+state(q.input)+"\nBob before: "+state(q.before)+"\nBranch probability = 0.2500\nCorrection (time order): "+correction+
        (corrected?"\nBob recovered: "+state(q.after)+"\nF = "+f(q.fidelity):"");
    }
    ["theta","phi","m0","m1"].forEach(id=>el(id).addEventListener("input",()=>{corrected=false;refresh();}));
    el("correct").addEventListener("click",()=>{corrected=true;refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
