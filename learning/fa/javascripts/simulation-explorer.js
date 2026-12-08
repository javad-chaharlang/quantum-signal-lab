/* Dense memory floor and fixed-look Bernoulli Hoeffding budget. */
(function(){
  "use strict";
  function calculate(n,epsilon,delta){
    if(!Number.isInteger(n)||n<1||n>40||!Number.isFinite(epsilon)||epsilon<=0||epsilon>1||!Number.isFinite(delta)||delta<=0||delta>=1)throw new RangeError("inputs");
    return {stateBytes:16*2**n,densityBytes:16*4**n,shots:Math.ceil(Math.log(2/delta)/(2*epsilon*epsilon))};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("simulation-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>n = <output id="si-n-value">10</output><input id="si-n" type="range" min="1" max="40" value="10"></label>'+
      '<label>ε<select id="si-epsilon"><option>0.1</option><option>0.05</option><option>0.02</option><option>0.01</option></select></label>'+
      '<label>δ<select id="si-delta"><option>0.05</option><option>0.01</option></select></label></div>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="si-state" aria-live="polite"></pre>'+ 
      '<button class="md-button qip-reset" type="button" id="si-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("si-"+id);
    function refresh(){
      const n=Number(el("n").value),q=calculate(n,Number(el("epsilon").value),Number(el("delta").value));
      el("n-value").textContent=n;
      el("state").textContent="n = "+n+"\nStatevector bytes = "+q.stateBytes.toExponential(6)+"\nDensity matrix bytes = "+q.densityBytes.toExponential(6)+"\nStatevector MiB = "+(q.stateBytes/2**20).toPrecision(6)+"\nDensity matrix MiB = "+(q.densityBytes/2**20).toPrecision(6)+"\nHoeffding shots = "+q.shots;
    }
    ["n","epsilon","delta"].forEach(id=>el(id).addEventListener("input",refresh));function reset(){el("n").value="10";el("epsilon").value="0.05";el("delta").value="0.05";refresh();}
    el("reset").addEventListener("click",reset);reset();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
