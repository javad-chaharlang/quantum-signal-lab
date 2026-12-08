/* Chapter 10: exact low-dimensional quantum information models. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const rad=x=>x*Math.PI/180;
  const entropy=p=>p<=0||p>=1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p);
  function purity(r){bound(r,0,1);return {p:[(1+r)/2,(1-r)/2],purity:(1+r*r)/2,x:r};}
  function mutual(p,coherent){bound(p,0,1);if(typeof coherent!=="boolean")throw new RangeError("state");const h=entropy(p);return {local:h,joint:coherent?0:h,mutual:coherent?2*h:h};}
  function entropies(r,theta){bound(r,0,1);bound(theta,0,180);return {vn:entropy((1+r)/2),shannon:entropy((1+r*Math.cos(rad(theta)))/2)};}
  function distance(theta){bound(theta,0,180);const c=Math.cos(rad(theta)/2),d=Math.sin(rad(theta)/2);return {f:c*c,d,success:(1+d)/2};}
  function discriminate(theta,axis){bound(theta,0,180);bound(axis,-180,180);const a=rad(axis),t=rad(theta);const p0=(1+Math.cos(a))/2,p1=(1+Math.cos(t-a))/2;return {success:(p0+1-p1)/2,optimal:distance(theta).success};}
  function damping(gamma){bound(gamma,0,1);return {p:[gamma,1-gamma],choi:[2-gamma,gamma,0,0],purity:gamma*gamma+(1-gamma)**2};}
  function holevo(theta,p){bound(theta,0,180);bound(p,0,1);const d=distance(theta).d;const length=Math.sqrt(Math.max(0,1-4*p*(1-p)*d*d));return {eigen:[(1+length)/2,(1-length)/2],chi:entropy((1+length)/2),labelEntropy:entropy(p)};}
  function chsh(v,angle){bound(v,0,1);bound(angle,0,90);const a=rad(angle);return {value:2*(Math.cos(a)+v*Math.sin(a)),coherence:v/2};}
  if(typeof module!=="undefined"&&module.exports){module.exports={purity,mutual,entropies,distance,discriminate,damping,holevo,chsh};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e,fmt=x=>Math.abs(x)<1e-10?"0.0000":x.toFixed(4);
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option value="'+v+'"'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const bars='<div data-probabilities dir="ltr"></div>';
    function show(h,p,labels,max=1){h.querySelector("[data-probabilities]").innerHTML='<div class="qip-bars">'+p.map((v,j)=>'<div class="qip-bar-row"><span>'+labels[j]+'</span><div class="qip-track"><div style="width:'+100*Math.max(0,Math.min(1,v/max))+'%"></div></div><strong>'+fmt(v)+'</strong></div>').join("")+'</div>';}
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    const theta=v=>range("theta","θ (°)",0,180,1,v);
    setup("qi-purity",range("r","r",0,1,.01,1),bars,{r:1},h=>{const r=num(h,"r"),a=purity(r);show(h,[a.purity,a.p[0],.5],["Purity","P(X+)","P(Z+)"]);return ["ρ = ½ [[1, "+fmt(r)+"], ["+fmt(r)+", 1]]\nPurity = "+fmt(a.purity)+"\nSpectrum = "+a.p.map(fmt).join(", "),t("This family interpolates between |+⟩ and I/2. Z probabilities are unchanged.","این خانواده میان plus و I/2 تغییر می‌کند؛ احتمال Z ثابت است.")];});
    setup("qi-mutual",range("p","p",0,1,.01,.5)+select("mode",t("Coherent (1) / mixture (0)","همدوس (۱) / مخلوط (۰)"),[1,0],1),bars,{p:.5,mode:1},h=>{const a=mutual(num(h,"p"),!!num(h,"mode"));show(h,[a.local,a.joint,a.mutual],["S(A)","S(AB)","I(A:B)"],2);return ["S(A) = S(B) = "+fmt(a.local)+" bit\nS(AB) = "+fmt(a.joint)+" bit\nI(A:B) = "+fmt(a.mutual)+" bit",t("The two families share local states but differ in joint entropy.","دو خانواده حالت‌های محلی یکسان اما آنتروپی مشترک متفاوت دارند.")];});
    setup("qi-entropy",range("r","r",0,1,.01,1)+theta(90),bars,{r:1,theta:90},h=>{const a=entropies(num(h,"r"),num(h,"theta"));show(h,[a.vn,a.shannon],["S(ρ)","H(Z)"]);return ["von Neumann S = "+fmt(a.vn)+" bit\nZ outcome H = "+fmt(a.shannon)+" bit",t("The spectrum is fixed by r, while rotating the Bloch vector changes the Z distribution.","طیف با r تعیین می‌شود ولی چرخش بردار بلاخ توزیع Z را تغییر می‌دهد.")];});
    setup("qi-distance",theta(90),bars,{theta:90},h=>{const a=distance(num(h,"theta"));show(h,[a.f,a.d],["F","D"]);return ["Squared F = "+fmt(a.f)+"\nTrace D = "+fmt(a.d)+"\nD² + F = "+fmt(a.d*a.d+a.f),t("For these pure states only, D = sqrt(1−F).","فقط برای این جفت حالت خالص، D برابر ریشه 1−F است.")];});
    setup("qi-helstrom",theta(90)+range("axis",t("Measurement axis β (°)","محور اندازه‌گیری β (درجه)"),-180,180,1,-45),bars,{theta:90,axis:-45},h=>{const a=discriminate(num(h,"theta"),num(h,"axis"));show(h,[a.success,a.optimal],["Actual","Optimal"]);return ["P(success) = "+fmt(a.success)+"\nHelstrom bound = "+fmt(a.optimal),t("Equal priors, one copy, projective axis in the XZ plane; + guesses state zero.","پیشین برابر، تک‌نسخه و محور تصویرگری در صفحه XZ؛ خروجی مثبت حدس حالت صفر است.")];});
    setup("qi-channel",range("gamma","γ",0,1,.01,.3),bars,{gamma:.3},h=>{const a=damping(num(h,"gamma"));show(h,a.p,["P(0)","P(1)"]);return ["Output diagonal = "+a.p.map(fmt).join(", ")+"\nChoi eigenvalues = "+a.choi.map(fmt).join(", ")+"\nChoi trace = 2\nPurity = "+fmt(a.purity),t("Amplitude damping is CPTP for this range. The Choi operator is unnormalized.","میرایی دامنه در این بازه CPTP است؛ عملگر چوی نانرمال است.")];});
    setup("qi-holevo",theta(90)+range("p",t("Prior of zero","پیشین صفر"),0,1,.01,.5),bars,{theta:90,p:.5},h=>{const a=holevo(num(h,"theta"),num(h,"p"));show(h,[a.chi,a.labelEntropy],["χ","H(label)"]);return ["Average spectrum = "+a.eigen.map(fmt).join(", ")+"\nχ = "+fmt(a.chi)+" bit\nH(label) = "+fmt(a.labelEntropy)+" bit",t("Holevo is an upper bound, not a promised single-copy decoding rate.","هولوو کران بالاست، نه نرخ تضمین‌شده رمزگشایی تک‌نسخه.")];});
    setup("qi-chsh",range("v",t("Coherence v","همدوسی v"),0,1,.01,1)+range("angle","β (°)",0,90,1,45),bars,{v:1,angle:45},h=>{const a=chsh(num(h,"v"),num(h,"angle"));show(h,[a.value,2,2*Math.SQRT2],["CHSH","Local","Q max"],2*Math.SQRT2);return ["CHSH = "+fmt(a.value)+"\nρ[00,11] = "+fmt(a.coherence)+"\nLocal bound = 2.0000",a.value>2+1e-10?t("Analytical violation for this state and settings; no physical Bell test.","نقض تحلیلی برای این حالت و تنظیمات؛ آزمون بل فیزیکی نیست."):t("These settings do not violate CHSH; this alone does not establish separability.","این تنظیمات CHSH را نقض نمی‌کنند؛ این به تنهایی جدایی‌پذیری را اثبات نمی‌کند.")];});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
