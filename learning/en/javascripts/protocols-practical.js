/* Chapter 11: ideal protocol models with explicit resources and conditioning. */
(function(){
  "use strict";
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  const bit=x=>{if(![0,1].includes(x))throw new RangeError("bit");return x;};
  const rad=x=>x*Math.PI/180;
  const fmt=x=>Math.abs(x)<1e-10?"0.0000":x.toFixed(4);
  function input(theta,phi){bound(theta,0,180);bound(phi,0,360);const a=rad(theta)/2,b=rad(phi);return [[Math.cos(a),0],[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b)]];}
  function pauli(v,x,z){bit(x);bit(z);let w=v.map(a=>a.slice());if(z)w[1]=w[1].map(a=>-a);if(x)w.reverse();return w;}
  function overlap(a,b){let re=0,im=0;for(let i=0;i<a.length;i++){re+=a[i][0]*b[i][0]+a[i][1]*b[i][1];im+=a[i][0]*b[i][1]-a[i][1]*b[i][0];}return Math.min(1,Math.max(0,re*re+im*im));}
  function teleport(theta,phi,m0,m1,correct){
    bit(m0);bit(m1);if(typeof correct!=="boolean")throw new RangeError("correction");
    const a=input(theta,phi),before=pauli(a,m1,m0);let after=before;
    if(correct){after=pauli(after,m1,0);after=pauli(after,0,m0);}
    return {input:a,before,after,prob:.25,f:overlap(a,after)};
  }
  function average(theta,phi,received){
    if(typeof received!=="boolean")throw new RangeError("received");
    const a=input(theta,phi);let rho=[[.5,0],[0,.5]],imag=0;
    if(received){rho=[[a[0][0]**2,a[0][0]*a[1][0]],[a[0][0]*a[1][0],a[1][0]**2+a[1][1]**2]];imag=-a[0][0]*a[1][1];}
    return {rho,imag,f:received?1:.5,purity:received?1:.5};
  }
  function dense(a,b){bit(a);bit(b);const v=[0,0,0,0];v[b]=Math.SQRT1_2;v[3-b]=(a?-1:1)*Math.SQRT1_2;
    // Alice operates on q0: Z applied after X also changes the first sign when b=1.
    if(a&&b)for(let i=0;i<4;i++)v[i]=-v[i];
    // Decode using CX(0,1) followed by H(0), not a hard-coded message lookup.
    const cx=Array(4).fill(0);v.forEach((value,i)=>{cx[i&1?i^2:i]=value;});
    const decoded=Array(4).fill(0);
    for(let i=0;i<4;i+=2){decoded[i]=(cx[i]+cx[i+1])*Math.SQRT1_2;decoded[i+1]=(cx[i]-cx[i+1])*Math.SQRT1_2;}
    const p=decoded.map(value=>value*value);
    return {v,decoded,p,index:p.indexOf(Math.max(...p))};
  }
  function swapping(m1,m2,correct){bit(m1);bit(m2);if(typeof correct!=="boolean")throw new RangeError("correction");
    let v=[0,0,0,0];v[2*m2]=Math.SQRT1_2;v[3-2*m2]=(m1?-1:1)*Math.SQRT1_2;
    // Endpoint display order |q3 q0>; correct q3 with X then Z.
    if(correct){if(m2)v=v.map((_,i)=>v[i^2]);if(m1)v=v.map((value,i)=>i&2?-value:value);}
    return {v,prob:.25,correction:(m2?"X":"")+(m1?"Z":"")||"I"};
  }
  function swap(theta,r){bound(theta,0,180);bound(r,0,1);const o=(1+r*Math.cos(rad(theta)))/2;return {overlap:o,p0:(1+o)/2};}
  function hadamard(phi,imag){bound(phi,0,360);if(typeof imag!=="boolean")throw new RangeError("component");const value=imag?Math.sin(rad(phi)):Math.cos(rad(phi));return {value,p0:(1+value)/2};}
  function bb84(f){bound(f,0,1);return {sift:.5,qber:f/4,wrongBasis:f/2};}
  function e91(v,angle){bound(v,0,1);bound(angle,0,90);const a=rad(angle),c=Math.cos(a),s=Math.sin(a)*v;return {e:[c,c,s,-s],chsh:2*(c+s),matchingZ:1};}
  if(typeof module!=="undefined"&&module.exports){module.exports={teleport,average,dense,swapping,swap,hadamard,bb84,e91};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option value="'+v+'"'+(String(v)===String(def)?' selected':'')+'>'+v+'</option>').join("")+'</select></label>';
    const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const angles=range("theta","θ (°)",0,180,1,60)+range("phi","φ (°)",0,360,1,90);
    const toggle=(n,label,def)=>select(n,label,[0,1],def);
    const bars='<div data-probabilities dir="ltr"></div>';
    function show(h,p,labels){h.querySelector("[data-probabilities]").innerHTML='<div class="qip-bars">'+p.map((v,j)=>'<div class="qip-bar-row"><span>'+labels[j]+'</span><div class="qip-track"><div style="width:'+100*Math.max(0,Math.min(1,v))+'%"></div></div><strong>'+(100*v).toFixed(1)+'%</strong></div>').join("")+'</div>';}
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    const ket=v=>v.map(([a,b],j)=>"a"+j+" = "+fmt(a)+" + ("+fmt(b)+")i").join("\n");
    setup("qp-average",angles+toggle("received",t("Classical bits received and corrected","بیت‌های کلاسیک دریافت و تصحیح شده"),0),bars,{theta:60,phi:90,received:0},h=>{const r=average(num(h,"theta"),num(h,"phi"),!!num(h,"received"));show(h,[r.rho[0][0],r.rho[1][1]],["P(0)","P(1)"]);return ["Bob ρ00 = "+fmt(r.rho[0][0])+"\nBob ρ11 = "+fmt(r.rho[1][1])+"\nρ01 = "+fmt(r.rho[0][1])+" + ("+fmt(r.imag)+")i\nPurity = "+fmt(r.purity)+"\nF = "+fmt(r.f),t("Ignoring both measurement bits gives I/2; receiving them and correcting recovers the input. One ebit and two classical bits are consumed.","صرف‌نظر از دو بیت اندازه‌گیری I/2 می‌دهد؛ دریافت و تصحیح حالت ورودی را بازیابی می‌کند. یک ابیت و دو بیت کلاسیک مصرف می‌شود.")];});
    setup("qp-branch",angles+toggle("m0","m0",1)+toggle("m1","m1",1)+toggle("correct",t("Apply correction","اعمال تصحیح"),0),bars,{theta:60,phi:90,m0:1,m1:1,correct:0},h=>{const m0=num(h,"m0"),m1=num(h,"m1"),r=teleport(num(h,"theta"),num(h,"phi"),m0,m1,!!num(h,"correct"));show(h,[r.f],["F"]);return ["Input:\n"+ket(r.input)+"\nBob:\n"+ket(r.after)+"\nBranch probability = 0.2500\nCorrection: "+((m1?"X":"")+(m0?"Z":"")||"I")+"\nF = "+fmt(r.f),t("Branch selection is conditional analysis, not a way to force an outcome.","انتخاب شاخه تحلیل شرطی است، نه تحمیل خروجی.")];});
    setup("qp-dense",toggle("a","Phase bit a",1)+toggle("b","Flip bit b",1),bars,{a:1,b:1},h=>{const r=dense(num(h,"a"),num(h,"b"));show(h,r.p,["00","01","10","11"]);return ["Encoded amplitudes = ["+r.v.map(fmt).join(", ")+"]\nDecoded index = "+r.index+"\nResources: 1 ebit + 1 transmitted qubit",t("Displayed readout is |b a⟩ in Qiskit ordering.","خوانش نمایشی در ترتیب Qiskit برابر |b a⟩ است.")];});
    setup("qp-swapping",toggle("m1","m1",1)+toggle("m2","m2",1)+toggle("correct",t("Apply correction","اعمال تصحیح"),0),bars,{m1:1,m2:1,correct:0},h=>{const r=swapping(num(h,"m1"),num(h,"m2"),!!num(h,"correct"));show(h,r.v.map(v=>v*v),["00","01","10","11"]);return ["Endpoint amplitudes (up to global phase) = ["+r.v.map(fmt).join(", ")+"]\nBranch probability = 0.2500\nCorrection: "+r.correction,t("Conditioned endpoints are entangled; without the classical middle result their averaged state is I/4.","دو انتها در شاخه شرطی درهم‌تنیده‌اند؛ بدون نتیجه کلاسیک میانی حالت میانگین I/4 است.")];});
    setup("qp-swap",range("theta","θ (°)",0,180,1,90)+range("r",t("Second state Bloch length","طول بلاخ حالت دوم"),0,1,.01,1),bars,{theta:90,r:1},h=>{const r=swap(num(h,"theta"),num(h,"r"));show(h,[r.p0,1-r.p0],["P(0)","P(1)"]);return ["Tr(ρσ) = "+fmt(r.overlap)+"\nAncilla P(0) = "+fmt(r.p0),t("First state is |0⟩; second has chosen Bloch length and polar angle. For this pure first state overlap equals squared fidelity; arbitrary mixed-state pairs do not have that equality.","حالت اول صفر خالص و حالت دوم دارای طول بلاخ و زاویه قطبی انتخابی است. برای این حالت اول خالص، هم‌پوشانی برابر وفاداری مربعی است؛ برای دو حالت مختلط دلخواه چنین نیست.")];});
    setup("qp-hadamard",range("phi","φ (°)",0,360,1,90)+toggle("imag",t("Imaginary component","مؤلفه موهومی"),1),bars,{phi:90,imag:1},h=>{const r=hadamard(num(h,"phi"),!!num(h,"imag"));show(h,[r.p0,1-r.p0],["P(0)","P(1)"]);return ["2P(0) − 1 = "+fmt(r.value)+"\nReadout: "+(num(h,"imag")?"S† → H":"H"),t("The target is |1⟩ and U is a phase gate. Controlled-U access is assumed.","هدف حالت یک و U گیت فاز است؛ دسترسی به controlled-U فرض شده است.")];});
    setup("qp-bb84",range("f",t("Intercept fraction f","کسر رهگیری f"),0,1,.01,1),bars,{f:1},h=>{const r=bb84(num(h,"f"));show(h,[r.sift,r.qber],["Sifted","QBER"]);return ["Expected sift fraction = "+fmt(r.sift)+"\nExpected sifted QBER = "+fmt(r.qber),t("Expected values only: ideal random-basis intercept-resend on fraction f, no other noise. This is not a secure key rate or security proof.","فقط امید ریاضی: رهگیری-ارسال مجدد با پایه تصادفی روی کسر f و بدون نویز دیگر. نرخ کلید امن یا اثبات امنیت نیست.")];});
    setup("qp-e91",range("v",t("Coherence v","همدوسی v"),0,1,.01,1)+range("angle","β (°)",0,90,1,45),bars,{v:1,angle:45},h=>{const r=e91(num(h,"v"),num(h,"angle"));show(h,[r.matchingZ,r.chsh/(2*Math.SQRT2)],["ZZ agree","S/Qmax"]);return ["E = ["+r.e.map(fmt).join(", ")+"]\nCHSH = "+fmt(r.chsh)+"\nP(equal Z) = 1.0000",t("This uses the dephased Bell family from Chapter 10; perfect matching Z correlations alone do not prove security.","این مدل خانواده بل واهمدوس فصل ۱۰ است؛ همبستگی کامل Z به تنهایی امنیت را اثبات نمی‌کند.")];});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
