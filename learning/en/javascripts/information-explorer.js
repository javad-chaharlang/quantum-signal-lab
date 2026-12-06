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
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qil-controls"><label>θ (°)<input id="in-angle" type="range" min="0" max="180" value="90"></label></div>'+
      '<svg viewBox="0 0 340 165" width="100%" role="img" aria-label="'+t("Information quantities","کمیت‌های اطلاعات")+'">'+
      ['F','D','P(success)','χ (bit)'].map((name,i)=>'<text x="8" y="'+(26+i*38)+'" fill="currentColor" font-size="13">'+name+'</text><rect x="95" y="'+(12+i*38)+'" width="230" height="18" rx="3" fill="currentColor" opacity=".12"/><rect id="in-bar'+i+'" x="95" y="'+(12+i*38)+'" height="18" rx="3" fill="'+['#147d82','#3985d3','#b35b28','#8173bd'][i]+'"/>').join("")+'</svg>'+
      '<pre dir="ltr" id="in-state" aria-live="polite"></pre>';
    const el=id=>document.getElementById("in-"+id);
    function refresh(){
      const angle=Number(el("angle").value),q=calculate(angle),f=x=>x.toFixed(4);
      [q.f,q.d,q.success,q.chi].forEach((v,i)=>el("bar"+i).setAttribute("width",230*v));
      el("state").textContent="θ = "+angle+"°\nF = "+f(q.f)+"\nD = "+f(q.d)+"\nP(success) = "+f(q.success)+"\nχ = "+f(q.chi)+" bit";
    }
    el("angle").addEventListener("input",refresh);refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
