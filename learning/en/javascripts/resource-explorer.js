/* Separate ideal resource models; no end-to-end speedup claim. */
(function(){
  "use strict";
  function calculate(n,k,epsilon,delta){
    if(!Number.isInteger(n)||n<2||n>30||!Number.isInteger(k)||k<1||k>2**n||!Number.isFinite(epsilon)||epsilon<=0||epsilon>1||!Number.isFinite(delta)||delta<=0||delta>=1)throw new RangeError("inputs");
    const N=2**n,theta=Math.asin(1/Math.sqrt(N)),rounds=Math.round(Math.PI/(4*theta)-.5);
    const perAddress=Math.ceil(Math.log(2*k/delta)/(2*epsilon**2));
    return {N,rounds,groverSuccess:Math.sin((2*rounds+1)*theta)**2,stateBytes:16*N,perAddress,conditionalTotal:k*perAddress};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("resource-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>n = <output id="re-n-value">8</output><input id="re-n" type="range" min="2" max="30" value="8"></label>'+
      '<label>'+t("Addresses K","آدرس‌ها K")+'<input id="re-k" type="number" min="1" value="16"></label>'+
      '<label>ε<select id="re-epsilon"><option>0.1</option><option>0.05</option><option>0.01</option></select></label>'+
      '<label>δ<select id="re-delta"><option>0.05</option><option>0.01</option></select></label></div><pre class="qip-result qip-math-result" dir="ltr" id="re-state" aria-live="polite"></pre>'+ 
      '<button class="md-button qip-reset" type="button" id="re-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("re-"+id);
    function refresh(){
      const n=Number(el("n").value);el("k").max=String(2**n);el("n-value").textContent=n;
      try{
        const q=calculate(n,el("k").valueAsNumber,Number(el("epsilon").value),Number(el("delta").value));
        el("state").textContent="N = "+q.N+"\nGrover queries = "+q.rounds+"\nIdeal success = "+q.groverSuccess.toFixed(4)+"\nStatevector bytes = "+q.stateBytes+"\nConditional samples/address = "+q.perAddress+"\nTotal valid conditional samples = "+q.conditionalTotal;
      }catch(e){el("state").textContent=t("Enter valid address count.","تعداد آدرس معتبر وارد کنید.");}
    }
    ["n","k","epsilon","delta"].forEach(id=>el(id).addEventListener("input",refresh));function reset(){el("n").value="8";el("k").value="16";el("epsilon").value="0.05";el("delta").value="0.05";refresh();}
    el("reset").addEventListener("click",reset);reset();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
