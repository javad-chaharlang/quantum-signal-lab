/* Ideal independent bit-flip repetition code and syndrome table. */
(function(){
  "use strict";
  function calculate(p,error,n){
    if(!Number.isFinite(p)||p<0||p>.5||![-1,0,1,2].includes(error)||![3,5,7].includes(n))throw new RangeError("inputs");
    const bits=[0,0,0];if(error>=0)bits[error]=1;
    const s0=bits[0]^bits[1],s1=bits[1]^bits[2],syndrome=s1*2+s0;
    const correction=[-1,0,2,1][syndrome];
    function choose(n,k){let c=1;for(let j=1;j<=k;j++)c*= (n-j+1)/j;return c;}
    let logical=0;for(let k=(n+1)/2;k<=n;k++)logical+=choose(n,k)*p**k*(1-p)**(n-k);
    return {syndrome:syndrome.toString(2).padStart(2,"0"),correction,logical};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("qec-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qil-controls"><label>'+t("Single error","خطای منفرد")+'<select id="qe-error"><option value="-1">'+t("None","بدون خطا")+'</option><option value="0">X0</option><option value="1">X1</option><option value="2">X2</option></select></label>'+
      '<label>p<input id="qe-p" type="range" min="0" max="0.5" step="0.01" value="0.1"></label>'+
      '<label>'+t("Repetition width","عرض تکرار")+'<select id="qe-n"><option>3</option><option>5</option><option>7</option></select></label></div>'+
      '<svg viewBox="0 0 340 125" width="100%" role="img" aria-label="'+t("Physical and logical error comparison","مقایسه خطای فیزیکی و منطقی")+'"><g fill="currentColor" font-size="12"><text x="5" y="28">Physical p</text><text x="5" y="68">Logical p</text></g><rect x="100" y="14" width="230" height="20" rx="3" fill="currentColor" opacity=".12"/><rect x="100" y="54" width="230" height="20" rx="3" fill="currentColor" opacity=".12"/><rect id="qe-physical" x="100" y="14" height="20" rx="3" fill="#3985d3"/><rect id="qe-logical" x="100" y="54" height="20" rx="3" fill="#147d82"/></svg><pre dir="ltr" id="qe-state" aria-live="polite"></pre>';
    const el=id=>document.getElementById("qe-"+id);
    function refresh(){
      const p=Number(el("p").value),n=Number(el("n").value),q=calculate(p,Number(el("error").value),n);
      el("physical").setAttribute("width",460*p);el("logical").setAttribute("width",460*q.logical);
      el("state").textContent="Three-qubit syndrome = "+q.syndrome+"\nCorrection = "+(q.correction<0?"I":"X"+q.correction)+"\nPhysical p = "+p.toFixed(4)+"\nLogical p (n="+n+") = "+q.logical.toFixed(4);
    }
    ["error","p","n"].forEach(id=>el(id).addEventListener("input",refresh));refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
