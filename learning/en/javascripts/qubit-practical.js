/* Chapter 04: exact qubit, qudit and intensity models. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const rad=x=>x*Math.PI/180;
  function state(theta,phi,r=1){
    bound(theta,0,180);bound(phi,0,360);bound(r,0,1);
    const t=rad(theta),f=rad(phi);
    const x=r*Math.sin(t)*Math.cos(f),y=r*Math.sin(t)*Math.sin(f),z=r*Math.cos(t);
    return {a:Math.cos(t/2),br:Math.sin(t/2)*Math.cos(f),bi:Math.sin(t/2)*Math.sin(f),x,y,z,p:[x,y,z].map(v=>(1+v)/2),purity:(1+r*r)/2};
  }
  function phase(relative,global){
    bound(global,0,360);
    const s=state(90,relative),g=rad(global),f=rad(relative);
    return {amplitudes:[Math.cos(g),Math.sin(g),Math.cos(g+f),Math.sin(g+f)].map(x=>x/Math.SQRT2),pX:s.p[0],pZ:s.p[2]};
  }
  function measurement(theta,phi,axis){
    const i=["X","Y","Z"].indexOf(axis);if(i<0)throw new RangeError("axis");
    const s=state(theta,phi);return [s.p[i],1-s.p[i]];
  }
  function qudit(d,k){
    if(![2,3,4,5].includes(d)||!Number.isInteger(k)||k<0||k>=d)throw new RangeError("dimension");
    return Array.from({length:d},(_,j)=>[Math.cos(2*Math.PI*j*k/d)/Math.sqrt(d),Math.sin(2*Math.PI*j*k/d)/Math.sqrt(d)]);
  }
  function intensity(value,max){
    if(![15,31,255].includes(max)||!Number.isInteger(value)||value<0||value>max)throw new RangeError("intensity");
    const a=Math.PI*value/(2*max),p=Math.sin(a)**2;
    return {angle:2*a,p,reconstructed:2*max*Math.atan2(Math.sin(a),Math.cos(a))/Math.PI};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={state,phase,measurement,qudit,intensity};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const fmt=v=>Math.abs(v)<1e-10?"0.0000":v.toFixed(4);
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const angles=(theta,phi)=>range("theta","θ (°)",0,180,1,theta)+range("phi","φ (°)",0,360,1,phi);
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
    const prob=bars(["P(0)","P(1)"]);
    setup("qb-state",angles(60,90),bars(["P(Z=0)","P(Z=1)","P(X+)"]),{theta:60,phi:90},h=>{
      const s=state(num(h,"theta"),num(h,"phi"));show(h,[s.p[2],1-s.p[2],s.p[0]]);
      return ["a = "+fmt(s.a)+"\nb = "+fmt(s.br)+" + ("+fmt(s.bi)+")i\nNorm² = "+fmt(s.a*s.a+s.br*s.br+s.bi*s.bi),t("RY sets polar angle; P sets relative phase. Z probabilities depend on θ, not φ. The X result is read on a separate copy.","RY زاویه قطبی و P فاز نسبی را تعیین می‌کند؛ احتمال Z فقط به θ وابسته است. خوانش X روی نسخه‌ای جداگانه انجام می‌شود.")];
    });
    setup("qb-phase",range("relative",t("Relative phase φ","فاز نسبی φ"),0,360,1,0)+range("global",t("Global phase γ","فاز کلی γ"),0,360,1,0),bars(["P(X+)","P(Z+)"]),{relative:0,global:0},h=>{
      const s=phase(num(h,"relative"),num(h,"global"));show(h,[s.pX,s.pZ]);
      return ["a = "+fmt(s.amplitudes[0])+" + ("+fmt(s.amplitudes[1])+")i\nb = "+fmt(s.amplitudes[2])+" + ("+fmt(s.amplitudes[3])+")i",t("Global phase changes amplitudes together but not probabilities. Relative phase changes X statistics.","فاز کلی هر دو دامنه را تغییر می‌دهد ولی احتمال‌ها ثابت‌اند. فاز نسبی آمار X را تغییر می‌دهد.")];
    });
    const sphere='<svg class="qip-plot" viewBox="0 0 280 240" role="img" aria-label="'+t("Orthographic Bloch sphere projection","تصویر قائم کره بلاخ")+'"><defs><radialGradient id="qb-glow"><stop stop-color="#168a98" stop-opacity=".05"/><stop offset="1" stop-color="#168a98" stop-opacity=".16"/></radialGradient></defs><circle cx="140" cy="120" r="87" fill="url(#qb-glow)" stroke="#168a98" stroke-width="1.5"/><path data-equator fill="none" stroke="currentColor" opacity=".3" stroke-dasharray="4 3"/><path data-meridian fill="none" stroke="currentColor" opacity=".22"/><g stroke="currentColor" opacity=".6"><path data-axis-x/><path data-axis-y/><path data-axis-z/></g><g font-size="12" fill="currentColor"><text data-label-x>X</text><text data-label-y>Y</text><text data-label-z>Z</text></g><path data-vector stroke="#168a98" stroke-width="3"/><circle data-dot r="4.5" fill="#168a98" stroke="currentColor"/></svg>';
    setup("qb-bloch",angles(60,45),sphere+bars(["P(X+)","P(Y+)","P(Z+)"]),{theta:60,phi:45},h=>{
      const s=state(num(h,"theta"),num(h,"phi"));
      // Orthonormal screen basis for a view direction tilted toward y and z.
      const a=Math.PI/5,b=Math.PI/8;
      const project=(x,y,z,scale=87)=>[140+scale*(Math.cos(a)*x+Math.sin(a)*y),120-scale*(-Math.sin(b)*Math.sin(a)*x+Math.sin(b)*Math.cos(a)*y+Math.cos(b)*z)];
      const [x,y]=project(s.x,s.y,s.z);
      for(const [name,v] of [["x",[1,0,0]],["y",[0,1,0]],["z",[0,0,1]]]){
        const end=project(...v,103),start=project(...v.map(q=>-q),103),label=project(...v,114);
        h.querySelector("[data-axis-"+name+"]").setAttribute("d","M"+start.join(" ")+"L"+end.join(" "));
        const l=h.querySelector("[data-label-"+name+"]");
        l.setAttribute("x",label[0]);l.setAttribute("y",label[1]);
      }
      for(const [key,vec] of [["equator",v=>[Math.cos(v),Math.sin(v),0]],["meridian",v=>[Math.cos(v),0,Math.sin(v)]]]){
        h.querySelector("[data-"+key+"]").setAttribute("d",Array.from({length:73},(_,i)=>(i?"L":"M")+project(...vec(i*Math.PI/36)).join(" ")).join(" "));
      }
      h.querySelector("[data-vector]").setAttribute("d","M140 120L"+x+" "+y);
      h.querySelector("[data-dot]").setAttribute("cx",x);h.querySelector("[data-dot]").setAttribute("cy",y);show(h,s.p);
      return ["r = ("+[s.x,s.y,s.z].map(fmt).join(", ")+")\n|r| = 1.0000",t("The diagram is a 2D projection; numeric coordinates give the exact 3D vector.","شکل تصویر دوبعدی است؛ مختصات عددی بردار دقیق سه‌بعدی را نشان می‌دهند.")];
    });
    setup("qb-basis",angles(90,90)+select("axis",t("Measurement basis","پایه اندازه‌گیری"),["X","Y","Z"],"Y"),bars(["P(+1)","P(−1)"]),{theta:90,phi:90,axis:"Y"},h=>{
      const axis=get(h,"axis").value,p=measurement(num(h,"theta"),num(h,"phi"),axis);show(h,p);
      return ["Basis = "+axis+"\nReadout rotation: "+({X:"H",Y:"S† → H",Z:"I"}[axis])+"\n⟨"+axis+"⟩ = "+fmt(p[0]-p[1]),t("Measure independently prepared copies when changing the basis.","با تغییر پایه، نسخه‌های مستقل آماده‌شده را اندازه بگیرید.")];
    });
    setup("qb-mixed",range("r",t("Bloch length r","طول بردار بلاخ r"),0,1,.01,1),bars(["Purity","P(X+)","P(Z+)"]),{r:1},h=>{
      const r=num(h,"r"),s=state(90,0,r);show(h,[s.purity,s.p[0],s.p[2]]);
      return ["ρ = ½ [[1, "+fmt(r)+"], ["+fmt(r)+", 1]]\nPurity = "+fmt(s.purity),t("Compare X and Z on separate copies. The diagonal stays at ½; varying r changes the off-diagonal entry r/2 and moves P(X+) from 50% to 100%.","خوانش‌های X و Z را روی نسخه‌های جدا مقایسه کنید. قطر ماتریس روی ½ می‌ماند؛ تغییر r درایهٔ خارج از قطر r/2 و احتمال مثبت X را از ۵۰٪ تا ۱۰۰٪ تغییر می‌دهد.")];
    });
    setup("qb-qudit",select("d",t("Dimension d","بعد d"),[2,3,4,5],3)+range("k","k",0,2,1,0),'<div data-qudit dir="ltr"></div>',{d:3,k:0},h=>{
      const d=num(h,"d"),kEl=get(h,"k");kEl.max=d-1;if(Number(kEl.value)>=d)kEl.value=d-1;
      const k=num(h,"k"),v=qudit(d,k);
      h.querySelector("[data-qudit]").innerHTML=bars(v.map((_,j)=>"|"+j+"⟩"));show(h,v.map(([a,b])=>a*a+b*b));
      return ["d = "+d+" · k = "+k+"\n"+v.map(([a,b],j)=>"a"+j+" = "+fmt(a)+" + ("+fmt(b)+")i").join("\n"),t("A Fourier basis column has uniform probabilities but different phases. A d-level system is not d qubits.","ستون پایه فوریه احتمال‌های یکنواخت ولی فازهای متفاوت دارد. سیستم d سطحی، d کیوبیت نیست.")];
    });
    setup("qb-intensity",select("max","M",[15,31,255],15)+range("value","I",0,15,1,5),'<div data-gray style="width:3rem;height:3rem;margin:.5rem auto;border:1px solid currentColor;border-radius:.3rem"></div>'+prob,{max:15,value:5},h=>{
      const max=num(h,"max"),el=get(h,"value");el.max=max;if(Number(el.value)>max)el.value=max;
      const v=num(h,"value"),s=intensity(v,max),g=Math.round(255*v/max);h.querySelector("[data-gray]").style.background="rgb("+g+","+g+","+g+")";show(h,[1-s.p,s.p]);
      return ["I = "+v+" / "+max+"\nRY angle = "+fmt(s.angle)+" rad\nP(1) = "+fmt(s.p)+"\nReconstructed I = "+fmt(s.reconstructed),t("Ideal single color-qubit model. The grayscale patch is the classical input, not a measured image.","مدل ایده‌آل تک‌کیوبیت رنگ. مربع خاکستری ورودی کلاسیک است، نه تصویر اندازه‌گیری‌شده.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
