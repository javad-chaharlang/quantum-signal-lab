/* Ideal pure-state information quantities, equal priors. */
(function(){
  "use strict";
  function entropy(p){
    return p<=0||p>=1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p);
  }
  function calculate(angle){
    if(!Number.isFinite(angle)||angle<0||angle>180)throw new RangeError("angle");
    const c=Math.cos(angle*Math.PI/360),d=Math.sin(angle*Math.PI/360);
    return {f:c*c,d,success:(1+d)/2,chi:entropy((1+c)/2)};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("information-explorer");
    if(!host||host.dataset.ready)return;
    host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>θ (°)<input id="in-angle" type="range" min="0" max="180" value="90"></label></div>'+
      '<svg class="qip-plot" viewBox="0 0 340 165" width="100%" role="img" aria-label="'+t("Information quantities","کمیت‌های اطلاعات")+'">'+
      ['F','D','P(success)','χ (bit)'].map((name,i)=>'<text x="8" y="'+(26+i*38)+'" fill="currentColor" font-size="13">'+name+'</text><rect x="95" y="'+(12+i*38)+'" width="165" height="18" rx="3" fill="currentColor" opacity=".12"/><rect id="in-bar'+i+'" x="95" y="'+(12+i*38)+'" height="18" rx="3" fill="'+['#147d82','#3985d3','#b35b28','#8173bd'][i]+'"/>').join("")+'<g fill="currentColor" font-size="11">'+[0,1,2,3].map(i=>'<text id="in-value'+i+'" x="332" y="'+(26+i*38)+'" text-anchor="end"/>').join("")+'</g></svg>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="in-state" aria-live="polite"></pre>'+
      '<p class="qip-insight">'+t("Squared fidelity and trace distance for pure states; equal priors for the discrimination and Holevo quantities.","وفاداری مربعی و فاصله رد حالت‌های خالص؛ پیشین برابر برای تشخیص و هولوو.")+'</p>'+
      '<button class="md-button qip-reset" type="button" id="in-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("in-"+id);
    function refresh(){
      const angle=Number(el("angle").value),q=calculate(angle),f=x=>x.toFixed(4);
      [q.f,q.d,q.success,q.chi].forEach((v,i)=>{el("bar"+i).setAttribute("width",165*v);el("value"+i).textContent=f(v);});
      el("state").textContent="θ = "+angle+"°\nF = "+f(q.f)+"\nD = "+f(q.d)+"\nP(success) = "+f(q.success)+"\nχ = "+f(q.chi)+" bit";
    }
    el("angle").addEventListener("input",refresh);el("reset").addEventListener("click",()=>{el("angle").value="90";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
