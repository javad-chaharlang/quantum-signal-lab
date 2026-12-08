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
    if(!host||host.dataset.ready)return;
    host.dataset.ready="1";
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    const colors={3:"#3985d3",5:"#148d91",7:"#b77829"};
    host.innerHTML='<div class="qec-lab">'+
      '<section class="qec-panel"><h3>'+t("01 · Diagnose a single X error","۰۱ · تشخیص خطای منفرد X")+'</h3>'+
      '<p>'+t("Three physical qubits only. Predict the two syndrome bits before selecting an error.","فقط سه کیوبیت فیزیکی؛ پیش از انتخاب خطا دو بیت سندرم را پیش‌بینی کنید.")+'</p>'+
      '<div class="qil-controls"><label>'+t("Injected error","خطای تزریق‌شده")+'<select id="qe-error"><option value="-1">'+t("None","بدون خطا")+'</option><option value="0">X0</option><option value="1">X1</option><option value="2">X2</option></select></label></div>'+
      '<svg viewBox="0 0 360 96" role="img" aria-label="'+t("Three qubits and adjacent parity checks","سه کیوبیت و بررسی زوجیت مجاور")+'">'+
      '<path d="M60 42H300" stroke="currentColor" opacity=".35" stroke-width="2"/>'+
      [60,180,300].map((x,i)=>'<circle id="qe-bit'+i+'" cx="'+x+'" cy="42" r="19" fill="#3985d3"/><text x="'+x+'" y="47" font-size="13" fill="white" text-anchor="middle">q'+i+'</text>').join("")+
      '<text id="qe-s0" x="120" y="15" font-size="12" fill="currentColor" text-anchor="middle"></text><text id="qe-s1" x="240" y="15" font-size="12" fill="currentColor" text-anchor="middle"></text>'+
      '<text id="qe-fix" x="180" y="83" font-size="13" fill="currentColor" text-anchor="middle"></text></svg>'+
      '<div class="qil-metrics"><div><small>'+t("Syndrome q4q3","سندرم q4q3")+'</small><strong id="qe-syndrome"></strong></div><div><small>'+t("Correction","تصحیح")+'</small><strong id="qe-correction"></strong></div></div></section>'+
      '<section class="qec-panel"><h3>'+t("02 · Compare logical failure rates","۰۲ · مقایسه نرخ شکست منطقی")+'</h3>'+
      '<p>'+t("Independent bit flips, perfect majority decoding; not a fault-tolerance threshold.","وارونگی مستقل بیت و رمزگشایی اکثریت ایده‌آل؛ نه آستانه تحمل خطا.")+'</p>'+
      '<div class="qil-controls"><label>p = <output id="qe-p-value">0.10</output><input id="qe-p" type="range" min="0" max="0.5" step="0.01" value="0.1"></label>'+
      '<label>'+t("Repetition width","عرض تکرار")+'<select id="qe-n"><option>3</option><option>5</option><option>7</option></select></label></div>'+
      '<div class="qil-metrics"><div><small>'+t("Physical error","خطای فیزیکی")+'</small><strong id="qe-physical-value"></strong></div><div><small>'+t("Logical failure","شکست منطقی")+'</small><strong id="qe-logical-value"></strong></div><div><small>'+t("Relative reduction","کاهش نسبی")+'</small><strong id="qe-reduction"></strong></div></div>'+
      '<svg viewBox="0 0 460 230" role="img" aria-label="'+t("Logical failure versus physical probability for repetition widths 3, 5 and 7","شکست منطقی بر حسب احتمال فیزیکی برای عرض‌های ۳، ۵ و ۷")+'">'+
      '<g font-size="11" fill="currentColor">'+[0,.1,.2,.3,.4,.5].map(v=>{const y=190-170*v/.5,x=50+385*v/.5;return '<path d="M50 '+y+'H435" stroke="currentColor" opacity=".10"/><text x="43" y="'+(y+4)+'" text-anchor="end">'+v.toFixed(1)+'</text><text x="'+x+'" y="207" text-anchor="middle">'+v.toFixed(1)+'</text>';}).join("")+
      '<text x="242" y="225" text-anchor="middle">Physical p</text><text x="13" y="105" text-anchor="middle" transform="rotate(-90 13 105)">Logical failure</text></g>'+
      '<path d="M50 20V190H435" stroke="currentColor" fill="none"/><path d="M50 190L435 20" stroke="currentColor" stroke-dasharray="4 4" opacity=".5"/>'+
      [3,5,7].map(n=>'<path id="qe-curve'+n+'" stroke="'+colors[n]+'" stroke-width="2.2" fill="none"/>').join("")+
      '<path id="qe-marker" stroke="currentColor" stroke-dasharray="3 3" opacity=".5"/><circle id="qe-point" r="5" stroke="white" stroke-width="1.5"/></svg>'+
      '<div class="qec-legend"><span style="--curve:currentColor">'+t("Unencoded","بدون کد")+'</span>'+[3,5,7].map(n=>'<span style="--curve:'+colors[n]+'">n = '+n+'</span>').join("")+'</div>'+
      '<p id="qe-interpretation" aria-live="polite"></p><button class="md-button" id="qe-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>'+
      '<details><summary>'+t("Exact numerical results","نتایج عددی دقیق")+'</summary><pre dir="ltr" id="qe-state"></pre></details></section></div>';
    const el=id=>document.getElementById("qe-"+id),x=p=>50+385*p/.5,y=p=>190-170*p/.5;
    for(const n of [3,5,7]){
      const path=Array.from({length:101},(_,i)=>{const p=i/200;return (i?"L":"M")+x(p)+" "+y(calculate(p,-1,n).logical);}).join(" ");
      el("curve"+n).setAttribute("d",path);
    }
    function refresh(){
      const p=Number(el("p").value),n=Number(el("n").value),error=Number(el("error").value),q=calculate(p,error,n);
      const correction=q.correction<0?"I":"X"+q.correction;
      for(let i=0;i<3;i++)el("bit"+i).setAttribute("fill",i===error?"#b77829":"#3985d3");
      el("s0").textContent="Z0Z1 = "+q.syndrome[1];el("s1").textContent="Z1Z2 = "+q.syndrome[0];
      el("fix").textContent=t("Correction: ","تصحیح: ")+correction;
      el("syndrome").textContent=q.syndrome;el("correction").textContent=correction;
      el("p-value").textContent=p.toFixed(2);el("physical-value").textContent=(100*p).toFixed(2)+"%";
      el("logical-value").textContent=(100*q.logical).toFixed(2)+"%";
      el("reduction").textContent=p>0?(100*(1-q.logical/p)).toFixed(1)+"%":"—";
      el("point").setAttribute("cx",x(p));el("point").setAttribute("cy",y(q.logical));el("point").setAttribute("fill",colors[n]);
      el("marker").setAttribute("d","M"+x(p)+" 190V"+y(q.logical));
      for(const width of [3,5,7])el("curve"+width).setAttribute("stroke-width",width===n?"3.5":"1.8");
      el("interpretation").textContent=p===0?t("No physical errors: no logical failures.", "بدون خطای فیزیکی، شکست منطقی صفر است."):p===.5?t("At p = 0.5, majority decoding gives no improvement.","در p = 0.5 رمزگشایی اکثریت بهبودی نمی‌دهد."):t("Try a wider code: independent majority failures require more bit flips, at greater qubit cost.","عرض بیشتر را امتحان کنید: شکست اکثریت به وارونگی‌های بیشتری نیاز دارد، با هزینه کیوبیت بالاتر.");
      el("state").textContent="Three-qubit syndrome = "+q.syndrome+"\nCorrection = "+correction+"\nPhysical p = "+p.toFixed(4)+"\nLogical p (n="+n+") = "+q.logical.toFixed(4);
    }
    ["error","p","n"].forEach(id=>el(id).addEventListener("input",refresh));
    el("reset").addEventListener("click",()=>{el("error").value="-1";el("p").value="0.1";el("n").value="3";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
