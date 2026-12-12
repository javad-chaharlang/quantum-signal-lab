/* Exact single-qubit VQE energy landscape. */
(function(){
  "use strict";
  function calculate(theta){
    if(!Number.isFinite(theta)||theta<0||theta>360)throw new RangeError("angle");
    const t=theta*Math.PI/180;
    return {energy:Math.cos(t)+.5*Math.sin(t),ground:-Math.sqrt(1.25),gradient:-Math.sin(t)+.5*Math.cos(t)};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("variational-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>θ (°)<input id="ve-angle" type="range" min="0" max="360" value="180"></label></div>'+
      '<svg class="qip-plot" viewBox="0 0 340 190" width="100%" role="img" aria-label="'+t("Variational energy landscape","چشم‌انداز انرژی تغییراتی")+'">'+
      '<path d="M25 14V155H325" stroke="currentColor" fill="none"/><path id="ve-curve" stroke="#147d82" stroke-width="2.5" fill="none"/><path id="ve-ground" stroke="#3985d3" stroke-dasharray="4 3"/><circle id="ve-point" r="4" fill="#147d82"/><g fill="currentColor" font-size="11"><text x="5" y="18">1.2</text><text x="1" y="155">−1.2</text><text x="25" y="173">0°</text><text x="300" y="173">360°</text></g></svg>'+
      '<div class="qip-insight" dir="ltr" style="text-align:center"><span style="color:#147d82">━━ E(θ)</span> · <span style="color:#3985d3">┄┄ E_ground</span></div>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="ve-state" aria-live="polite"></pre>'+
      '<button class="md-button qip-reset" type="button" id="ve-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("ve-"+id),x=a=>25+300*a/360,y=e=>84.5-70.5*e/1.2;
    el("curve").setAttribute("d",Array.from({length:361},(_,i)=>(i?"L":"M")+x(i)+" "+y(calculate(i).energy)).join(" "));
    el("ground").setAttribute("d","M25 "+y(calculate(0).ground)+"H325");
    function refresh(){
      const angle=Number(el("angle").value),q=calculate(angle),f=v=>(Math.abs(v)<1e-12?0:v).toFixed(4);
      el("point").setAttribute("cx",x(angle));el("point").setAttribute("cy",y(q.energy));
      el("state").textContent="θ = "+angle+"°\nE = "+f(q.energy)+"\nE_ground = "+f(q.ground)+"\nE − E_ground = "+f(q.energy-q.ground)+"\ndE/dθ (rad) = "+f(q.gradient);
    }
    el("angle").addEventListener("input",refresh);el("reset").addEventListener("click",()=>{el("angle").value="180";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
