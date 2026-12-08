/* Chapter 02: bounded analytical models, not arbitrary browser Python execution. */
(function(){
  "use strict";
  const bounded=(x,lo,hi)=>{if(!Number.isFinite(x)||x<lo||x>hi)throw new RangeError("parameter");return x;};
  const rad=x=>x*Math.PI/180;
  function complex(a,b){
    bounded(a,-4,4);bounded(b,-4,4);
    return {r:Math.hypot(a,b),phi:a===0&&b===0?null:Math.atan2(b,a)*180/Math.PI};
  }
  function inner(phi){
    bounded(phi,0,360);
    const c=Math.cos(rad(phi)),s=Math.sin(rad(phi));
    return {real:(1+c)/2,imag:s/2,overlap:(1+c)/2};
  }
  function spectral(gate){
    const q=Math.SQRT1_2;
    const matrices={X:[[0,1],[1,0]],H:[[q,q],[q,-q]],Z:[[1,0],[0,-1]],S:[[1,0],[0,"i"]]};
    if(!Object.hasOwn(matrices,gate))throw new RangeError("gate");
    return {matrix:matrices[gate],unitary:true,hermitian:gate!=="S",eigenvalues:gate==="S"?["1","i"]:["−1","1"]};
  }
  function tensor(a,b){
    bounded(a,0,180);bounded(b,0,180);
    const x=[Math.cos(rad(a)/2),Math.sin(rad(a)/2)],y=[Math.cos(rad(b)/2),Math.sin(rad(b)/2)];
    const amplitudes=x.flatMap(u=>y.map(v=>u*v));
    return {amplitudes,p:amplitudes.map(v=>v*v)};
  }
  function rotation(theta){
    bounded(theta,0,360);
    const c=Math.cos(rad(theta)/2),s=Math.sin(rad(theta)/2);
    return {c,s,p:s*s};
  }
  function statistics(p,n){
    bounded(p,0,1);
    if(![16,64,256,1024,4096].includes(n))throw new RangeError("sample size");
    const mean=2*p-1,variance=4*p*(1-p);
    return {mean,variance,se:Math.sqrt(variance/n)};
  }
  function svd(a,b,k){
    bounded(a,0,5);bounded(b,0,5);
    if(![0,1,2].includes(k))throw new RangeError("rank");
    const s=[a,b].sort((x,y)=>y-x);
    const kept=k===0?[0,0]:k===2?[a,b]:a>=b?[a,0]:[0,b];
    const error=Math.hypot(a-kept[0],b-kept[1]),norm=Math.hypot(a,b);
    return {s,kept,error,energy:norm===0?null:1-(error/norm)**2};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={complex,inner,spectral,tensor,rotation,statistics,svd};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const fmt=v=>Math.abs(v)<1e-10?"0.0000":v.toFixed(4);
    const field=(name,title,html)=>'<label>'+title+html.replace("FIELD",'data-field="'+name+'"')+'</label>';
    const range=(name,title,min,max,step,value)=>field(name,title,'<input FIELD type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">');
    const select=(name,title,options,def)=>field(name,title,'<select FIELD>'+options.map(v=>'<option'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select>');
    const bars=labels=>'<div class="qip-bars" dir="ltr">'+labels.map((v,i)=>'<div class="qip-bar-row"><span>'+v+'</span><div class="qip-track"><div data-bar="'+i+'"></div></div><strong data-value="'+i+'"></strong></div>').join("")+'</div>';
    const chart='<svg class="qip-plot" viewBox="0 0 280 210" role="img" aria-label="'+t("Complex plane","صفحه مختلط")+'"><path d="M25 105H255 M140 10V200" stroke="currentColor" opacity=".45"/><circle cx="140" cy="105" r="20" fill="none" stroke="currentColor" opacity=".2"/><path data-vector stroke="#168a98" stroke-width="2.5"/><circle data-dot r="4" fill="#168a98"/><g fill="currentColor" font-size="12"><text x="245" y="98">Re</text><text x="145" y="17">Im</text><text x="145" y="119">0</text></g></svg>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const show=(h,p)=>p.forEach((v,i)=>{h.querySelector('[data-bar="'+i+'"]').style.width=(100*v)+"%";h.querySelector('[data-value="'+i+'"]').textContent=(100*v).toFixed(1)+"%";});
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);
      if(!h||h.dataset.ready)return;
      h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p>'+
        '<button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});
      refresh();
    }
    setup("math-complex",range("a","Re(z)",-4,4,.25,1)+range("b","Im(z)",-4,4,.25,1),chart,{a:1,b:1},h=>{
      const a=num(h,"a"),b=num(h,"b"),r=complex(a,b),x=140+20*a,y=105-20*b;
      h.querySelector("[data-vector]").setAttribute("d","M140 105L"+x+" "+y);
      h.querySelector("[data-dot]").setAttribute("cx",x);h.querySelector("[data-dot]").setAttribute("cy",y);
      return ["z = "+fmt(a)+" + ("+fmt(b)+")i\n|z| = "+fmt(r.r)+"\narg(z) = "+(r.phi===null?"undefined":fmt(r.phi)+"°"),
        r.phi===null?t("Zero has no defined argument.","آرگومان عدد صفر تعریف نشده است."):t("The arrow length is the modulus; the angle uses the correct quadrant.","طول بردار قدر مطلق و زاویه با لحاظ ربع صحیح محاسبه می‌شود.")];
    });
    setup("math-inner",range("phi","φ (°)",0,360,1,180),bars(["|⟨v|w⟩|²"]),{phi:180},h=>{
      const r=inner(num(h,"phi"));show(h,[r.overlap]);
      return ["⟨v|w⟩ = "+fmt(r.real)+" + ("+fmt(r.imag)+")i\n|⟨v|w⟩|² = "+fmt(r.overlap),
        t("v=(1,i)/√2, w=(1,i exp(iφ))/√2. At 180°, the vectors are orthogonal.","برای v=(1,i)/√2 و w=(1,i exp(iφ))/√2 در ۱۸۰ درجه بردارها متعامدند.")];
    });
    setup("math-spectral",select("gate",t("Operator","عملگر"),["X","H","Z","S"],"X"),"",{gate:"X"},h=>{
      const r=spectral(get(h,"gate").value),m=r.matrix.map(row=>row.map(v=>typeof v==="number"?fmt(v):v).join("   ")).join("\n");
      return ["A =\n"+m+"\nEigenvalues: "+r.eigenvalues.join(", ")+"\nUnitary: "+r.unitary+" · Hermitian: "+r.hermitian,
        r.hermitian?t("Both properties hold for this operator.","هر دو ویژگی برای این عملگر برقرارند."):t("S is unitary but not Hermitian; its eigenvalue i is not real.","گیت S یکانی ولی غیرهرمیتی است؛ مقدار ویژه i حقیقی نیست.")];
    });
    setup("math-tensor",range("a","q1: θ (°)",0,180,1,90)+range("b","q0: θ (°)",0,180,1,180),bars(["00","01","10","11"]),{a:90,b:180},h=>{
      const r=tensor(num(h,"a"),num(h,"b"));show(h,r.p);
      return ["|q1 q0⟩ amplitudes:\n["+r.amplitudes.map(fmt).join(", ")+"]",
        t("Two independently prepared qubits form a product state. The right factor is q0.","دو کیوبیت مستقل حالت ضربی می‌سازند؛ عامل سمت راست q0 است.")];
    });
    setup("math-rotation",range("theta","θ (°)",0,360,1,60),bars(["P(0)","P(1)"]),{theta:60},h=>{
      const r=rotation(num(h,"theta"));show(h,[1-r.p,r.p]);
      return ["Rx(θ) =\n["+fmt(r.c)+", −i·"+fmt(r.s)+"]\n[−i·"+fmt(r.s)+", "+fmt(r.c)+"]\nP(1) = "+fmt(r.p),
        t("The exponential preserves norm; the off-diagonal entries are imaginary.","نمایی ماتریسی نرم را حفظ می‌کند؛ درایه‌های غیرقطری موهومی‌اند.")];
    });
    setup("math-statistics",range("p","P(+1)",0,1,.01,.25)+select("n",t("Samples N","تعداد نمونه N"),[16,64,256,1024,4096],64),bars(["P(+1)","P(−1)"]),{p:.25,n:64},h=>{
      const p=num(h,"p"),r=statistics(p,num(h,"n"));show(h,[p,1-p]);
      return ["E[X] = "+fmt(r.mean)+"\nVar(X) = "+fmt(r.variance)+"\nSE(mean) = "+fmt(r.se),
        t("The standard error assumes independent draws; it is not itself a confidence interval.","خطای استاندارد با فرض نمونه‌های مستقل محاسبه شده و خودِ بازه اطمینان نیست.")];
    });
    setup("math-svd",range("a","A₁₁",0,5,.25,3)+range("b","A₂₂",0,5,.25,1)+select("k",t("Retained components","مؤلفه‌های نگه‌داشته‌شده"),[0,1,2],1),bars(["σ₁ / 5","σ₂ / 5"]),{a:3,b:1,k:1},h=>{
      const r=svd(num(h,"a"),num(h,"b"),num(h,"k"));show(h,r.s.map(v=>v/5));
      return ["σ = ["+r.s.map(fmt).join(", ")+"]\nApprox. diagonal = ["+r.kept.map(fmt).join(", ")+"]\nFrobenius error = "+fmt(r.error)+"\nRetained energy = "+(r.energy===null?"undefined":(100*r.energy).toFixed(1)+"%"),
        t("For this nonnegative diagonal family, keeping the largest singular values gives an optimal Frobenius approximation. Ties need not be unique.","برای این خانواده قطری نامنفی، نگه‌داشتن بزرگ‌ترین مقادیر منفرد تقریب بهینه فروبنیوس می‌دهد؛ در حالت تساوی پاسخ یکتا نیست.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
