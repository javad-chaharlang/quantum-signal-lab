/* Exact real amplitude and bounded angle encoding models. */
(function(){
  "use strict";
  function calculate(a,b,x){
    if(![a,b,x].every(Number.isFinite)||Math.abs(a)>10||Math.abs(b)>10||x<0||x>1)throw new RangeError("inputs");
    const norm=Math.hypot(a,b),angle=Math.PI*x/2,scale=Math.max(Math.abs(a),Math.abs(b));
    // Normalize a scaled pair so a rounded subnormal norm cannot distort probabilities.
    const scaled=scale?[a/scale,b/scale]:null;
    const scaledNorm=scaled?Math.hypot(...scaled):0;
    const amplitude=scaled?scaled.map(v=>v/scaledNorm):null;
    return {norm,amplitude,probabilities:amplitude?.map(v=>v*v)??null,
      xmean:amplitude?2*amplitude[0]*amplitude[1]:null,angle:[Math.cos(angle),Math.sin(angle)],
      angleP:Math.sin(angle)**2};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("encoding-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>a<input id="ee-a" type="number" min="-10" max="10" step="0.1" value="3"></label>'+
      '<label>b<input id="ee-b" type="number" min="-10" max="10" step="0.1" value="4"></label>'+
      '<label>x ∈ [0,1]<input id="ee-x" type="range" min="0" max="1" step="0.01" value="0.5"></label></div>'+
      '<svg class="qip-plot" viewBox="0 0 340 145" width="100%" role="img" aria-label="'+t("Encoding probabilities","احتمال‌های کدگذاری")+'">'+
      ['Amp P(0)','Amp P(1)','Angle P(1)'].map((name,i)=>'<text x="5" y="'+(26+i*40)+'" fill="currentColor" font-size="12">'+name+'</text><rect x="95" y="'+(12+i*40)+'" width="165" height="18" rx="3" fill="currentColor" opacity=".12"/><rect id="ee-bar'+i+'" x="95" y="'+(12+i*40)+'" height="18" rx="3" fill="'+['#147d82','#147d82','#3985d3'][i]+'"/>').join("")+'<g fill="currentColor" font-size="11">'+[0,1,2].map(i=>'<text id="ee-value'+i+'" x="332" y="'+(26+i*40)+'" text-anchor="end"/>').join("")+'</g></svg>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="ee-state" aria-live="polite"></pre>'+
      '<button class="md-button qip-reset" type="button" id="ee-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("ee-"+id);
    function refresh(){
      try{
        const q=calculate(el("a").valueAsNumber,el("b").valueAsNumber,Number(el("x").value)),f=v=>(Math.abs(v)<1e-12?0:v).toFixed(4);
        const vals=q.probabilities?[...q.probabilities,q.angleP]:[0,0,q.angleP];
        vals.forEach((v,i)=>{el("bar"+i).setAttribute("width",165*v);el("value"+i).textContent=!q.probabilities&&i<2?"—":f(v);});
        el("state").textContent="Norm = "+f(q.norm)+"\n"+(q.amplitude?
          "Amplitude = ("+q.amplitude.map(f).join(", ")+")\nP = ("+q.probabilities.map(f).join(", ")+")\n<X> = "+f(q.xmean):
          t("Zero vector: no amplitude state.","بردار صفر: حالت دامنه وجود ندارد."))+
          "\nAngle P(1) = "+f(q.angleP);
      }catch(e){[0,1,2].forEach(i=>{el("bar"+i).setAttribute("width",0);el("value"+i).textContent="—";});el("state").textContent=t("Enter valid values.","مقادیر معتبر وارد کنید.");}
    }
    ["a","b","x"].forEach(id=>el(id).addEventListener("input",refresh));el("reset").addEventListener("click",()=>{el("a").value="3";el("b").value="4";el("x").value="0.5";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
