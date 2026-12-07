/* Ideal Grover probability and independent classical sampling reference. */
(function(){
  "use strict";
  function calculate(n,m,r){
    if(!Number.isInteger(n)||n<2||n>16||!Number.isInteger(m)||m<1||m>=2**n||!Number.isInteger(r)||r<0||r>256)throw new RangeError("inputs");
    const N=2**n,a=m/N,theta=Math.asin(Math.sqrt(a));
    const quantum=Math.sin((2*r+1)*theta)**2;
    const classical=-Math.expm1((r+1)*Math.log1p(-a));
    const firstPeak=Math.max(0,Math.round(Math.PI/(4*theta)-.5));
    return {N,a,quantum,classical,firstPeak};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("grover-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qil-controls"><label>n<select id="gr-n">'+[2,3,4,5,6,7,8].map(x=>'<option>'+x+'</option>').join("")+'</select></label>'+
      '<label>'+t("Marked items M","تعداد موارد علامت‌خورده M")+'<input id="gr-m" type="number" min="1" max="7" value="1"></label>'+
      '<label>'+t("Iterations r","تعداد تکرار r")+'<input id="gr-r" type="range" min="0" max="32" value="2"></label></div>'+
      '<svg viewBox="0 0 340 190" width="100%" role="img" aria-label="'+t("Grover and classical reference probabilities","احتمال گروور و مرجع کلاسیک")+'">'+
      '<path d="M30 12V155H325" stroke="currentColor" fill="none"/><path id="gr-quantum" stroke="#147d82" stroke-width="2.5" fill="none"/><path id="gr-classical" stroke="#3985d3" stroke-dasharray="4 3" stroke-width="2" fill="none"/><circle id="gr-point" r="4" fill="#147d82"/>'+
      '<g fill="currentColor" font-size="11"><text x="8" y="16">1</text><text x="8" y="158">0</text><text x="28" y="172">0</text><text x="307" y="172">32</text><text x="175" y="187" text-anchor="middle">r</text></g></svg>'+
      '<pre dir="ltr" id="gr-state" aria-live="polite"></pre>';
    const el=id=>document.getElementById("gr-"+id);
    function refresh(){
      const n=Number(el("n").value),m=el("m").valueAsNumber,r=Number(el("r").value);
      el("m").max=String(2**n-1);
      try{
        const q=calculate(n,m,r),x=i=>30+295*i/32,y=v=>155-143*v;
        for(const [id,key] of [["quantum","quantum"],["classical","classical"]]){
          const path=Array.from({length:33},(_,i)=>(i?"L":"M")+x(i)+" "+y(calculate(n,m,i)[key])).join(" ");
          el(id).setAttribute("d",path);
        }
        el("point").setAttribute("cx",x(r));el("point").setAttribute("cy",y(q.quantum));
        el("state").textContent="N = "+q.N+", M = "+m+", r = "+r+"\nGrover P = "+q.quantum.toFixed(4)+"\nClassical reference P = "+q.classical.toFixed(4)+"\nFirst peak candidate r = "+q.firstPeak;
      }catch(e){["quantum","classical"].forEach(id=>el(id).removeAttribute("d"));el("point").removeAttribute("cx");el("point").removeAttribute("cy");el("state").textContent=t("Enter 1 ≤ M < N.","شرط 1 ≤ M < N را رعایت کنید.");}
    }
    ["n","m","r"].forEach(id=>el(id).addEventListener("input",refresh));el("n").value="3";refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
