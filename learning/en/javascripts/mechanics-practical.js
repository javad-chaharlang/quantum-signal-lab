/* Chapter 03: finite-dimensional ideal models with explicit conditional outcomes. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const rad=x=>x*Math.PI/180;
  function bloch(p,phi){
    bound(p,0,1);bound(phi,0,360);
    const r=2*Math.sqrt(p*(1-p));
    return [r*Math.cos(rad(phi)),r*Math.sin(rad(phi)),2*p-1];
  }
  function born(p,phi,outcome){
    const r=bloch(p,phi);
    if(![0,1].includes(outcome))throw new RangeError("outcome");
    const probability=outcome===0?p:1-p;
    return {p:[p,1-p],probability,conditional:probability===0?null:outcome,bloch:r};
  }
  function observe(p,phi,axis){
    const r=bloch(p,phi),i=["X","Y","Z"].indexOf(axis);
    if(i<0)throw new RangeError("axis");
    const mean=Math.max(-1,Math.min(1,r[i]));
    return {mean,variance:Math.max(0,1-mean*mean),plus:(1+mean)/2};
  }
  function evolve(omega,time){
    bound(omega,0,4);bound(time,0,6.3);
    const theta=omega*time,c=Math.cos(theta/2),s=Math.sin(theta/2);
    return {theta,c,s,p:s*s};
  }
  function followRotation(theta, extraDegrees){
    bound(theta,0,25.2);bound(extraDegrees,-90,90);
    return Math.sin((theta+rad(extraDegrees))/2)**2;
  }
  function uncertainty(p,phi){
    const [x,y,z]=bloch(p,phi);
    return {product:Math.sqrt(Math.max(0,1-y*y)*Math.max(0,1-z*z)),lower:Math.abs(x)};
  }
  function composite(p){
    bound(p,0,1);
    return {local:[p,1-p],globalPurity:1,localPurity:p*p+(1-p)**2};
  }
  function damping(gamma,p,phi){
    bound(gamma,0,1);const [x,y]=bloch(p,phi);
    const q=p+gamma*(1-p),re=Math.sqrt(1-gamma)*x/2,im=-Math.sqrt(1-gamma)*y/2;
    return {q,re,im,purity:q*q+(1-q)**2+2*(re*re+im*im)};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={born,observe,evolve,followRotation,uncertainty,composite,damping};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const fmt=v=>Math.abs(v)<1e-10?"0.0000":v.toFixed(4);
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const pfield=v=>range("p","P(0)",0,1,.01,v);
    const phifield=v=>range("phi","φ (°)",0,360,1,v);
    const bars=labels=>'<div class="qip-bars" dir="ltr">'+labels.map((v,i)=>'<div class="qip-bar-row"><span>'+v+'</span><div class="qip-track"><div data-bar="'+i+'"></div></div><strong data-value="'+i+'"></strong></div>').join("")+'</div>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const show=(h,p)=>p.forEach((v,i)=>{const a=Math.max(0,Math.min(1,v));h.querySelector('[data-bar="'+i+'"]').style.width=(100*a)+"%";h.querySelector('[data-value="'+i+'"]').textContent=(100*a).toFixed(1)+"%";});
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;
      h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    setup("qm-born",pfield(.3)+phifield(90)+select("out",t("Condition on","شرط بر خروجی"),[0,1],1),bars(["P(0)","P(1)"]),{p:.3,phi:90,out:1},h=>{
      const r=born(num(h,"p"),num(h,"phi"),num(h,"out"));show(h,r.p);
      return ["ψ = ("+fmt(Math.sqrt(num(h,"p")))+", "+fmt(Math.sqrt(1-num(h,"p"))*Math.cos(rad(num(h,"phi"))))+" + ("+fmt(Math.sqrt(1-num(h,"p"))*Math.sin(rad(num(h,"phi"))))+")i)\nP(outcome) = "+fmt(r.probability)+"\nConditional state (up to global phase): "+(r.conditional===null?"undefined":"|"+r.conditional+"⟩"),r.conditional===null?t("A zero-probability event has no normalized conditional state.","رویداد با احتمال صفر حالت شرطی نرمال‌شده ندارد."):t("This is conditional projection, not control of a random outcome.","این تصویرگری شرطی است، نه کنترل خروجی تصادفی.")];
    });
    setup("qm-observe",pfield(.5)+phifield(90)+select("axis",t("Observable","مشاهده‌پذیر"),["X","Y","Z"],"Y"),bars(["P(+1)","P(−1)"]),{p:.5,phi:90,axis:"Y"},h=>{
      const axis=get(h,"axis").value,r=observe(num(h,"p"),num(h,"phi"),axis);show(h,[r.plus,1-r.plus]);
      return ["⟨"+axis+"⟩ = "+fmt(r.mean)+"\nVariance = "+fmt(r.variance),t("The mean need not be an individual measurement result; the Pauli outcomes are ±1.","امید ریاضی الزاماً خروجی منفرد نیست؛ خروجی پائولی ±۱ است.")];
    });
    const plot='<svg class="qip-plot" viewBox="0 0 310 160" role="img" aria-label="'+t("Population versus time","جمعیت بر حسب زمان")+'"><path d="M32 15V130H294 M32 72.5H294" stroke="currentColor" opacity=".35" fill="none"/><path data-curve stroke="#168a98" stroke-width="2.4" fill="none"/><circle data-dot r="4" fill="#168a98" stroke="currentColor"/><g fill="currentColor" font-size="11"><text x="8" y="19">1</text><text x="8" y="134">0</text><text x="32" y="145">0</text><text x="294" y="145" text-anchor="end">6.3</text><text x="163" y="157" text-anchor="middle">t</text><text x="36" y="11">P(1)</text></g></svg>';
    setup("qm-evolve",range("omega","ω (rad / time)",0,4,.1,2)+range("time","t",0,6.3,.01,.79)+select("extra",t("Second X rotation (°)","چرخش دوم حول X (درجه)"),[-90,0,90],0),plot+bars(["P(0)","P(1)","P₂(1)"]),{omega:2,time:.79,extra:0},h=>{
      const w=num(h,"omega"),time=num(h,"time"),r=evolve(w,time),x=v=>32+262*v/6.3,y=v=>130-115*v;
      h.querySelector("[data-curve]").setAttribute("d",Array.from({length:127},(_,i)=>(i?"L":"M")+x(i*.05)+" "+y(evolve(w,Math.min(6.3,i*.05)).p)).join(" "));
      h.querySelector("[data-dot]").setAttribute("cx",x(time));h.querySelector("[data-dot]").setAttribute("cy",y(r.p));const after=followRotation(r.theta,num(h,"extra"));show(h,[1-r.p,r.p,after]);
      return ["ωt = "+fmt(r.theta)+" rad\nψ = ("+fmt(r.c)+", −i·"+fmt(r.s)+")\nP(1) = "+fmt(r.p)+"\nAfter second rotation P(1) = "+fmt(after),t("The curve shows the first evolution. P₂(1) is the probability after both rotations. The second rotation acts on its unmeasured output; there is no intervening readout.","منحنی تحول اول را نشان می‌دهد. P₂(1) احتمال پس از هر دو چرخش است. چرخش دوم روی حالت اندازه‌گیری‌نشده عمل می‌کند؛ میان آن دو خوانش انجام نمی‌شود.")];
    });
    setup("qm-uncertainty",pfield(.5)+phifield(0),bars(["ΔYΔZ","Bound"]),{p:.5,phi:0},h=>{
      const r=uncertainty(num(h,"p"),num(h,"phi"));show(h,[r.product,r.lower]);
      return ["ΔY ΔZ = "+fmt(r.product)+"\n|⟨X⟩| = "+fmt(r.lower),t("A zero lower bound does not imply [Y,Z]=0. Both quantities depend on the input state.","کران صفر به معنای صفر بودن جابه‌جاگر نیست. هر دو کمیت به حالت ورودی وابسته‌اند.")];
    });
    setup("qm-composite",pfield(.5),bars(["Tr(ρ²)","Tr(ρA²)"]),{p:.5},h=>{
      const r=composite(num(h,"p"));show(h,[r.globalPurity,r.localPurity]);
      return ["ρA = diag("+r.local.map(fmt).join(", ")+")\nGlobal purity = 1.0000\nLocal purity = "+fmt(r.localPurity),t("For √p|00⟩+√(1−p)|11⟩ the joint state is pure, even when its marginal is mixed.","برای این خانواده حالت، سیستم مشترک خالص است حتی اگر زیرسیستم مختلط باشد.")];
    });
    setup("qm-damping",range("gamma","γ",0,1,.01,.25)+pfield(0)+phifield(0),bars(["P(0)","P(1)"]),{gamma:.25,p:0,phi:0},h=>{
      const r=damping(num(h,"gamma"),num(h,"p"),num(h,"phi"));show(h,[r.q,1-r.q]);
      return ["ρ00 = "+fmt(r.q)+"\nρ11 = "+fmt(1-r.q)+"\nρ01 = "+fmt(r.re)+" + ("+fmt(r.im)+")i\nPurity = "+fmt(r.purity),t("Amplitude damping transfers excited population to ground and attenuates coherence. It is an ideal channel model, not hardware data.","میرایی دامنه جمعیت برانگیخته را به پایه منتقل و همدوسی را کم می‌کند. این مدل کانال است، نه داده سخت‌افزار.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
