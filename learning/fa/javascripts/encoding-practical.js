/* Chapter 12: bounded data encoders and explicit readout assumptions. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const integer=(x,a,b)=>{bound(x,a,b);if(!Number.isInteger(x))throw new RangeError("integer");return x;};
  const rad=x=>x*Math.PI/180;
  const fmt=x=>Math.abs(x)<1e-10?"0.0000":x.toFixed(4);
  const cadd=(a,b)=>[a[0]+b[0],a[1]+b[1]],cmul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
  function word(w,n){integer(n,1,6);integer(w,0,2**n-1);return {label:w.toString(2).padStart(n,"0"),gates:Array.from({length:n},(_,i)=>i).filter(i=>(w>>i)&1)};}
  function amplitude(a,b,c){
    for(const x of [a,b,c])bound(x,-5,5);
    const norm=Math.hypot(a,b,c),scale=Math.max(Math.abs(a),Math.abs(b),Math.abs(c));
    if(!scale)return {norm,v:null,p:null,xmean:null};
    // Normalize in scaled coordinates; the reported original norm can be subnormal.
    const scaled=[a/scale,b/scale,c/scale],scaledNorm=Math.hypot(...scaled);
    const [u,w,y]=scaled.map(x=>x/scaledNorm),v=[[u,0],[w,0],[0,y],[0,0]];
    return {norm,v,p:v.map(([r,i])=>r*r+i*i),xmean:2*u*w};
  }
  function angle(x){bound(x,0,1);const t=Math.PI*x/2,p=Math.sin(t)**2;return {p,decoded:2*Math.asin(Math.sqrt(p))/Math.PI};}
  function phase(phi){bound(phi,0,360);const v=[[.5,0],[.5*Math.cos(rad(phi)),.5*Math.sin(rad(phi))],[-.5,0],[0,-.5]];
    const p=v.map(([a,b])=>a*a+b*b);
    const interference=[0,1,2,3].map(k=>{let re=0,im=0;for(let j=0;j<4;j++){const bits=j&k,sign=((bits&1)^((bits>>1)&1))?-1:1;re+=sign*v[j][0]/2;im+=sign*v[j][1]/2;}return re*re+im*im;});
    return {v,p,interference};
  }
  function probability(weights){if(!Array.isArray(weights)||weights.length!==4)throw new RangeError("weights");weights.forEach(x=>bound(x,0,10));const s=weights.reduce((a,b)=>a+b,0);if(!s)return null;const p=weights.map(x=>x/s),lo=p[0]+p[1],hi=p[2]+p[3];return {p,v:p.map(Math.sqrt),root:2*Math.asin(Math.sqrt(Math.min(1,hi))),low:lo?2*Math.asin(Math.sqrt(p[1]/lo)):null,high:hi?2*Math.asin(Math.sqrt(p[3]/hi)):null};}
  function frqi(pixels){if(!Array.isArray(pixels)||pixels.length!==4)throw new RangeError("pixels");pixels.forEach(x=>integer(x,0,255));const conditional=pixels.map(x=>Math.sin(Math.PI*x/510)**2);return {conditional,joint:[...conditional.map(x=>(1-x)/4),...conditional.map(x=>x/4)],decoded:conditional.map(p=>510*Math.asin(Math.sqrt(p))/Math.PI)};}
  function sampleFrqi(pixels,n,seed){
    const r=frqi(pixels);integer(n,1,8192);integer(seed,1,2147483647);
    let s=seed>>>0;function random(){s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;}
    const counts=[0,0,0,0],ones=[0,0,0,0];
    for(let i=0;i<n;i++){const a=Math.floor(4*random());counts[a]++;if(random()<r.conditional[a])ones[a]++;}
    return {counts,ones,decoded:counts.map((v,a)=>v?510*Math.asin(Math.sqrt(ones[a]/v))/Math.PI:null)};
  }
  function neqr(words){if(!Array.isArray(words)||words.length!==4)throw new RangeError("words");words.forEach(x=>integer(x,0,3));return {indices:words.map((w,a)=>4*a+w),writes:words.reduce((n,w)=>n+(w&1)+((w>>1)&1),0)};}
  function feature(x,y,layers){bound(x,0,1.5);bound(y,0,1.5);integer(layers,1,4);let v=[[1,0],[0,0],[0,0],[0,0]];
    function ry(target,t){const c=Math.cos(t/2),s=Math.sin(t/2),bit=1<<target;for(let i=0;i<4;i++)if(!(i&bit)){const a=v[i],b=v[i|bit];v[i]=cadd(cmul([c,0],a),cmul([-s,0],b));v[i|bit]=cadd(cmul([s,0],a),cmul([c,0],b));}}
    for(let i=0;i<layers;i++){ry(0,x);ry(1,y);[v[1],v[3]]=[v[3],v[1]];v=v.map((a,j)=>{const t=(j&2?1:-1)*x*y/2;return cmul(a,[Math.cos(t),Math.sin(t)]);});}return v;
  }
  function kernel(x,y,layers){const a=feature(.1,.2,layers),b=feature(x,y,layers);let z=[0,0];for(let i=0;i<4;i++)z=cadd(z,cmul([a[i][0],-a[i][1]],b[i]));return Math.min(1,z[0]**2+z[1]**2);}
  function hamiltonian(x,t){bound(x,-2,2);bound(t,0,3);const u=x*t;return {angle:2*u,pX:(1+Math.cos(2*u))/2,diag:[[Math.cos(u),-Math.sin(u)],[Math.cos(u),Math.sin(u)]]};}
  if(typeof module!=="undefined"&&module.exports){module.exports={word,amplitude,angle,phase,probability,frqi,sampleFrqi,neqr,feature,kernel,hamiltonian};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option value="'+v+'"'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const bars='<div data-probabilities dir="ltr"></div>';
    const pixels='<div data-pixels dir="ltr" style="display:grid;grid-template-columns:repeat(2,2.4rem);gap:3px;justify-content:center;margin:.5rem auto"></div>';
    function show(h,p,labels){h.querySelector("[data-probabilities]").innerHTML=p===null?"":'<div class="qip-bars">'+p.map((v,j)=>'<div class="qip-bar-row"><span>'+labels[j]+'</span><div class="qip-track"><div style="width:'+100*Math.max(0,Math.min(1,v))+'%"></div></div><strong>'+(100*v).toFixed(1)+'%</strong></div>').join("")+'</div>';}
    function image(h,values,max){h.querySelector("[data-pixels]").innerHTML=values.map((v,i)=>{const g=Math.round(255*v/max);return '<div style="aspect-ratio:1;display:grid;place-items:center;border:1px solid #718096;border-radius:4px;background:rgb('+g+','+g+','+g+');color:'+(g>140?'#102030':'white')+';font-size:.65rem" title="address '+i+'">'+v+'</div>';}).join("");}
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>{if(id==="enc-word"&&n==="w")get(h,n).max=2**defaults.n-1;get(h,n).value=v;});refresh();});refresh();
    }
    const names=["00","01","10","11"],ket=v=>v.map(([a,b],j)=>"|"+names[j]+"⟩: "+fmt(a)+" + ("+fmt(b)+")i").join("\n");
    setup("enc-word",select("n",t("Word width","طول کلمه"),[1,2,3,4,5,6],3)+range("w","w",0,7,1,5),'<div data-bits dir="ltr" style="display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center"></div>',{n:3,w:5},h=>{const n=num(h,"n"),el=get(h,"w");el.max=2**n-1;if(Number(el.value)>Number(el.max))el.value=el.max;const r=word(num(h,"w"),n);h.querySelector("[data-bits]").innerHTML=[...r.label].map(b=>'<span style="padding:.3rem .55rem;border:1px solid currentColor;border-radius:.3rem">'+b+'</span>').join("");return ["|"+r.label+"⟩\nX targets: "+(r.gates.join(", ")||"none")+"\nLogical width = "+n,t("Unsigned basis word, not a loaded indexed array.","کلمه پایه بدون علامت، نه آرایه آدرس‌دار بارگذاری‌شده.")];});
    setup("enc-amplitude",range("a","x0",-5,5,.5,3)+range("b","x1",-5,5,.5,-4)+range("c","Im(x2)",-5,5,.5,2),bars,{a:3,b:-4,c:2},h=>{const r=amplitude(num(h,"a"),num(h,"b"),num(h,"c"));show(h,r.p,names);return [r.v?"Norm = "+fmt(r.norm)+"\n"+ket(r.v)+"\n⟨X(q0)⟩ = "+fmt(r.xmean):"Zero vector: undefined",t("Keep norm separately; relative signs and phases are not recovered by basis counts.","نرم را جداگانه حفظ کنید؛ علامت و فاز نسبی با شمارش پایه بازیابی نمی‌شوند.")];});
    setup("enc-angle",range("x","x",0,1,.01,.5),bars,{x:.5},h=>{const r=angle(num(h,"x"));show(h,[1-r.p,r.p],["P(0)","P(1)"]);return ["P(1) = "+fmt(r.p)+"\nDecoded x = "+fmt(r.decoded),t("Exact inverse on the declared interval; finite-shot uncertainty is not included.","وارون دقیق در بازه مشخص؛ عدم قطعیت شات محدود لحاظ نشده است.")];});
    setup("enc-phase",range("phi","φ₁ (°)",0,360,1,90)+select("read",t("Readout","خوانش"),["Z","H⊗H"],"Z"),bars,{phi:90,read:"Z"},h=>{const r=phase(num(h,"phi"));show(h,get(h,"read").value==="Z"?r.p:r.interference,names);return ["Input amplitudes:\n"+ket(r.v)+"\nReadout = "+get(h,"read").value,t("Z probabilities stay uniform; H on both qubits can reveal relative phases through interference.","احتمال Z یکنواخت باقی می‌ماند؛ H روی هر دو کیوبیت می‌تواند فاز نسبی را با تداخل آشکار کند.")];});
    const four=(max,step,defaults)=>defaults.map((v,i)=>range("v"+i,"v"+i,0,max,step,v)).join("");
    const vals=h=>[0,1,2,3].map(i=>num(h,"v"+i));
    setup("enc-probability",four(10,1,[1,2,3,4]),bars,{v0:1,v1:2,v2:3,v3:4},h=>{const r=probability(vals(h));show(h,r?.p??null,names);const a=x=>x===null?"skip (unreachable)":fmt(x);return [r?"Probabilities = ["+r.p.map(fmt).join(", ")+"]\nRY root = "+fmt(r.root)+"\nRY low = "+a(r.low)+"\nRY high = "+a(r.high):"All weights zero: undefined",t("Weights are normalized as probabilities, not amplitudes. Zero-mass branches are skipped.","وزن‌ها به عنوان احتمال نرمال می‌شوند نه دامنه. شاخه‌های با جرم صفر حذف می‌شوند.")];});
    setup("enc-frqi",four(255,1,[0,85,170,255])+select("address",t("Selected address","آدرس انتخابی"),[0,1,2,3],1)+select("shots",t("Local shots (0 = exact)","شات محلی (۰ = دقیق)"),[0,1,32,128,1024,8192],0),pixels+bars,{v0:0,v1:85,v2:170,v3:255,address:1,shots:0},h=>{const values=vals(h),r=frqi(values),a=num(h,"address");image(h,values,255);show(h,[1-r.conditional[a],r.conditional[a]],["P(c=0|a)","P(c=1|a)"]);const n=num(h,"shots"),s=n?sampleFrqi(values,n,42):null;return ["Address = "+a+"\nP(a) = 0.2500\nJoint P(a,c=1) = "+fmt(r.joint[a+4])+"\nDecoded intensity = "+fmt(r.decoded[a])+"\nLogical width = 3"+(s?"\nLocal counts = "+s.counts[a]+"; ones = "+s.ones[a]+"\nSampled intensity = "+(s.decoded[a]===null?"missing":fmt(s.decoded[a])):""),t("Exact model plus optional seeded local sampling (seed 42); missing addresses are not zeros. Not Aer or hardware.","مدل دقیق همراه نمونه‌گیری محلی اختیاری (بذر ۴۲)؛ آدرس دیده‌نشده صفر نیست. نه اجرای Aer و نه سخت‌افزار.")];});
    setup("enc-neqr",four(3,1,[0,1,3,2]),pixels,{v0:0,v1:1,v2:3,v3:2},h=>{const values=vals(h),r=neqr(values);image(h,values,3);return ["Supported indices = ["+r.indices.join(", ")+"]\nP(each supported pair) = 0.2500\nLogical word-bit writes = "+r.writes+"\nLogical width = 4",t("Two address bits and two word bits; observed ideal pairs are exact. Logical writes exclude decomposition and routing.","دو بیت آدرس و دو بیت کلمه؛ زوج‌های مشاهده‌شده ایده‌آل دقیق‌اند. نوشتن منطقی شامل تجزیه و مسیریابی نیست.")];});
    setup("enc-kernel",range("x","x₀ (rad)",0,1.5,.1,.7)+range("y","x₁ (rad)",0,1.5,.1,.5)+select("layers",t("Re-upload layers","لایه‌های بارگذاری مجدد"),[1,2,3,4],2),bars,{x:.7,y:.5,layers:2},h=>{const r=kernel(num(h,"x"),num(h,"y"),num(h,"layers"));show(h,[r],["k(x,y)"]);return ["Reference = (0.1, 0.2)\nFidelity kernel = "+fmt(r)+"\nCX count = "+num(h,"layers"),t("Exact two-qubit simulation for the same feature-map template as the notebook. No training or quantum advantage claim.","شبیه‌سازی دقیق دوکیوبیتی برای الگوی نگاشت ویژگی Notebook؛ بدون ادعای آموزش یا مزیت کوانتومی.")];});
    setup("enc-hamiltonian",range("x","x",-2,2,.1,.7)+range("time","t",0,3,.1,.4),bars,{x:.7,time:.4},h=>{const r=hamiltonian(num(h,"x"),num(h,"time"));show(h,[r.pX,1-r.pX],["P(X+)","P(X−)"]);return ["RZ angle = "+fmt(r.angle)+" rad\nP(X+) on plus input = "+fmt(r.pX),t("H=xZ, exact commuting single-term evolution; the initial plus state reveals relative phase.","H=xZ، تحول دقیق تک‌جمله‌ای؛ حالت اولیه plus فاز نسبی را آشکار می‌کند.")];});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
