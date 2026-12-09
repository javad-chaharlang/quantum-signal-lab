/* Chapter 05: analytical quantum phenomena, no hardware or shot claims. */
(function () {
  "use strict";
  const bound = (v, lo, hi) => {
    if (!Number.isFinite(v) || v < lo || v > hi) throw new RangeError("parameter");
    return v;
  };
  const rad = v => bound(v, 0, 360) * Math.PI / 180;
  function uniform(n) {
    if (!Number.isInteger(n)) throw new RangeError("qubits");
    bound(n, 1, 4);
    const N = 2 ** n;
    return { N, amplitude: 1 / Math.sqrt(N), p: 1 / N };
  }
  function fringe(phi, eta = 1) {
    const c = bound(eta, 0, 1), p = (1 + c * Math.cos(rad(phi))) / 2;
    return { p, purity: (1 + c * c) / 2, visibility: c, lo: (1-c)/2, hi: (1+c)/2 };
  }
  function correlation(lambda) {
    const c = bound(lambda, 0, 1);
    return { xx: c, zz: 1, purity: (1+c*c)/2, p: [.5,0,0,.5], x: [(1+c)/4,(1-c)/4,(1-c)/4,(1+c)/4] };
  }
  function cloning(theta) {
    const t = bound(theta, 0, 180) * Math.PI / 180;
    const a = Math.cos(t/2), b = Math.sin(t/2);
    return { a, b, p: [a*a,0,0,b*b], desired: [a**4,a*a*b*b,a*a*b*b,b**4], fidelity: (a*a*a+b*b*b)**2 };
  }
  function signalling(theta) {
    const t = bound(theta, 0, 180) * Math.PI / 180;
    const p = Math.cos(t/2)**2;
    return { conditional: [p,1-p], other: [1-p,p], unconditional: [.5,.5] };
  }
  function transfer(theta) {
    const p = Math.sin(bound(theta,0,180)*Math.PI/360)**2;
    return { system: 0, environment: p, joint: [1-p,p,0,0] };
  }
  function kickback(mask) {
    if (!Number.isInteger(mask)) throw new RangeError("mask");
    bound(mask,0,3);
    return { signs: Array.from({length:4},(_,x)=>((x&mask&1)^((x&mask&2)>>1))?-1:1),
      p: Array.from({length:4},(_,x)=>Number(x===mask)) };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {uniform,fringe,correlation,cloning,signalling,transfer,kickback};
    return;
  }
  function start() {
    const t = (e,f) => document.documentElement.lang === "fa" ? f : e;
    const fmt = v => (Math.abs(v)<1e-12?0:v).toFixed(4);
    const range = (n,l,min,max,step,v) => '<label>'+l+'<input type="range" data-field="'+n+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const select = (n,l,values,v) => '<label>'+l+'<select data-field="'+n+'">'+values.map(x=>'<option'+(x===v?' selected':'')+'>'+x+'</option>').join("")+'</select></label>';
    const angle = (n,v) => range(n,n==="phi"?"φ (°)":"θ (°)",0,n==="phi"?360:180,1,v);
    const labels = ["00","01","10","11"];
    const bars = names => '<div class="qip-bars" dir="ltr">'+names.map((name,i)=>'<div class="qip-bar-row"><span>'+name+'</span><div class="qip-track"><div data-bar="'+i+'"></div></div><strong data-value="'+i+'"></strong></div>').join("")+'</div>';
    const tiles=(title,labels,values,format=fmt)=>'<section class="qip-ph-tile"><h4>'+title+'</h4><div class="qip-ph-grid" dir="ltr">'+labels.map((l,i)=>'<div><span>'+l+'</span><strong>'+format(values[i])+'</strong></div>').join("")+'</div></section>';
    const pct=v=>(100*v).toFixed(1)+"%";
    const curve=(phi,eta)=>{
      const points=Array.from({length:73},(_,i)=>[28+i*3.5,102-82*fringe(i*5,eta).p]);
      const x=28+phi*252/360,y=102-82*fringe(phi,eta).p;
      return '<svg class="qip-ph-curve" viewBox="0 0 310 130" role="img" aria-label="'+t("P(0) versus phase","احتمال صفر برحسب فاز")+'"><path d="M28 20V102H280 M28 61H280" stroke="currentColor" opacity=".35" fill="none"/><polyline points="'+points.map(v=>v.join(",")).join(" ")+'" fill="none" stroke="var(--lab-plot-accent)" stroke-width="2.5"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="var(--lab-plot-accent)"/><g fill="currentColor" font-size="11"><text x="8" y="24">1</text><text x="8" y="105">0</text><text x="28" y="119">0°</text><text x="145" y="119">180°</text><text x="265" y="119">360°</text><text x="33" y="13">P(0)</text></g></svg>';
    };
    function setup(id,controls,names,defaults,model) {
      const h = document.getElementById(id);
      if(!h||h.dataset.ready)return;
      h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div><div data-ph-view></div><div data-bars></div><pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      const field=n=>h.querySelector('[data-field="'+n+'"]');
      function refresh(){
        const v=Object.fromEntries(Object.keys(defaults).map(n=>[n,Number(field(n).value)]));
        let m;
        try { m=model(v); } catch(error) {
          if(!(error instanceof RangeError))throw error;
          h.querySelector("[data-bars]").replaceChildren();
          h.querySelector("[data-ph-view]").replaceChildren();
          h.querySelector(".qip-result").textContent="—";
          h.querySelector(".qip-insight").textContent=t("Invalid parameter; reset the experiment.","پارامتر نامعتبر است؛ آزمایش را بازنشانی کنید.");
          return;
        }
        h.querySelector("[data-ph-view]").innerHTML=m.visual||"";
        h.querySelector("[data-bars]").innerHTML=bars(m.names||names);
        m.p.forEach((p,i)=>{
          const val=Math.max(0,Math.min(1,p));
          h.querySelector('[data-bar="'+i+'"]').style.width=100*val+"%";
          h.querySelector('[data-value="'+i+'"]').textContent=(100*val).toFixed(1)+"%";
        });
        h.querySelector(".qip-result").textContent=m.result;
        h.querySelector(".qip-insight").textContent=m.insight;
      }
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>field(n).value=v);refresh();});
      refresh();
    }
    setup("ph-uniform",select("n",t("Qubits","کیوبیت"),[1,2,3,4],3),[],{n:3},({n})=>{
      const u=uniform(n);
      return {visual:tiles(t("Return-to-zero test: second H on every qubit","آزمون بازگشت به صفر: هادامارد دوم روی همه کیوبیت‌ها"),[t("Coherent input","ورودی همدوس"),t("Uniform mixture","مخلوط یکنواخت")],[1,u.p],pct),names:Array.from({length:u.N},(_,i)=>i.toString(2).padStart(n,"0")),p:Array(u.N).fill(u.p),
        result:"N = "+u.N+"\nAmplitude = "+fmt(u.amplitude)+"\nP(address) = "+fmt(u.p),
        insight:t("One measurement returns one address, not the amplitude list.","هر اندازه‌گیری تنها یک آدرس می‌دهد، نه فهرست دامنه‌ها.")};
    });
    setup("ph-interference",angle("phi",60),["P(0)","P(1)"],{phi:60},({phi})=>{
      const f=fringe(phi);
      return {visual:curve(phi,1),p:[f.p,1-f.p],result:"φ = "+phi+"°\nP(0) = "+fmt(f.p),
        insight:t("Exact H–P–H interference; phase changes probabilities.","تداخل دقیق H–P–H؛ فاز احتمال‌ها را تغییر می‌دهد.")};
    });
    setup("ph-correlation",range("lambda",t("Bell coherence λ","همدوسی بل λ"),0,1,.01,1),["P(00)","P(01)","P(10)","P(11)"],{lambda:1},({lambda})=>{
      const c=correlation(lambda);
      return {visual:tiles(t("X-basis outcomes","خروجی‌های پایه X"),["++","+-","-+","--"],c.x,pct),p:c.p,result:"⟨XX⟩ = "+fmt(c.xx)+"\n⟨ZZ⟩ = "+fmt(c.zz)+"\nPurity = "+fmt(c.purity),
        insight:t("This family interpolates between a Bell state and its Z-dephased mixture; Z counts alone cannot distinguish them.","این خانواده میان حالت بل و مخلوط کاهش‌فاز یافته آن است؛ شمارش Z به‌تنهایی آن‌ها را متمایز نمی‌کند.")};
    });
    setup("ph-coherence",angle("phi",180)+range("eta",t("Remaining coherence η","همدوسی باقی‌مانده η"),0,1,.01,.4),["P(0)","P(1)","Purity"],{phi:180,eta:.4},({phi,eta})=>{
      const f=fringe(phi,eta);
      return {visual:curve(phi,eta)+tiles(t("Density matrix after dephasing, before phase gate","ماتریس چگالی پس از کاهش فاز، پیش از گیت فاز"),["ρ₀₀","ρ₀₁","ρ₁₀","ρ₁₁"],[.5,eta/2,eta/2,.5]),p:[f.p,1-f.p,f.purity],result:"Visibility = "+fmt(f.visibility)+"\nPurity = "+fmt(f.purity)+"\nP(0) range = ["+fmt(f.lo)+", "+fmt(f.hi)+"]",
        insight:t("Analytical dephasing channel, not a fitted device T2.","کانال تحلیلی کاهش فاز، نه T2 برازش‌شده دستگاه.")};
    });
    setup("ph-clone",angle("theta",90),labels,{theta:90},({theta})=>{
      const c=cloning(theta);
      return {visual:tiles(t("Desired product: probabilities (actual CNOT below)","حاصل‌ضرب مطلوب: احتمال‌ها (خروجی واقعی CNOT در پایین)"),labels,c.desired,pct),p:c.p,result:"a = "+fmt(c.a)+"\nb = "+fmt(c.b)+"\nFidelity = "+fmt(c.fidelity),
        insight:t("CNOT copies basis inputs but generally entangles superpositions; this real-state family is illustrative.","CNOT ورودی پایه را کپی می‌کند ولی برهم‌نهی را عموماً درهم‌تنیده می‌کند؛ این خانواده حقیقی نمونه آموزشی است.")};
    });
    setup("ph-signal",angle("theta",0),["P(B=0)","P(B=1)","P(B=0|A=0)","P(B=1|A=0)"],{theta:0},({theta})=>{
      const s=signalling(theta);
      return {visual:tiles(t("Bob conditioned on Alice's other outcome","حالت شرطی باب برای نتیجه دیگر آلیس"),["P(B=0|A=1)","P(B=1|A=1)"],s.other,pct),p:[...s.unconditional,...s.conditional],result:"Bob unconditional = [0.5000, 0.5000]\nBob | A=0 = ["+s.conditional.map(fmt).join(", ")+"]",
        insight:t("Alice measures a Bell pair in a rotated real basis. Bob needs Alice's outcome to select the conditional ensemble.","آلیس زوج بل را در پایه حقیقی چرخیده اندازه می‌گیرد؛ باب برای انتخاب مجموعه شرطی به نتیجه آلیس نیاز دارد.")};
    });
    setup("ph-transfer",angle("theta",180),labels,{theta:180},({theta})=>{
      const s=transfer(theta);
      return {visual:tiles(t("After SWAP: subsystem readout","پس از SWAP: خوانش زیرسیستم‌ها"),["P(S=1)","P(E=1)"],[s.system,s.environment],pct),p:s.joint,result:"P(system=1) = "+fmt(s.system)+"\nP(environment=1) = "+fmt(s.environment),
        insight:t("SWAP transfers the state into the blank environment; it does not destroy global information.","SWAP حالت را به محیط خالی منتقل می‌کند؛ اطلاعات کل سیستم حذف نمی‌شود.")};
    });
    setup("ph-kickback",select("mask",t("Parity mask (decimal)","ماسک زوجیت (ده‌دهی)"),[0,1,2,3],3),labels,{mask:3},({mask})=>{
      const k=kickback(mask);
      return {visual:tiles(t("Address signs immediately after oracle","علامت آدرس بلافاصله پس از اوراکل"),labels,k.signs,v=>v>0?"+1":"−1"),p:k.p,result:"Phase signs = ["+k.signs.join(", ")+"]\nAddress = "+mask.toString(2).padStart(2,"0"),
        insight:t("An ideal parity oracle followed by Hadamards identifies the mask, not every truth-table entry.","اوراکل ایده‌آل زوجیت و سپس هادامارد، ماسک را تعیین می‌کند نه همه درایه‌های جدول درستی.")};
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
