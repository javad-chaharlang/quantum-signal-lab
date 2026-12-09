/* Chapter 06: analytic register, multipartite and readout models. */
(function(){
  "use strict";
  function integer(v,lo,hi){
    if(!Number.isInteger(v)||v<lo||v>hi)throw new RangeError("integer");
    return v;
  }
  const angle=(v,max)=>{if(!Number.isFinite(v)||v<0||v>max)throw new RangeError("angle");return v*Math.PI/180;};
  function register(q,w,a){
    integer(q,1,3);integer(w,0,2**q-1);integer(a,0,3);
    const j=w+2**q*a;return {j,bits:j.toString(2).padStart(q+2,"0"),dimension:2**(q+2)};
  }
  function bell(k){
    integer(k,0,3);
    const v=[0,0,0,0],odd=(k>>1)&1;
    v[odd]=1/Math.SQRT2;v[3-odd]=(k&1?-1:1)/Math.SQRT2;
    return {v,p:v.map(x=>x*x),xx:k&1?-1:1,zz:odd?-1:1};
  }
  function tripartite(kind){
    integer(kind,0,1);
    const p=Array(8).fill(0);
    if(kind===0){p[0]=.5;p[7]=.5;}else{p[1]=p[2]=p[4]=1/3;}
    return {p,local:kind===0?[.5,.5]:[2/3,1/3],
      reduced:kind===0?[[.5,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,.5]]:
        [[1/3,0,0,0],[0,1/3,1/3,0],[0,1/3,1/3,0],[0,0,0,0]],
      negativity:kind===0?0:(Math.sqrt(5)-1)/6};
  }
  function schmidt(theta,phi){
    const t=angle(theta,180),f=angle(phi,360),p=Math.cos(t/2)**2,q=1-p;
    return {p:[p,q],entropy:-[p,q].reduce((s,v)=>s+(v>0?v*Math.log2(v):0),0),
      xx:Math.sin(t)*Math.cos(f),rank:(theta===0||theta===180)?1:2};
  }
  function ancilla(stage){
    integer(stage,0,2);
    const dirty=stage===1;
    return {p:Array.from({length:8},(_,j)=>Number(j%2===(dirty?(((j>>1)&1)^((j>>2)&1)):0))/4),
      ancilla:dirty?[.5,.5]:[1,0],x:dirty?0:1,xx:1};
  }
  function encoding(mask){
    integer(mask,0,15);
    const words=Array.from({length:4},(_,a)=>(mask>>a)&1);
    const indices=words.map((w,a)=>2*a+w);
    return {words,indices,p:Array.from({length:8},(_,j)=>indices.includes(j)?.25:0)};
  }
  function readout(bits,swap){
    integer(bits,0,3);integer(swap,0,1);
    const j=swap?((bits&1)<<1)|(bits>>1):bits;
    return {input:bits.toString(2).padStart(2,"0"),output:j.toString(2).padStart(2,"0"),
      p:Array.from({length:4},(_,k)=>Number(k===j))};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={register,bell,tripartite,schmidt,ancilla,encoding,readout};return;}
  function start(){
    const t=(e,f)=>document.documentElement.lang==="fa"?f:e;
    const fmt=v=>(Math.abs(v)<1e-12?0:v).toFixed(4);
    const range=(n,l,min,max,step,v)=>'<label>'+l+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const select=(n,l,opts,v)=>'<label>'+l+'<select data-field="'+n+'">'+opts.map(x=>'<option'+(x===v?' selected':'')+'>'+x+'</option>').join("")+'</select></label>';
    const names=n=>Array.from({length:2**n},(_,i)=>i.toString(2).padStart(n,"0"));
    const bars=ls=>'<div class="qip-bars" dir="ltr">'+ls.map((x,i)=>'<div class="qip-bar-row"><span>'+x+'</span><div class="qip-track"><div data-bar="'+i+'"></div></div><strong data-value="'+i+'"></strong></div>').join("")+'</div>';
    function setup(id,controls,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;
      h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div><div data-bars></div><pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      const field=n=>h.querySelector('[data-field="'+n+'"]');
      function refresh(){
        const vals=Object.fromEntries(Object.keys(defaults).map(n=>[n,Number(field(n).value)]));
        const v=compute(vals,field);
        h.querySelector("[data-bars]").innerHTML=bars(v.names);
        v.p.forEach((p,i)=>{const z=Math.max(0,Math.min(1,p));h.querySelector('[data-bar="'+i+'"]').style.width=(100*z)+"%";h.querySelector('[data-value="'+i+'"]').textContent=(100*z).toFixed(1)+"%";});
        h.querySelector(".qip-result").textContent=v.result;h.querySelector(".qip-insight").textContent=v.insight;
      }
      h.querySelectorAll("input,select").forEach(x=>x.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>field(n).value=v);refresh();});
      refresh();
    }
    setup("mq-register",select("q",t("Data width","عرض داده"),[1,2,3],2)+range("w",t("Word","کلمه"),0,3,1,1)+range("a",t("Address","آدرس"),0,3,1,2),{q:2,w:1,a:2},(v,field)=>{
      field("w").max=2**v.q-1;v.w=Math.min(v.w,2**v.q-1);field("w").value=v.w;
      const s=register(v.q,v.w,v.a);
      return {names:[s.bits],p:[1],result:"j = "+s.j+"\n|a,w⟩ = |"+s.bits+"⟩\n(a | w) = "+s.bits.slice(0,-v.q)+" | "+s.bits.slice(-v.q)+"\nDimension = "+s.dimension,insight:t("The data occupies the low-index qubits; the address occupies the high-index qubits.","داده در کیوبیت‌های کم‌ارزش و آدرس در کیوبیت‌های پرارزش قرار دارد.")};
    });
    setup("mq-bell",select("k",t("State 0=Φ+, 1=Φ−, 2=Ψ+, 3=Ψ−","حالت 0=Φ+, 1=Φ−, 2=Ψ+, 3=Ψ−"),[0,1,2,3],0),{k:0},({k})=>{
      const b=bell(k);return {names:names(2),p:b.p,result:"Amplitudes = ["+b.v.map(fmt).join(", ")+"]\n⟨XX⟩ = "+b.xx+"\n⟨ZZ⟩ = "+b.zz,insight:t("Z readout detects parity but not the relative sign; XX distinguishes the signs.","خوانش Z زوجیت را می‌سنجد، اما علامت نسبی با XX متمایز می‌شود.")};
    });
    setup("mq-tripartite",select("kind","0 = GHZ, 1 = W",[0,1],0),{kind:0},({kind})=>{
      const s=tripartite(kind);return {names:names(3),p:s.p,result:"Local P = ["+s.local.map(fmt).join(", ")+"]\nρ after tracing q2:\n"+s.reduced.map(row=>row.map(fmt).join(" ")).join("\n")+"\nNegativity = "+fmt(s.negativity),insight:t("The ideal W reduction retains entanglement; GHZ's two-qubit reduction is separable.","کاهش ایده‌آل W درهم‌تنیده باقی می‌ماند؛ کاهش دوکیوبیتی GHZ تفکیک‌پذیر است.")};
    });
    setup("mq-schmidt",range("theta","θ (°)",0,180,1,60)+range("phi","φ (°)",0,360,1,0),{theta:60,phi:0},({theta,phi})=>{
      const s=schmidt(theta,phi);return {names:["p₀","p₁"],p:s.p,result:"Entropy = "+fmt(s.entropy)+" bits\nRank = "+s.rank+"\n⟨XX⟩ = "+fmt(s.xx),insight:t("For this pure state, entropy depends on the two magnitudes, not the relative phase.","برای این حالت خالص، آنتروپی به قدرمطلق دامنه‌ها وابسته است، نه فاز نسبی.")};
    });
    setup("mq-ancilla",select("stage",t("0=initial, 1=computed, 2=uncomputed","۰=اولیه، ۱=محاسبه، ۲=پاک‌سازی"),[0,1,2],1),{stage:1},({stage})=>{
      const s=ancilla(stage);return {names:names(3),p:s.p,result:"Ancilla P = ["+s.ancilla.map(fmt).join(", ")+"]\n⟨X on q1⟩ = "+s.x+"\n⟨XX on address⟩ = "+s.xx,insight:t("Reversing the parity computation restores the ancilla and individual address coherence.","اجرای معکوس محاسبه زوجیت، کیوبیت کمکی و همدوسی هر آدرس را بازیابی می‌کند.")};
    });
    setup("mq-encoding",range("mask",t("Four data bits as mask (decimal)","چهار بیت داده به‌صورت ماسک ده‌دهی"),0,15,1,6),{mask:6},({mask})=>{
      const s=encoding(mask);return {names:names(3),p:s.p,result:"Words = ["+s.words.join(", ")+"]\nIndices = ["+s.indices.join(", ")+"]\nP(address) = 0.2500",insight:t("Uniform address probabilities survive deterministic basis encoding. One shot returns only one address-word pair.","احتمال یکنواخت آدرس در کدگذاری قطعی پایه حفظ می‌شود؛ هر شات فقط یک زوج آدرس–کلمه می‌دهد.")};
    });
    setup("mq-readout",select("bits",t("Input q1q0 (decimal)","ورودی q1q0 ده‌دهی"),[0,1,2,3],2)+select("swap",t("0=direct, 1=swapped mapping","۰=مستقیم، ۱=نگاشت جابه‌جا"),[0,1],1),{bits:2,swap:1},({bits,swap})=>{
      const s=readout(bits,swap);return {names:names(2),p:s.p,result:"q1q0 = "+s.input+"\nc1c0 = "+s.output,insight:t("These are ideal deterministic predictions; the executed Aer counts are a separate notebook output.","این پیش‌بینی قطعی ایده‌آل است؛ شمارش اجراشده Aer خروجی جداگانه Notebook است.")};
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
