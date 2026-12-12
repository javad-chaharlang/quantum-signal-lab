/* Chapter 08: exact bounded circuit-design teaching models. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const integer=(x,a,b)=>{bound(x,a,b);if(!Number.isInteger(x))throw new RangeError("integer");return x;};
  function sequence(word,input,invert,sameOrder=false){
    if(!["HZH","XH","HX"].includes(word)||![0,1].includes(input)||(typeof invert!=="boolean"||typeof sameOrder!=="boolean"))throw new RangeError("sequence");
    let v=[1-input,input];const gates=[...word,...(invert?(sameOrder?[...word]:[...word].reverse()):[])];
    for(const g of gates){const [a,b]=v;v=g==="H"?[(a+b)*Math.SQRT1_2,(a-b)*Math.SQRT1_2]:g==="X"?[b,a]:[a,-b];}
    return {v,p:v.map(x=>x*x),gates};
  }
  function adder(a,b,s,c,undo){
    for(const x of [a,b,s,c])integer(x,0,1);if(typeof undo!=="boolean")throw new RangeError("undo");
    const sum=undo?s:s^(a^b),carry=undo?c:c^(a&b);
    return {sum,carry,index:a+2*b+4*sum+8*carry};
  }
  function workspace(stage){
    integer(stage,0,3);const v=Array(8).fill(0);
    for(let a=0;a<4;a++){const parity=(a&1)^((a>>1)&1),dirty=stage===1||stage===2;
      v[a+(dirty?4*parity:0)]=stage>=2&&parity?-.5:.5;}
    return {v,p:v.map(x=>x*x),ancilla:stage===1||stage===2?.5:0};
  }
  function oracle(mark){
    integer(mark,0,3);const v=Array.from({length:4},(_,j)=>j===mark?-.5:.5);
    return {v,p:v.map(x=>x*x)};
  }
  function mux(address,angle){
    integer(address,0,3);bound(angle,0,180);const t=angle*Math.PI/360,c=angle===180?0:Math.cos(t),s=Math.sin(t),v=Array(8).fill(0);
    const block=[address,address+4];v[address]=c;v[address+4]=s;
    return {v,p:v.map(x=>x*x),one:s*s,block,support:block.filter(j=>v[j]!==0)};
  }
  function binding(angle){bound(angle,0,180);const p=Math.sin(angle*Math.PI/360)**2;return [1-p,p];}
  function dynamic(p,coherent){
    bound(p,0,1);if(typeof coherent!=="boolean")throw new RangeError("coherence");
    const xx=coherent?2*Math.sqrt(p*(1-p)):0;return {p:[1-p,0,0,p],xx,purity:coherent?1:(1-p)**2+p*p};
  }
  function resetPair(reset){
    if(typeof reset!=="boolean")throw new RangeError("reset");
    return {p:reset?[.5,0,.5,0]:[.5,0,0,.5],purity:reset?.5:1,coherence:reset?0:.5};
  }
  function resources(k){
    integer(k,1,8);return {logical:k+1,cx:6*k,u:9*k+1,total:15*k+1};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={sequence,adder,workspace,oracle,mux,binding,dynamic,resetPair,resources};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const fmt=v=>Math.abs(v)<1e-10?"0.0000":v.toFixed(4);
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const bit=(n,def)=>select(n,n,[0,1],def);
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const plot='<div data-probabilities dir="ltr"></div>';
    const tiles=(title,labels,values)=>'<section class="qip-cd-tile"><h4>'+title+'</h4><div class="qip-cd-grid" dir="ltr">'+labels.map((l,i)=>'<div><span>'+l+'</span><strong>'+values[i]+'</strong></div>').join("")+'</div></section>';
    const view=h=>h.querySelector("[data-circuit-view]");
    const amplitude=(v,labels)=>tiles(t("Signed amplitudes","دامنه‌های علامت‌دار"),labels,v.map(fmt));
    const density=(p,coherence)=>'<section class="qip-cd-tile"><h4>'+t("Density matrix","ماتریس چگالی")+' · <bdi dir="ltr">00, 01, 10, 11</bdi></h4><div class="qip-cd-density" dir="ltr">'+Array.from({length:16},(_,i)=>{const a=Math.floor(i/4),b=i%4,v=a===b?p[a]:((a===0&&b===3)||(a===3&&b===0))?coherence:0;return '<span style="--strength:'+v+'">'+fmt(v)+'</span>';}).join("")+'</div></section>';
    const circuit=gates=>'<svg class="qip-cd-circuit" viewBox="0 0 300 64" role="img" aria-label="'+gates.join(" then ")+'"><path d="M22 30H288" stroke="currentColor"/><text x="2" y="34" fill="currentColor" font-size="12">q0</text>'+gates.map((g,i)=>{const x=32+i*40;return '<rect x="'+x+'" y="17" width="30" height="26" rx="4" fill="var(--lab-surface)" stroke="currentColor"/><text x="'+(x+15)+'" y="34" text-anchor="middle" fill="currentColor" font-size="13">'+g+'</text>';}).join("")+'</svg>';
    function show(h,p,labels){
      h.querySelector("[data-probabilities]").innerHTML='<div class="qip-bars">'+p.map((v,j)=>'<div class="qip-bar-row"><span>'+labels[j]+'</span><div class="qip-track"><div style="width:'+Math.min(100,v*100)+'%"></div></div><strong>'+(100*v).toFixed(1)+'%</strong></div>').join("")+'</div>';
    }
    const bits=n=>Array.from({length:2**n},(_,j)=>j.toString(2).padStart(n,"0"));
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div><div data-circuit-view></div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){try{const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}catch(error){if(!(error instanceof RangeError))throw error;h.querySelectorAll("[data-circuit-view],[data-probabilities]").forEach(el=>el.replaceChildren());h.querySelector(".qip-result").textContent="—";h.querySelector(".qip-insight").textContent=t("Invalid parameter; reset the experiment.","پارامتر نامعتبر است؛ آزمایش را بازنشانی کنید.");}}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    setup("cd-compose",select("word",t("Gate sequence","توالی گیت"),["HZH","XH","HX"],"HZH")+bit("input",0)+select("inverse",t("Append: 0 none, 1 inverse, 2 same order (compare)","افزودن: ۰ هیچ، ۱ معکوس، ۲ همان ترتیب (مقایسه)"),[0,1,2],0),plot,{word:"HZH",input:0,inverse:0},h=>{
      const r=sequence(get(h,"word").value,num(h,"input"),!!num(h,"inverse"),num(h,"inverse")===2);show(h,r.p,bits(1));view(h).innerHTML=circuit(r.gates)+amplitude(r.v,bits(1));
      return ["Circuit order: "+r.gates.join(" → ")+"\nAmplitudes = ["+r.v.map(fmt).join(", ")+"]",t("Matrix multiplication follows reverse circuit order. H, X and Z are self-adjoint, so reverse the gate sequence to undo it. HZH reads the same backward; appending XH or HX in the same order does not undo it.","ضرب ماتریسی به ترتیب معکوس مدار است. H، X و Z خودمزدوج‌اند؛ پس برای واگردانی، توالی گیت‌ها را وارونه کنید. HZH از دو سو یکسان خوانده می‌شود، اما افزودن XH یا HX به همان ترتیب، اثر توالی را خنثی نمی‌کند.")];
    });
    setup("cd-adder",bit("a",1)+bit("b",1)+bit("s",0)+bit("c",0)+select("undo",t("After inverse (0/1)","پس از معکوس (۰/۱)"),[0,1],0),"",{a:1,b:1,s:0,c:0,undo:0},h=>{
      const a=num(h,"a"),b=num(h,"b"),r=adder(a,b,num(h,"s"),num(h,"c"),!!num(h,"undo"));
      view(h).innerHTML=tiles(t("Inputs retained","ورودی‌های حفظ‌شده"),["a (q0)","b (q1)"],[a,b])+tiles(t("Targets before → after","هدف‌ها پیش ← پس"),["sum (q2)","carry (q3)"],[num(h,"s")+" → "+r.sum,num(h,"c")+" → "+r.carry]);
      return ["Sum target = "+r.sum+"\nCarry target = "+r.carry+"\n|q3 q2 q1 q0⟩ = |"+r.index.toString(2).padStart(4,"0")+"⟩\nIndex = "+r.index,t("Output targets are XORed, not overwritten. Applying the same inverse restores arbitrary initial target bits.","بیت‌های خروجی XOR می‌شوند، نه بازنویسی. اعمال معکوس بیت‌های هدف اولیه دلخواه را بازمی‌گرداند.")];
    });
    setup("cd-workspace",select("stage",t("Stage (0: prepare, 1: compute, 2: Z, 3: uncompute)","مرحله (۰ آماده‌سازی، ۱ محاسبه، ۲ Z، ۳ پاک‌سازی)"),[0,1,2,3],3),plot,{stage:3},h=>{
      const stage=num(h,"stage"),r=workspace(stage);show(h,r.p,bits(3));view(h).innerHTML=tiles(t("Selected stage","مرحله منتخب"),["0","1","2","3"],[t("Prepare","آماده‌سازی"),t("Compute","محاسبه"),"Z",t("Uncompute","پاک‌سازی")].map((v,i)=>i===stage?"● "+v:v))+amplitude(r.v,bits(3));
      return ["Amplitudes = ["+r.v.map(fmt).join(", ")+"]\nP(q2=1) = "+fmt(r.ancilla),t("The ancilla returns to zero while the parity phase remains after uncomputation.","پس از پاک‌سازی کیوبیت کمکی به صفر بازمی‌گردد و فاز زوجیت باقی می‌ماند.")];
    });
    setup("cd-oracle",select("mark",t("Marked address (decimal)","آدرس علامت‌خورده (ده‌دهی)"),[0,1,2,3],2),plot,{mark:2},h=>{
      const r=oracle(num(h,"mark"));show(h,r.p,bits(2));view(h).innerHTML=amplitude(r.v,bits(2));
      return ["Amplitudes = ["+r.v.map(fmt).join(", ")+"]",t("Only the selected amplitude changes sign. A direct Z measurement cannot reveal the sign.","تنها علامت دامنه آدرس انتخاب‌شده تغییر می‌کند؛ اندازه‌گیری مستقیم Z علامت را آشکار نمی‌کند.")];
    });
    setup("cd-mux",select("address",t("Address","آدرس"),[0,1,2,3],1)+range("angle","θ_a (°)",0,180,1,60),plot,{address:1,angle:60},h=>{
      const a=num(h,"address"),r=mux(a,num(h,"angle"));show(h,r.p,bits(3));
      const label=(en,faLabel)=>'<bdi dir="'+(fa?"rtl":"ltr")+'">'+t(en,faLabel)+'</bdi>';
      const indices=(key,items)=>'<bdi dir="ltr" data-mux-indices="'+key+'">'+items.join(", ")+'</bdi>';
      view(h).innerHTML=tiles(t("Basis state indices","اندیس‌های حالت پایه"),
        [label("Selected block","بلوک منتخب"),label("Nonzero amplitude","دامنهٔ غیرصفر")],
        [indices("block",r.block),indices("support",r.support)])+
        amplitude([r.v[a],r.v[a+4]],["0"+bits(2)[a],"1"+bits(2)[a]]);
      return ["Address = "+a+"\nP(target=1 | address) = "+fmt(r.one),t("The block always has two basis indices, but only one has a nonzero amplitude at 0° or 180°. Other address blocks are not simulated here.","بلوک همیشه دو اندیس پایه دارد، اما در زاویهٔ صفر یا ۱۸۰ درجه فقط یکی دامنهٔ غیرصفر دارد. بلوک‌های آدرس دیگر اینجا شبیه‌سازی نمی‌شوند.")];
    });
    const curve='<svg class="qip-plot" viewBox="0 0 310 150" role="img" aria-label="'+t("Parameter sweep","جاروب پارامتر")+'"><path d="M30 12V120H294 M30 66H294" stroke="currentColor" opacity=".35" fill="none"/><path data-curve fill="none" stroke="var(--lab-plot-accent)" stroke-width="2.4"/><circle data-dot r="4" fill="var(--lab-plot-accent)" stroke="currentColor"/><g fill="currentColor" font-size="11"><text x="6" y="16">1</text><text x="6" y="124">0</text><text x="30" y="135">0°</text><text x="294" y="135" text-anchor="end">180°</text><text x="35" y="10">P(1)</text></g></svg>';
    setup("cd-binding",range("angle","θ (°)",0,180,1,60),curve+plot,{angle:60},h=>{
      const a=num(h,"angle"),p=binding(a),x=v=>30+264*v/180,y=v=>120-108*v;
      h.querySelector("[data-curve]").setAttribute("d",Array.from({length:91},(_,i)=>(i?"L":"M")+x(2*i)+" "+y(binding(2*i)[1])).join(" "));
      h.querySelector("[data-dot]").setAttribute("cx",x(a));h.querySelector("[data-dot]").setAttribute("cy",y(p[1]));show(h,p,bits(1));
      return ["θ = "+a+"°\nP(1) = "+fmt(p[1]),t("Binding changes the angle but not the circuit structure. This is not training.","مقداردهی زاویه را تغییر می‌دهد نه ساختار مدار؛ این آموزش مدل نیست.")];
    });
    setup("cd-dynamic",range("p","P(1)",0,1,.01,.5)+select("coherent",t("Coherent CX (1) / feed-forward (0)","CX همدوس (۱) / کنترل کلاسیک (۰)"),[0,1],0),plot,{p:.5,coherent:0},h=>{
      const r=dynamic(num(h,"p"),!!num(h,"coherent"));show(h,r.p,bits(2));view(h).innerHTML=density(r.p,r.xx/2);
      return ["⟨XX⟩ = "+fmt(r.xx)+"\nPurity = "+fmt(r.purity),t("Equal computational-basis probabilities do not imply equal joint states. The feed-forward model averages over the classical outcome.","احتمال پایه محاسباتی برابر به معنی حالت مشترک برابر نیست. مدل کنترل کلاسیک بر خروجی اندازه‌گیری میانگین می‌گیرد.")];
    });
    setup("cd-reset",select("reset",t("Reset q0 (0/1)","بازنشانی q0 (۰/۱)"),[0,1],1),plot,{reset:1},h=>{
      const r=resetPair(!!num(h,"reset"));show(h,r.p,bits(2));view(h).innerHTML=density(r.p,r.coherence);
      return ["ρ[00,11] = "+fmt(r.coherence)+"\nPurity = "+fmt(r.purity),t("Reset removes correlations with q0 and replaces q0 by zero; it is not a unitary on the joint two-qubit system.","بازنشانی همبستگی q0 را حذف و آن را با صفر جایگزین می‌کند؛ عمل یکانی روی دو کیوبیت نیست.")];
    });
    setup("cd-resources",range("k",t("CCX repetitions","تعداد CCX"),1,8,1,1),"",{k:1},h=>{
      const k=num(h,"k"),r=resources(k);view(h).innerHTML=tiles(t("Fixed manual construction · gate counts","ساخت دستی ثابت · شمار گیت"),["Logical","U","CX"],[r.logical,r.u,r.cx]);
      return ["Logical gates = "+r.logical+"\nManual U/CX expansion: "+r.u+" U + "+r.cx+" CX\nTotal = "+r.total,t("One initial H and k explicit CCX decompositions, no optimization or routing. The notebook reports separately executed transpiler counts.","یک H اولیه و k تجزیه صریح CCX بدون بهینه‌سازی یا مسیریابی. Notebook شمار گیت ترنسپایل واقعی را جداگانه گزارش می‌دهد.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
