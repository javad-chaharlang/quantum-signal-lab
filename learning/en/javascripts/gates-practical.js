/* Chapter 07: small exact gate models; Qiskit ordering |q[n-1]...q0>. */
(function(){
  "use strict";
  const z=()=>[0,0],one=[1,0],q=Math.SQRT1_2;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
  const phase=t=>[Math.cos(t),Math.sin(t)],rad=t=>t*Math.PI/180;
  const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
  function matrix(g,theta=60,phi=45,lambda=-30){
    const t=rad(bound(theta,-360,360)),f=rad(bound(phi,-360,360)),l=rad(bound(lambda,-360,360)),c=Math.cos(t/2),s=Math.sin(t/2);
    const m={I:[one,z(),z(),one],X:[z(),one,one,z()],Y:[z(),[0,-1],[0,1],z()],Z:[one,z(),z(),[-1,0]],
      H:[[q,0],[q,0],[q,0],[-q,0]],S:[one,z(),z(),[0,1]],Sdg:[one,z(),z(),[0,-1]],
      T:[one,z(),z(),phase(Math.PI/4)],Tdg:[one,z(),z(),phase(-Math.PI/4)],
      RX:[[c,0],[0,-s],[0,-s],[c,0]],RY:[[c,0],[-s,0],[s,0],[c,0]],RZ:[phase(-t/2),z(),z(),phase(t/2)],
      P:[one,z(),z(),phase(t)],U:[[c,0],mul([-s,0],phase(l)),mul([s,0],phase(f)),mul([c,0],phase(f+l))]};
    if(!Object.hasOwn(m,g))throw new RangeError("gate");return m[g];
  }
  function input(n,i){
    if(![1,2,3,4].includes(n)||!Number.isInteger(i)||i< -1||i>=2**n)throw new RangeError("input");
    return Array.from({length:2**n},(_,j)=>i===-1?[1/Math.sqrt(2**n),0]:j===i?[1,0]:z());
  }
  function apply(v,m,target,mask=0,pattern=0){
    const out=v.map(x=>x.slice()),bit=1<<target;
    for(let j=0;j<v.length;j++)if(!(j&bit)&&(j&mask)===pattern){
      out[j]=add(mul(m[0],v[j]),mul(m[1],v[j|bit]));
      out[j|bit]=add(mul(m[2],v[j]),mul(m[3],v[j|bit]));
    }return out;
  }
  function permute(v,fn){const out=v.map(z);v.forEach((a,j)=>{const [k,p]=fn(j);out[k]=mul(a,p);});return out;}
  function result(v){return {v,p:v.map(([a,b])=>a*a+b*b)};}
  function xPlus(result){
    const [[ar,ai],[br,bi]]=result.v;
    return ((ar+br)**2+(ai+bi)**2)/2;
  }
  function single(g,i,t,f,l){return result(apply(input(1,i),matrix(g,t,f,l),0));}
  function controlled(g,i,t){return result(apply(input(2,i),matrix(g,t),1,1,1));}
  function exchange(g,i){
    if(!["SWAP","iSWAP"].includes(g))throw new RangeError("gate");
    return result(permute(input(2,i),j=>[j===1?2:j===2?1:j,g==="iSWAP"&&(j===1||j===2)?[0,1]:one]));
  }
  function interaction(g,i,theta){
    if(!["XX","YY","ZZ"].includes(g))throw new RangeError("axis");
    const v=input(2,i),t=rad(bound(theta,-360,360)),c=Math.cos(t/2),s=Math.sin(t/2);
    const av=permute(v,j=>g==="ZZ"?[j,(j===0||j===3)?one:[-1,0]]:[j^3,g==="YY"&&(j===0||j===3)?[-1,0]:one]);
    return result(v.map((a,j)=>add(mul([c,0],a),mul([0,-s],av[j]))));
  }
  function triple(g,i){
    if(!["CCX","CSWAP","CCZ"].includes(g))throw new RangeError("gate");
    return result(permute(input(3,i),j=>[g==="CCX"&&(j&3)===3?j^4:g==="CSWAP"&&(j&1)&&((j>>1)&1)!==((j>>2)&1)?j^6:j,g==="CCZ"&&j===7?[-1,0]:one]));
  }
  function multi(g,i,t,n,pattern){
    if(!["X","RY","P"].includes(g)||![3,4].includes(n)||!Number.isInteger(pattern)||pattern<0||pattern>=2**(n-1))throw new RangeError("controls");
    return result(apply(input(n,i),matrix(g,t),n-1,2**(n-1)-1,pattern));
  }
  function conjugation(g){
    if(!["H","S","T"].includes(g))throw new RangeError("gate");
    return g==="H"?[0,0,1]:g==="S"?[0,1,0]:[q,q,0];
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={matrix,single,xPlus,controlled,exchange,interaction,triple,multi,conjugation};return;}
  function start(){
    const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e;
    const fmt=v=>Math.abs(v)<1e-10?"0.0000":v.toFixed(4);
    const complex=([a,b])=>fmt(a)+" + ("+fmt(b)+")i";
    const select=(n,label,options,def)=>'<label>'+label+'<select data-field="'+n+'">'+options.map(v=>'<option value="'+v+'"'+(String(v)===String(def)?' selected':'')+'>'+(v===-1?'|+…+⟩':v)+'</option>').join("")+'</select></label>';
    const angle=(n,label,v)=>'<label>'+label+' <output class="qip-gt-angle" data-angle="'+n+'">'+v+'°</output><input data-field="'+n+'" type="range" min="-360" max="360" value="'+v+'"></label>';
    const basis=(n,def)=>select("input",t("Basis index (or plus product)","اندیس پایه (یا حالت ضربی plus)"),[-1,...Array.from({length:2**n},(_,j)=>j)],def);
    const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value);
    const gate=(h)=>get(h,"gate").value;
    const theta=h=>num(h,"theta");
    const plot='<div data-gate-view></div><div data-probabilities dir="ltr"></div>';
    function circuit(h,n){
      const g=get(h,"gate")?.value||"X",id=h.id,ys=Array.from({length:n},(_,i)=>22+i*32),last=n-1;
      const box=(y,label)=>'<rect x="101" y="'+(y-12)+'" width="78" height="24" rx="4" fill="var(--lab-surface)" stroke="currentColor"/><text x="140" y="'+(y+4)+'" text-anchor="middle" fill="currentColor">'+label+'</text>';
      const dot=(i,open=false)=>'<circle cx="140" cy="'+ys[i]+'" r="4.5" stroke="currentColor" stroke-width="1.5" fill="'+(open?"var(--lab-surface)":"currentColor")+'"/>';
      const cross=i=>'<path d="M134 '+(ys[i]-6)+'l12 12m0 -12l-12 12" stroke="currentColor" stroke-width="2"/>';
      const link='<path d="M140 '+ys[0]+'V'+ys[last]+'" stroke="currentColor"/>';
      let marks="";
      if(id==="gt-exchange"&&g==="SWAP")marks=link+cross(0)+cross(1);
      else if(id==="gt-triple"&&g==="CSWAP")marks=link+dot(0)+cross(1)+cross(2);
      else if(id==="gt-interaction"||id==="gt-exchange"){
        marks='<rect x="101" y="10" width="78" height="'+(ys[last]+2)+'" rx="4" fill="var(--lab-surface)" stroke="currentColor"/><text x="140" y="'+((ys[0]+ys[last])/2+4)+'" text-anchor="middle" fill="currentColor">'+(id==="gt-interaction"?"R"+g:g)+'</text>';
      }else if(n>1){
        const pattern=id==="gt-open"?num(h,"pattern"):2**last-1;marks=link;
        for(let i=0;i<last;i++)marks+=dot(i,!(pattern&(1<<i)));
        marks+=box(ys[last],g==="CCX"?"X":g==="CCZ"?"Z":g);
      }else marks=box(ys[0],g==="Sdg"?"S†":g==="Tdg"?"T†":g);
      return '<svg class="qip-gt-circuit" viewBox="0 0 280 '+(ys[last]+20)+'" role="img" aria-label="'+t("Selected logical circuit","مدار منطقی انتخاب‌شده")+'"><g font-size="12">'+ys.map((y,i)=>'<text x="8" y="'+(y+4)+'" fill="currentColor">q'+i+'</text><path d="M32 '+y+'H266" stroke="currentColor" opacity=".65"/>').join("")+marks+'</g></svg>';
    }
    const compact=([a,b])=>fmt(a)+(Math.abs(b)<1e-10?"":(b<0?" − ":" + ")+fmt(Math.abs(b))+"i");
    function show(h,r){
      const n=Math.log2(r.v.length),out=h.querySelector("[data-probabilities]");
      const active=r.p.map((p,j)=>({p,j})).filter(x=>x.p>1e-12);
      const before=input(n,num(h,"input")),view=h.querySelector("[data-gate-view]");
      const rows=r.v.map((v,i)=>({v,i})).filter(({v,i})=>[...v,...before[i]].some(x=>Math.abs(x)>1e-12));
      view.innerHTML=circuit(h,n)+'<div class="qip-gt-table" dir="ltr"><table><thead><tr><th>'+t("Basis","پایه")+'</th><th>'+t("Input amplitude","دامنه ورودی")+'</th><th>'+t("Output amplitude","دامنه خروجی")+'</th></tr></thead><tbody>'+rows.map(({v,i})=>'<tr><th>'+i.toString(2).padStart(n,"0")+'</th><td>'+compact(before[i])+'</td><td>'+compact(v)+'</td></tr>').join("")+'</tbody></table><p>'+t("Omitted rows are zero in both states: ","ردیف‌های حذف‌شده در هر دو حالت صفرند: ")+(r.v.length-rows.length)+'</p></div>';
      out.innerHTML='<p class="qip-gt-readout-label">'+t("Z-basis measurement","اندازه‌گیری در پایه Z")+'</p><div class="qip-bars">'+active.map(({p,j})=>'<div class="qip-bar-row"><span>'+j.toString(2).padStart(n,"0")+'</span><div class="qip-track"><div style="width:'+Math.min(100,p*100)+'%"></div></div><strong>'+(100*p).toFixed(1)+'%</strong></div>').join("")+'</div>';
      if(n===1){
        const plus=Math.max(0,Math.min(1,xPlus(r))),v=[plus,1-plus];
        out.innerHTML+='<p class="qip-gt-readout-label">'+t("X-basis prediction (separate preparation)","پیش‌بینی پایه X (آماده‌سازی مستقل)")+'</p><div class="qip-bars" data-x-readout>'+v.map((q,i)=>'<div class="qip-bar-row"><span>'+["+", "−"][i]+'</span><div class="qip-track"><div style="width:'+100*q+'%"></div></div><strong>'+(100*q).toFixed(1)+'%</strong></div>').join("")+'</div>';
      }
      return "Output amplitudes:\n"+active.map(({j})=>"|"+j.toString(2).padStart(n,"0")+"⟩: "+complex(r.v[j])).join("\n")+"\nΣ P = "+fmt(r.p.reduce((a,b)=>a+b,0));
    }
    function setup(id,controls,visual,defaults,compute){
      const h=document.getElementById(id);if(!h||h.dataset.ready)return;
      h.dataset.ready="1";h.classList.add("qip-panel");
      h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight" aria-live="polite"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      function refresh(){h.querySelectorAll("[data-angle]").forEach(el=>{el.textContent=get(h,el.dataset.angle).value+"°";});try{const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}catch(error){if(!(error instanceof RangeError))throw error;h.querySelectorAll("[data-gate-view],[data-probabilities]").forEach(el=>el.replaceChildren());h.querySelector(".qip-result").textContent="—";h.querySelector(".qip-insight").textContent=t("Invalid parameter; reset the experiment.","پارامتر نامعتبر است؛ آزمایش را بازنشانی کنید.");}}
      h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));
      h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();
    }
    const gateSelect=(options,def)=>select("gate",t("Gate","گیت"),options,def);
    const unitaryNote=t("The output includes relative phase; probabilities alone cannot distinguish every gate.","خروجی شامل فاز نسبی است؛ احتمال‌ها به تنهایی همه گیت‌ها را متمایز نمی‌کنند.");
    setup("gt-fixed",gateSelect(["I","X","Y","Z","H","S","Sdg","T","Tdg"],"H")+basis(1,0),plot,{gate:"H",input:0},h=>{
      const g=gate(h),m=matrix(g),r=single(g,num(h,"input"),60);return ["U =\n"+m.slice(0,2).map(complex).join(" | ")+"\n"+m.slice(2).map(complex).join(" | ")+"\n"+show(h,r)+"\nP(X+) = "+fmt(xPlus(r)),t("Bars show Z-basis outcomes. X-plus is a prediction for a separate copy of the output.","میله‌ها خروجی‌های پایهٔ Z را نشان می‌دهند. احتمال مثبت X برای نسخه‌ای جداگانه از حالت خروجی است.")];
    });
    setup("gt-rotation",gateSelect(["RX","RY","RZ"],"RY")+angle("theta","θ (°)",60)+basis(1,0),plot,{gate:"RY",theta:60,input:0},h=>[show(h,single(gate(h),num(h,"input"),theta(h))),unitaryNote]);
    setup("gt-euler",gateSelect(["P","U","RZ"],"U")+angle("theta","θ (°)",60)+angle("phi","φ (°)",45)+angle("lambda","λ (°)",-30)+basis(1,-1),plot,{gate:"U",theta:60,phi:45,lambda:-30,input:-1},h=>{
      const g=gate(h),m=matrix(g,theta(h),num(h,"phi"),num(h,"lambda"));return ["U =\n"+m.slice(0,2).map(complex).join(" | ")+"\n"+m.slice(2).map(complex).join(" | ")+"\n"+show(h,single(g,num(h,"input"),theta(h),num(h,"phi"),num(h,"lambda"))),t("Only U uses all three angles. P and RZ use θ.","فقط U از هر سه زاویه استفاده می‌کند. P و RZ از θ استفاده می‌کنند.")];
    });
    setup("gt-controlled",gateSelect(["X","Y","Z","RX","RY","RZ","P"],"X")+angle("theta","θ (°)",60)+basis(2,1),plot,{gate:"X",theta:60,input:1},h=>[show(h,controlled(gate(h),num(h,"input"),theta(h))),t("q0 is the control and q1 is the target. For |++⟩ compare CP and CRZ phases.","q0 کنترل و q1 هدف است. برای |++⟩ فازهای CP و CRZ را مقایسه کنید.")]);
    setup("gt-exchange",gateSelect(["SWAP","iSWAP"],"SWAP")+basis(2,1),plot,{gate:"SWAP",input:1},h=>[show(h,exchange(gate(h),num(h,"input"))),unitaryNote]);
    setup("gt-interaction",gateSelect(["XX","YY","ZZ"],"XX")+angle("theta","θ (°)",90)+basis(2,0),plot,{gate:"XX",theta:90,input:0},h=>[show(h,interaction(gate(h),num(h,"input"),theta(h))),t("This computes exp(−iθ AA/2) exactly for the selected Pauli pair.","نمایی exp(−iθ AA/2) برای زوج پائولی انتخاب‌شده دقیق محاسبه می‌شود.")]);
    setup("gt-triple",gateSelect(["CCX","CSWAP","CCZ"],"CCX")+basis(3,3),plot,{gate:"CCX",input:3},h=>[show(h,triple(gate(h),num(h,"input"))),t("CCX controls q0,q1; CSWAP control is q0. CCZ changes only the phase of 111.","کنترل CCX روی q0 و q1 است؛ کنترل CSWAP روی q0 است. CCZ فقط فاز 111 را تغییر می‌دهد.")]);
    setup("gt-multiple",gateSelect(["X","RY","P"],"X")+angle("theta","θ (°)",60)+basis(4,7),plot,{gate:"X",theta:60,input:7},h=>[show(h,multi(gate(h),num(h,"input"),theta(h),4,7)),t("Three closed controls q0–q2 and target q3. Logical gate count is not decomposition cost.","سه کنترل بسته q0 تا q2 و هدف q3؛ تعداد گیت منطقی هزینه تجزیه نیست.")]);
    setup("gt-open",select("pattern",t("Control word q1q0 (decimal)","کلمه کنترل q1q0 (ده‌دهی)"),[0,1,2,3],2)+basis(3,2),plot,{pattern:2,input:2},h=>["Control word = "+num(h,"pattern").toString(2).padStart(2,"0")+"\n"+show(h,multi("X",num(h,"input"),60,3,num(h,"pattern"))),t("The target q2 flips only on the chosen pattern; zero controls use X conjugation.","هدف q2 تنها برای الگوی انتخاب‌شده وارونه می‌شود؛ کنترل صفر با مزدوج‌سازی X پیاده می‌شود.")]);
    setup("gt-clifford",gateSelect(["H","S","T"],"T"),'<div data-probabilities dir="ltr"></div>',{gate:"T"},h=>{
      const g=gate(h),v=conjugation(g);
      h.querySelector("[data-probabilities]").innerHTML='<div class="qip-bars">'+v.map((p,j)=>'<div class="qip-bar-row"><span>'+"XYZ"[j]+'</span><div class="qip-track"><div style="width:'+100*p+'%"></div></div><strong>'+fmt(p)+'</strong></div>').join("")+'</div>';
      return ["U X U† = "+v.map((p,j)=>fmt(p)+" "+"XYZ"[j]).join(" + "),g==="T"?t("T maps X to a sum of two Paulis, not a single Pauli.","گیت T، X را به مجموع دو پائولی تبدیل می‌کند، نه یک پائولی."):t("The selected Clifford maps X to one Pauli. The bars are coefficients, not probabilities.","کلیفورد انتخاب‌شده X را به یک پائولی می‌برد. نوارها ضرایب‌اند، نه احتمال.")];
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
