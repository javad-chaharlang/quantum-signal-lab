/* Fixed-look Bernoulli and uniform address coverage calculations. */
(function(){
  "use strict";
  function calculate(angle,n,k,delta,addresses){
    if(!Number.isFinite(angle)||angle<0||angle>180||!Number.isInteger(n)||n<1||
      !Number.isInteger(k)||k<0||k>n||!Number.isFinite(delta)||delta<=0||delta>=1||
      !Number.isInteger(addresses)||addresses<1)throw new RangeError("inputs");
    const p=Math.sin(angle*Math.PI/360)**2,hat=k/n,h=Math.sqrt(Math.log(2/delta)/(2*n));
    return {p,hat,lo:Math.max(0,hat-h),hi:Math.min(1,hat+h),z:1-2*hat,
      coverage:Math.ceil(addresses*Math.log(addresses/delta))};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("measurement-explorer");
    if(!host||host.dataset.ready)return;
    host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>θ (°)<input id="me-angle" type="range" min="0" max="180" value="60"></label>'+
      '<label>'+t("Shots N","تعداد شات N")+'<input id="me-n" type="number" min="1" max="1000000" value="100"></label>'+
      '<label>'+t("Hypothetical ones k","شمار فرضی یک k")+'<input id="me-k" type="number" min="0" max="100" value="25"></label>'+
      '<label>δ<select id="me-delta"><option value="0.05">0.05</option><option value="0.01">0.01</option></select></label>'+
      '<label>'+t("Uniform addresses K","آدرس یکنواخت K")+'<select id="me-addresses">'+[1,2,4,8,16,32,64,256].map(x=>'<option>'+x+'</option>').join("")+'</select></label></div>'+
      '<svg class="qip-plot" viewBox="0 0 340 90" width="100%" role="img" aria-label="'+t("Fixed-look confidence interval","بازه اطمینان تک‌نگاه")+'">'+
      '<path d="M20 45H320" stroke="currentColor"/><path id="me-interval" stroke="#147d82" stroke-width="8" stroke-linecap="round"/>'+
      '<circle id="me-hat" cy="45" r="6" fill="#147d82"/><path id="me-true" stroke="#3985d3" stroke-width="2.5"/>'+
      '<g fill="currentColor" font-size="12"><text x="20" y="68">0</text><text x="160" y="68">0.5</text><text x="315" y="68">1</text></g></svg>'+
      '<div class="qip-insight" dir="ltr" style="text-align:center"><span style="color:#168a98">● CI / p_hat</span> · <span style="color:#3985d3">│ true p</span></div>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="me-state" aria-live="polite"></pre>'+
      '<p class="qip-insight">'+t("Hypothetical counts; fixed-look interval under independent Bernoulli sampling. Coverage budget is separate.","شمارش فرضی؛ بازه تک‌نگاه با فرض نمونه‌گیری مستقل برنولی. بودجه پوشش جداگانه است.")+'</p>'+
      '<button class="md-button qip-reset" type="button" id="me-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("me-"+id);
    function refresh(){
      const n=el("n").valueAsNumber,k=el("k").valueAsNumber;
      el("k").max=String(n);
      try{
        const q=calculate(Number(el("angle").value),n,k,Number(el("delta").value),Number(el("addresses").value));
        const x=p=>20+300*p,f=p=>p.toFixed(4);
        el("interval").setAttribute("d","M"+x(q.lo)+" 45H"+x(q.hi));
        el("hat").setAttribute("cx",x(q.hat));
        el("true").setAttribute("d","M"+x(q.p)+" 28V62");
        el("state").textContent="p = "+f(q.p)+", p_hat = "+f(q.hat)+"\nCI = ["+f(q.lo)+", "+f(q.hi)+"]\nZ_hat = "+f(q.z)+"\nN_coverage ≥ "+q.coverage;
      }catch(e){
        el("interval").removeAttribute("d");el("hat").removeAttribute("cx");el("true").removeAttribute("d");
        el("state").textContent=t("Enter valid integer counts: 0 ≤ k ≤ N.","شمارش صحیح وارد کنید: 0 ≤ k ≤ N.");
      }
    }
    ["angle","n","k","delta","addresses"].forEach(id=>el(id).addEventListener("input",refresh));
    function reset(){el("angle").value="60";el("n").value="100";el("k").max="100";el("k").value="25";el("delta").value="0.05";el("addresses").value="16";refresh();}
    el("reset").addEventListener("click",reset);reset();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
