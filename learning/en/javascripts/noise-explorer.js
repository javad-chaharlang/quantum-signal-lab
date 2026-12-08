/* Ideal channels acting on |+>; parameters in [0,1]. */
(function(){
  "use strict";
  function calculate(kind,p){
    if(!["amplitude","phase","depolarizing"].includes(kind)||!Number.isFinite(p)||p<0||p>1)throw new RangeError("inputs");
    const x=kind==="amplitude"?Math.sqrt(1-p):1-p,z=kind==="amplitude"?p:0;
    return {x,z,p1:(1-z)/2,fidelity:(1+x)/2,purity:(1+x*x+z*z)/2};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("noise-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>'+t("Channel","کانال")+'<select id="ne-kind"><option value="amplitude">'+t("Amplitude damping","میرایی دامنه")+'</option><option value="phase">'+t("Phase damping","میرایی فاز")+'</option><option value="depolarizing">'+t("Depolarizing","دپلاریزه")+'</option></select></label>'+
      '<label>p = <output id="ne-p-value">0.36</output><input id="ne-p" type="range" min="0" max="1" step="0.01" value="0.36"></label></div>'+
      '<svg class="qip-plot" viewBox="0 0 320 180" width="100%" role="img" aria-label="'+t("Bloch cross section","مقطع بلاخ")+'"><circle cx="160" cy="90" r="75" fill="none" stroke="currentColor" opacity=".3"/><path d="M85 90H235 M160 15V165" stroke="currentColor" opacity=".25"/><path d="M160 90H235" stroke="#3985d3" stroke-width="2"/><path id="ne-vector" stroke="#147d82" stroke-width="3" fill="none"/><circle id="ne-point" r="5" fill="#147d82"/><g fill="currentColor" font-size="12"><text x="240" y="94">X</text><text x="165" y="15">Z</text></g></svg>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="ne-state" aria-live="polite"></pre>'+ 
      '<button class="md-button qip-reset" type="button" id="ne-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("ne-"+id);
    function refresh(){
      const q=calculate(el("kind").value,Number(el("p").value)),f=v=>v.toFixed(4);
      el("p-value").textContent=Number(el("p").value).toFixed(2);
      const x=160+75*q.x,y=90-75*q.z;
      el("vector").setAttribute("d","M160 90L"+x+" "+y);el("point").setAttribute("cx",x);el("point").setAttribute("cy",y);
      el("state").textContent="X = "+f(q.x)+", Z = "+f(q.z)+"\nP(1) = "+f(q.p1)+"\nF = "+f(q.fidelity)+"\nPurity = "+f(q.purity);
    }
    ["kind","p"].forEach(id=>el(id).addEventListener("input",refresh));
    el("reset").addEventListener("click",()=>{el("kind").value="amplitude";el("p").value="0.36";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
