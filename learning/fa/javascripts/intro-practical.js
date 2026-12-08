/* Chapter 1: exact ideal probabilities and reproducible local shot sampling. */
(function () {
  "use strict";
  function hadamard(bit, enabled) {
    if (![0, 1].includes(bit) || typeof enabled !== "boolean") throw new RangeError("input");
    const q = Math.SQRT1_2;
    const amplitudes = enabled ? [q, bit ? -q : q] : [1-bit, bit];
    return {amplitudes, probabilities: amplitudes.map(x => x*x), xmean:2*amplitudes[0]*amplitudes[1]};
  }
  function interference(phi) {
    if (!Number.isFinite(phi) || phi < 0 || phi > 360) throw new RangeError("phase");
    const p0 = Math.cos(phi*Math.PI/360)**2;
    return [p0, 1-p0];
  }
  function sample(p0, n, seed) {
    if (!Number.isFinite(p0) || p0 < 0 || p0 > 1 || !Number.isInteger(n) || n < 1 ||
        n > 8192 || !Number.isInteger(seed) || seed < 1 || seed > 2147483647) throw new RangeError("sample");
    let state = seed >>> 0, zeros = 0;
    for (let i=0; i<n; i++) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      if ((state >>> 0)/4294967296 < p0) zeros++;
    }
    return [zeros, n-zeros];
  }
  function bell(entangle) {
    if (typeof entangle !== "boolean") throw new RangeError("input");
    return entangle ? [.5,0,0,.5] : [.5,0,.5,0];
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {hadamard, interference, sample, bell, stageAmplitudes, comparison}; return;
  }
  function stageAmplitudes(phi, stage) {
    if (!Number.isFinite(phi) || phi < 0 || phi > 360 || ![0,1,2].includes(stage)) throw new RangeError("stage");
    const a=phi*Math.PI/180, c=Math.cos(a), s=Math.sin(a), q=Math.SQRT1_2;
    return stage===0 ? [[q,0],[q,0]] : stage===1 ? [[q,0],[q*c,q*s]] : [[(1+c)/2,s/2],[(1-c)/2,-s/2]];
  }
  function comparison(basis) {
    if (!["Z","X"].includes(basis)) throw new RangeError("basis");
    return {bell:[.5,0,0,.5], mixture:basis==="Z"?[.5,0,0,.5]:[.25,.25,.25,.25]};
  }
  function start() {
    const fa = document.documentElement.lang === "fa";
    const t = (en, pr) => fa ? pr : en;
    const fmt = x => (Math.abs(x)<1e-12?0:x).toFixed(4);
    const pct = x => (100*x).toFixed(1)+"%";
    const rows = labels => '<div class="qip-bars" dir="ltr">'+labels.map((v,i)=>
      '<div class="qip-bar-row"><span>'+v+'</span><div class="qip-track"><div data-bar="'+i+'"></div></div><strong data-value="'+i+'"></strong></div>').join("")+'</div>';
    function show(host, probabilities) {
      probabilities.forEach((v,i)=>{
        host.querySelector('[data-bar="'+i+'"]').style.width=(100*v)+"%";
        host.querySelector('[data-value="'+i+'"]').textContent=pct(v);
      });
    }
    function setup(id, markup, refresh, reset) {
      const host=document.getElementById(id);
      if(!host||host.dataset.ready)return;
      host.dataset.ready="1";
      host.classList.add("qip-panel");
      host.innerHTML=markup+'<button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
      host.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",()=>refresh(host)));
      host.querySelector(".qip-reset").addEventListener("click",()=>{reset(host);refresh(host);});
      refresh(host);
    }
    const label=(title,body)=>'<label>'+title+body+'</label>';
    const controls=body=>'<div class="qip-controls">'+body+'</div>';
    const result='<p class="qip-result" aria-live="polite" dir="ltr"></p><p class="qip-insight" aria-live="polite"></p>';
    const get=(host,name)=>host.querySelector('[data-field="'+name+'"]');
    const read=(host,name)=>Number(get(host,name).value);
    const write=(host,summary,insight)=>{
      host.querySelector(".qip-result").textContent=summary;
      host.querySelector(".qip-insight").textContent=insight;
    };
    setup("intro-hadamard",controls(label(t("Input bit","بیت ورودی"),
      '<select data-field="bit"><option>0</option><option>1</option></select>')+
      label(t("Operation","عملیات"),'<select data-field="gate"><option value="1">H</option><option value="0">I</option></select>'))+
      '<svg class="qip-circuit" viewBox="0 0 280 60" role="img" aria-label="Single qubit gate"><path d="M37 30H260" stroke="currentColor"/><text data-input x="3" y="35" fill="currentColor" font-size="12"></text><rect x="114" y="12" width="36" height="36" rx="5" fill="#087681"/><text data-gate x="132" y="35" text-anchor="middle" fill="white" font-size="15"></text></svg>'+
      rows(["P(0)","P(1)"])+result,host=>{
        const bit=read(host,"bit"),on=!!read(host,"gate"),r=hadamard(bit,on);
        host.querySelector("[data-input]").textContent="|"+bit+"⟩";
        host.querySelector("[data-gate]").textContent=on?"H":"I";
        show(host,r.probabilities);
        write(host,"ψ = ("+r.amplitudes.map(fmt).join(", ")+") · ⟨X⟩ = "+fmt(r.xmean),
          on?t("Both Z outcomes are equally likely; the sign of the second amplitude changes with the input.",
            "احتمال دو خروجی Z برابر است؛ علامت دامنه دوم با تغییر ورودی عوض می‌شود."):
            t("Without H, the input basis state is unchanged.","بدون H، حالت پایه ورودی تغییر نمی‌کند."));
      },host=>{get(host,"bit").value="0";get(host,"gate").value="1";});
    setup("intro-interference",controls(label("φ (°)",'<input data-field="phase" type="range" min="0" max="360" value="60">')+
      label(t("Inspect stage","بررسی مرحله"),'<select data-field="stage"><option value="0">H</option><option value="1">H → P</option><option value="2" selected>H → P → H</option></select>'))+
      '<div class="qip-intro-views"><section class="qip-intro-curve"><h4>'+t("Final probability vs. phase","احتمال نهایی برحسب فاز")+'</h4><svg class="qip-plot" viewBox="0 0 330 155" role="img" aria-label="Ideal interference probability versus phase"><g fill="currentColor" font-size="11"><text x="4" y="20">1</text><text x="4" y="75">.5</text><text x="4" y="130">0</text><text x="30" y="143">0°</text><text x="160" y="143" text-anchor="middle">180°</text><text x="310" y="143" text-anchor="end">360°</text><text x="35" y="11">P(0)</text></g><path d="M30 15V125H310 M30 70H310" stroke="currentColor" opacity=".3" fill="none"/><path data-fringe fill="none" stroke="#168a98" stroke-width="2.5"/><circle data-point r="4.5" fill="#168a98" stroke="currentColor"/></svg></section>'+
      '<section class="qip-intro-stages"><h4>'+t("State evolution","تحول حالت")+'</h4><svg class="qip-circuit" viewBox="0 0 280 65" role="img" aria-label="'+t("Interference circuit, selected stage highlighted","مدار تداخل، مرحله انتخابی مشخص شده است")+'"><path d="M25 29H268" stroke="currentColor"/><text x="1" y="33" fill="currentColor" font-size="12">|0⟩</text>'+["H","P(φ)","H"].map((gate,i)=>'<g data-stage-gate="'+i+'"><rect x="'+(49+76*i)+'" y="11" width="38" height="36" rx="4" fill="#087681"/><text x="'+(68+76*i)+'" y="34" text-anchor="middle" fill="white" font-size="12">'+gate+'</text></g>').join("")+'<path data-stage-marker stroke="#168a98" stroke-width="2.5" fill="none"/></svg>'+
      '<div data-stage-view aria-live="polite"></div></section></div>'+'<p class="qip-intro-label">'+t("Final readout probabilities","احتمال‌های خوانش نهایی")+'</p>'+rows(["P(0)","P(1)"])+result,host=>{
        const phi=read(host,"phase"),p=interference(phi),x=a=>30+280*a/360,y=v=>125-110*v;
        host.querySelector("[data-fringe]").setAttribute("d",Array.from({length:121},(_,i)=>(i?"L":"M")+x(3*i)+" "+y(interference(3*i)[0])).join(" "));
        host.querySelector("[data-point]").setAttribute("cx",x(phi));
        host.querySelector("[data-point]").setAttribute("cy",y(p[0]));
        show(host,p);
        const stage=read(host,"stage"), amps=stageAmplitudes(phi,stage);
        host.querySelectorAll("[data-stage-gate]").forEach((el,i)=>{
          el.setAttribute("opacity",i<=stage?"1":".45");
        });
        host.querySelector("[data-stage-marker]").setAttribute("d","M"+(49+76*stage)+" 53h38");
        host.querySelector("[data-stage-view]").innerHTML='<p class="qip-intro-key">'+t("Re: real · Im: imaginary · unit radius","Re: حقیقی · Im: موهومی · شعاع واحد")+'</p><svg class="qip-plot" viewBox="0 0 300 110" role="img" aria-label="'+t("Complex amplitude plane","صفحه دامنه مختلط")+'">'+amps.map(([re,im],i)=>{
          const x=75+150*i,y=50;
          return '<path d="M'+(x-37)+' '+y+'h74M'+x+' '+(y-37)+'v74" stroke="currentColor" opacity=".35"/><text x="'+(x+39)+'" y="'+(y+11)+'" fill="currentColor" font-size="9">Re</text><text x="'+(x+4)+'" y="'+(y-39)+'" fill="currentColor" font-size="9">Im</text><circle cx="'+x+'" cy="'+y+'" r="36" fill="none" stroke="currentColor" opacity=".2"/><path d="M'+x+' '+y+'L'+(x+36*re)+' '+(y-36*im)+'" stroke="#168a98" stroke-width="2.5"/><circle cx="'+(x+36*re)+'" cy="'+(y-36*im)+'" r="3" fill="#168a98"/><text x="'+x+'" y="101" fill="currentColor" text-anchor="middle" font-size="10">|'+i+'⟩ '+fmt(re)+(im<0?" − ":" + ")+fmt(Math.abs(im))+'i</text>';
        }).join("")+'</svg><p class="qip-intro-values" dir="ltr">'+amps.map(([re,im],i)=>'α'+i+' = '+fmt(re)+(im<0?" − ":" + ")+fmt(Math.abs(im))+'i').join(" · ")+'</p><p class="qip-intro-values" dir="ltr">P(0) = '+fmt(amps[0][0]**2+amps[0][1]**2)+' · P(1) = '+fmt(amps[1][0]**2+amps[1][1]**2)+'</p><p>'+[t('H prepares equal amplitudes.','H دامنه‌های برابر می‌سازد.'),t('P changes relative phase, not probabilities.','P فاز نسبی را تغییر می‌دهد، نه احتمال‌ها را.'),t('The last H recombines both amplitudes.','H نهایی هر دو دامنه را ترکیب می‌کند.')][stage]+'</p>';
        write(host,"φ = "+phi+"° · P(0) = "+fmt(p[0]),t("The final H converts relative phase into a measurable probability change.","هادامارد نهایی فاز نسبی را به تغییر احتمال قابل اندازه‌گیری تبدیل می‌کند."));
      },host=>{get(host,"phase").value="60";get(host,"stage").value="2";});
    setup("intro-shots",controls(label(t("Shots","تعداد شات"),'<select data-field="shots"><option>32</option><option>128</option><option selected>1024</option><option>8192</option></select>')+
      label(t("Seed","بذر نمونه‌برداری"),'<input data-field="seed" type="number" min="1" max="2147483647" value="42">'))+
      rows(["f(0)","f(1)"])+result,host=>{
        const n=read(host,"shots"),seed=read(host,"seed");
        if(!Number.isInteger(seed)||seed<1||seed>2147483647){
          show(host,[0,0]);write(host,"—",t("Enter a valid integer seed.","بذر صحیح معتبر وارد کنید."));return;
        }
        const counts=sample(.5,n,seed);
        show(host,counts.map(v=>v/n));
        write(host,"N = "+n+" · counts = ("+counts.join(", ")+") · |f(0)−0.5| = "+fmt(Math.abs(counts[0]/n-.5))+" · σ = "+fmt(.5/Math.sqrt(n)),
          t("Local seeded Bernoulli sampling, not an Aer or hardware run. Larger N usually reduces typical error, not every individual error.",
            "نمونه‌گیری برنولی محلی با بذر ثابت، نه اجرای Aer یا سخت‌افزار. شات بیشتر معمولاً خطای متعارف را کاهش می‌دهد، نه تک‌تک خطاها."));
      },host=>{get(host,"shots").value="1024";get(host,"seed").value="42";});
    setup("intro-bell",controls(label(t("CX after H on q1","CX پس از H روی q1"),'<select data-field="cx"><option value="1">CX</option><option value="0">I</option></select>')+
      label(t("Comparison basis","پایه مقایسه"),'<select data-field="basis"><option>Z</option><option>X</option></select>'))+
      rows(["00","01","10","11"])+'<div data-compare aria-live="polite"></div>'+result,host=>{
        const on=!!read(host,"cx"),p=bell(on);show(host,p);
        const comp=comparison(get(host,"basis").value);
        host.querySelector("[data-compare]").innerHTML='<p><strong>'+t("Separate ideal Bell / classical mixture comparison","مقایسه مستقل بل ایده‌آل / مخلوط کلاسیک")+'</strong></p><table dir="ltr"><thead><tr><th>'+t("Outcome","خروجی")+'</th><th>'+t("Bell","بل")+'</th><th>'+t("Mixture","مخلوط")+'</th></tr></thead><tbody>'+["00","01","10","11"].map((bits,i)=>'<tr><td>'+bits+'</td><td>'+pct(comp.bell[i])+'</td><td>'+pct(comp.mixture[i])+'</td></tr>').join("")+'</tbody></table>';
        write(host,on?"ψ = (|00⟩ + |11⟩)/√2":"ψ = (|00⟩ + |10⟩)/√2",
          on?t("The ideal Bell state has correlated Z outcomes; Z counts alone cannot certify entanglement.",
            "حالت بل ایده‌آل خروجی‌های Z همبسته دارد؛ شمارش Z به تنهایی درهم‌تنیدگی را اثبات نمی‌کند."):
            t("Without CX, q0 remains zero while q1 is in plus.","بدون CX، q0 صفر و q1 در حالت plus باقی می‌ماند."));
      },host=>{get(host,"cx").value="1";get(host,"basis").value="Z";});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
