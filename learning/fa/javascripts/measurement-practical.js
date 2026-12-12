/* Chapter 09: exact probabilities, fixed-look statistics, and local seeded sampling. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const integer=(x,a,b)=>{bound(x,a,b);if(!Number.isInteger(x))throw new RangeError("integer");return x;};
  const rad=x=>x*Math.PI/180;
  function basis(theta,phi,axis){
    bound(theta,0,180);bound(phi,0,360);if(!["X","Y","Z"].includes(axis))throw new RangeError("axis");
    const a=rad(theta),b=rad(phi),r=[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)];
    const mean=r["XYZ".indexOf(axis)],p=Math.max(0,Math.min(1,(1+mean)/2));return {p:[p,1-p],mean};
  }
  function partial(p,branch){
    bound(p,0,1);if(!["all","0","1"].includes(branch))throw new RangeError("branch");
    const prob=branch==="all"?1:branch==="0"?p:1-p;
    return {prob,p:branch==="all"?[p,0,0,1-p]:prob===0?null:branch==="0"?[1,0,0,0]:[0,0,0,1],coherence:0};
  }
  function trine(phi){bound(phi,0,360);return [0,1,2].map(k=>(1+Math.cos(rad(phi)-2*Math.PI*k/3))/3);}
  function rng(seed){integer(seed,1,2147483647);let s=seed>>>0;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}
  function shots(theta,n,seed){
    bound(theta,0,180);integer(n,1,8192);const random=rng(seed),p=Math.sin(rad(theta)/2)**2;let k=0;
    for(let i=0;i<n;i++)if(random()<p)k++;
    return {p,k,n,hat:k/n,z:1-2*k/n,se:Math.sqrt(p*(1-p)/n)};
  }
  function interval(n,k,delta,epsilon){
    integer(n,1,1000000);integer(k,0,n);bound(delta,.001,.2);bound(epsilon,.01,.5);
    const hat=k/n,h=Math.sqrt(Math.log(2/delta)/(2*n));
    return {hat,lo:Math.max(0,hat-h),hi:Math.min(1,hat+h),h,budget:Math.ceil(Math.log(2/delta)/(2*epsilon*epsilon))};
  }
  function coverage(K,n,delta){
    integer(K,1,64);integer(n,1,4096);bound(delta,.001,.2);
    // Markov chain for the number of distinct addresses seen; nonnegative recurrence.
    let p=Array(K+1).fill(0);p[0]=1;
    for(let i=0;i<n;i++){const next=Array(K+1).fill(0);for(let j=0;j<=K;j++){
      next[j]+=p[j]*j/K;if(j<K)next[j+1]+=p[j]*(K-j)/K;
    }p=next;}
    return {exact:Math.max(0,Math.min(1,p[K])),bound:Math.max(0,1-K*Math.pow(1-1/K,n)),budget:Math.ceil(K*Math.log(K/delta))};
  }
  function tomography(x,y,z){
    for(const v of [x,y,z])bound(v,-1,1);const length=Math.hypot(x,y,z),scale=Math.max(1,length);
    return {length,minEigen:(1-length)/2,projected:[x/scale,y/scale,z/scale],projectedMinEigen:(1-length/scale)/2};
  }
  function shadow(n,seed){
    integer(n,1,8192);const random=rng(seed);let count=0;
    for(let i=0;i<n;i++)if(Math.floor(3*random())===2)count++;
    return {count,estimate:3*count/n,se:Math.sqrt(2/n)};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={basis,partial,trine,shots,interval,coverage,tomography,shadow};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e,fmt=x=>Math.abs(x)<1e-10?"0.0000":x.toFixed(4);
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option value="'+v+'"'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const bars='<div data-probabilities dir="ltr"></div>';
    function show(h,p,labels){h.querySelector("[data-probabilities]").innerHTML=p===null?"":'<div class="qip-bars">'+p.map((v,j)=>'<div class="qip-bar-row"><span>'+labels[j]+'</span><div class="qip-track"><div style="width:'+100*Math.max(0,Math.min(1,v))+'%"></div></div><strong>'+(100*v).toFixed(1)+'%</strong></div>').join("")+'</div>';}
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    const phase=v=>range("phi","φ (°)",0,360,1,v);
    setup("ms-basis",range("theta","θ (°)",0,180,1,90)+phase(90)+select("axis",t("Basis","پایه"),["X","Y","Z"],"Y"),bars,{theta:90,phi:90,axis:"Y"},h=>{
      const a=get(h,"axis").value,r=basis(num(h,"theta"),num(h,"phi"),a);show(h,r.p,["P(0)","P(1)"]);
      return ["Basis = "+a+"\nRotation: "+({X:"H",Y:"S† → H",Z:"I"}[a])+"\n⟨"+a+"⟩ = "+fmt(r.mean),t("Bit 0 corresponds to +1 after the selected readout rotation.","پس از چرخش خوانش انتخاب‌شده، بیت صفر متناظر با +۱ است.")];
    });
    setup("ms-partial",range("p","P(00)",0,1,.01,.5)+select("branch",t("Recorded branch (all = ignored)","شاخه ثبت‌شده (all = صرف‌نظر)"),["all","0","1"],"all"),bars,{p:.5,branch:"all"},h=>{
      const branch=get(h,"branch").value,r=partial(num(h,"p"),branch);
      const diagonalLabel=branch==="all"
        ?t("Nonselective post-measurement density diagonal","\u2067قطر ماتریس چگالی پس از اندازه‌گیریِ غیرگزینشی\u2069")
        :t("Conditional post-measurement density diagonal","\u2067قطر ماتریس چگالی شرطی پس از اندازه‌گیری\u2069");
      show(h,r.p,["00","01","10","11"]);
      return ["Branch probability = "+fmt(r.prob)+"\n"+diagonalLabel+": "+(r.p===null?"undefined":r.p.map(fmt).join(", "))+"\nPost-measurement ρ[00,11] = "+(r.p===null?"undefined":"0"),t("The input is a coherent two-term state; measuring q0 removes its joint coherence. A zero-probability branch cannot be normalized.","ورودی حالت همدوس دومؤلفه‌ای است؛ اندازه‌گیری q0 همدوسی مشترک را حذف می‌کند. شاخه با احتمال صفر نرمال نمی‌شود.")];
    });
    setup("ms-trine",phase(0),bars,{phi:0},h=>{
      const p=trine(num(h,"phi"));show(h,p,["E0","E1","E2"]);
      return ["φ = "+num(h,"phi")+"°\nΣ P = "+fmt(p.reduce((a,b)=>a+b,0)),t("Three effects sum to identity; this computes probabilities, not an instrument-specific output state.","سه اثر به همانی جمع می‌شوند؛ این مدل احتمال را می‌دهد، نه حالت خروجی ابزار اندازه‌گیری خاص.")];
    });
    setup("ms-shots",range("theta","θ (°)",0,180,1,60)+select("n",t("Shots","شات"),[32,128,1024,4096,8192],1024)+select("seed",t("Seed","بذر"),[7,42,99,123],42),bars,{theta:60,n:1024,seed:42},h=>{
      const r=shots(num(h,"theta"),num(h,"n"),num(h,"seed"));show(h,[r.p,r.hat],["Exact","Sample"]);
      return ["Counts (0, 1) = ("+(r.n-r.k)+", "+r.k+")\np = "+fmt(r.p)+"\np_hat = "+fmt(r.hat)+"\nZ_hat = "+fmt(r.z)+"\nSE(p_hat) = "+fmt(r.se),t("The bars compare exact and seeded local Bernoulli frequency of one. This is not the Aer run above.","نوارها احتمال دقیق و فراوانی برنولی محلی یک را مقایسه می‌کنند؛ این اجرای Aer بالا نیست.")];
    });
    const ci='<svg class="qip-plot" viewBox="0 0 310 90" role="img" aria-label="'+t("Fixed-look Hoeffding interval","بازه هوفدینگ تک‌نگاه")+'"><path d="M25 42H285" stroke="currentColor"/><path data-ci stroke="#168a98" stroke-width="6" stroke-linecap="round"/><circle data-hat cy="42" r="4" fill="currentColor"/><g fill="currentColor" font-size="11"><text x="25" y="66" text-anchor="middle">0</text><text x="155" y="66" text-anchor="middle">0.5</text><text x="285" y="66" text-anchor="middle">1</text><text x="155" y="14" text-anchor="middle">p</text></g></svg>';
    setup("ms-confidence",select("n",t("Shots N","شات N"),[100,400,1000,10000],100)+range("percent",t("Hypothetical ones (%)","درصد فرضی یک"),0,100,1,25)+select("delta","δ",[.05,.01],.05)+select("epsilon","ε",[.1,.05,.02],.05),ci,{n:100,percent:25,delta:.05,epsilon:.05},h=>{
      const n=num(h,"n"),k=Math.round(n*num(h,"percent")/100),r=interval(n,k,num(h,"delta"),num(h,"epsilon")),x=p=>25+260*p;
      h.querySelector("[data-ci]").setAttribute("d","M"+x(r.lo)+" 42H"+x(r.hi));h.querySelector("[data-hat]").setAttribute("cx",x(r.hat));
      return ["k = "+k+" / "+n+"\nHoeffding CI = ["+fmt(r.lo)+", "+fmt(r.hi)+"]\nSufficient N = "+r.budget,t("Fixed sample size, independent trials. The exact Clopper–Pearson interval is computed in the Python example; this panel uses Hoeffding only.","تعداد نمونه ثابت و آزمون‌های مستقل. بازه دقیق کلاپر–پیرسون در مثال پایتون محاسبه شده؛ این پنل فقط هوفدینگ است.")];
    });
    setup("ms-coverage",select("K","K",[1,2,4,8,16,32,64],16)+range("n","N",1,512,1,93)+select("delta","δ",[.05,.01],.05),bars,{K:16,n:93,delta:.05},h=>{
      const r=coverage(num(h,"K"),num(h,"n"),num(h,"delta"));show(h,[r.exact,r.bound],["Exact","Lower"]);
      return ["P(all seen) = "+fmt(r.exact)+"\nUnion lower bound = "+fmt(r.bound)+"\nSufficient N = "+r.budget,t("Exact occupancy recurrence under uniform independent sampling; the bound is sufficient, not necessary. Coverage is not intensity accuracy.","بازگشت دقیق اشغال آدرس با نمونه‌گیری مستقل یکنواخت؛ کران کافی است نه لازم. پوشش به معنی دقت شدت نیست.")];
    });
    setup("ms-tomography",range("x","r_x",-1,1,.01,.8)+range("y","r_y",-1,1,.01,.8)+range("z","r_z",-1,1,.01,.8),"",{x:.8,y:.8,z:.8},h=>{
      const r=tomography(num(h,"x"),num(h,"y"),num(h,"z"));
      return ["Raw |r| = "+fmt(r.length)+"\nRaw min eigenvalue = "+fmt(r.minEigen)+"\nProjected r = ("+r.projected.map(fmt).join(", ")+")\nProjected min eigenvalue = "+fmt(r.projectedMinEigen),t("Hypothetical independent Pauli estimates. Radial projection enforces positivity but is not a confidence guarantee.","تخمین‌های فرضی پائولی مستقل. تصویرگری شعاعی مثبت بودن را برقرار می‌کند اما تضمین اطمینان نیست.")];
    });
    setup("ms-shadow",select("n",t("Snapshots","اسنپ‌شات"),[32,128,1024,4096,8192],1024)+select("seed",t("Seed","بذر"),[7,42,99,123],42),"",{n:1024,seed:42},h=>{
      const r=shadow(num(h,"n"),num(h,"seed"));
      return ["Z-basis snapshots = "+r.count+"\nZ estimate = "+fmt(r.estimate)+"\nTrue ⟨Z⟩ = 1\nSE = "+fmt(r.se),t("For |0⟩, the Z estimator is 3 on Z-basis draws and zero otherwise. Finite estimates may exceed 1; no clipping or device execution.","برای صفر، تخمین‌گر Z در انتخاب پایه Z برابر ۳ و در غیر این صورت صفر است. تخمین متناهی ممکن است از یک بیشتر شود؛ برش یا اجرای دستگاه نداریم.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
