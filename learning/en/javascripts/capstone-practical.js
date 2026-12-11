/* Chapter 20: bounded capstone models, separate from executed Qiskit evidence. */
(function(){
"use strict";
const bound=(x,a,b)=>{if(!Number.isFinite(x)||x<a||x>b)throw new RangeError("parameter");return x;};
const integer=(x,a,b)=>{bound(x,a,b);if(!Number.isInteger(x))throw new RangeError("integer");return x;};
function audio(x,b){integer(b,2,6);const M=2**(b-1);integer(x,-M,M-1);return {offset:x+M,twos:(x+2*M)%(2*M),width:b+3};}
function image(pixel,n,seed){integer(pixel,0,255);integer(n,1,8192);integer(seed,1,2147483647);const p=Math.sin(Math.PI*pixel/510)**2;
 let s=seed>>>0,hits=0,ones=0;function random(){s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;}
 for(let i=0;i<n;i++){const a=random(),c=random();if(a<.25){hits++;if(c<p)ones++;}}
 return {p,hits,ones,frqi:hits?510*Math.asin(Math.sqrt(ones/hits))/Math.PI:null,neqr:hits?pixel:null};}
function toggle(k,bit){integer(k,-3,3);integer(bit,0,1);const w=(k+8)%8,raw=w^(1<<bit),out=raw===4?w:raw;return {word:w,out,decoded:(out>=4?out-8:out)/4,blocked:raw===4};}
function hiding(a,b){integer(a,0,1);integer(b,0,1);const original=[0,1,2,3],payload=[a,b],out=original.slice(),masks=[a,1^b];out[0]^=masks[0];out[3]^=masks[1];const mse=out.reduce((s,v,i)=>s+(v-original[i])**2,0)/4;return {out,masks,mse,extracted:[out[0]&1,out[3]&1],restored:[out[0]^masks[0],out[1],out[2],out[3]^masks[1]]};}
function kernel(x,y){bound(x,0,Math.PI);bound(y,0,Math.PI);return Math.cos((x-y)/2)**2;}
function choose(k){integer(k,1,4);const data=[[9,12],[6,10],[6,9],[8,11]].slice(0,k),rows=data.map(([cx,depth],i)=>({cx,depth,seed:i+1}));return {rows,best:rows.slice().sort((a,b)=>a.cx-b.cx||a.depth-b.depth||a.seed-b.seed)[0]};}
function assess(values){if(!Array.isArray(values)||values.length!==3||values.some(v=>![0,1,2].includes(v)))throw new RangeError("observations");const truth=[0,1,1];let observed=0,errors=0;values.forEach((v,i)=>{if(v!==2){observed++;errors+=Number(v!==truth[i]);}});const missing=3-observed;return {ber:observed?errors/observed:null,erasure:missing/3,failure:(errors+missing)/3,decision:errors?"reject":missing?"inconclusive":"accept"};}
function quality(error,mask){integer(error,0,85);integer(mask,0,15);const ref=[0,85,170,255],out=[0,85-error,170+error,255],count=ref.filter((_,i)=>mask&(1<<i)).length,mse=count?ref.reduce((s,v,i)=>s+(mask&(1<<i)?(v-out[i])**2:0),0)/count:null;return {ref,out,mask,coverage:count/4,mse,psnr:mse===null?null:mse===0?Infinity:10*Math.log10(255**2/mse)};}
if(typeof module!=="undefined"&&module.exports){module.exports={audio,image,toggle,hiding,kernel,choose,assess,quality};return;}
function start(){
const fa=document.documentElement.lang==="fa",t=(e,f)=>fa?f:e,fmt=x=>x===null?"missing":x===Infinity?"Infinity":Math.abs(x)<1e-10?"0.0000":x.toFixed(4);
const range=(n,label,min,max,step,v)=>'<label>'+label+'<input data-field="'+n+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>';
const select=(n,label,opts,def)=>'<label>'+label+'<select data-field="'+n+'">'+opts.map(([v,s])=>'<option value="'+v+'"'+(v===def?' selected':'')+'>'+s+'</option>').join("")+'</select></label>';
const get=(h,n)=>h.querySelector('[data-field="'+n+'"]'),num=(h,n)=>Number(get(h,n).value),binary=(x,b)=>x.toString(2).padStart(b,"0");
function picture(label, variant = "") {
  return '<figure class="qip-pixel-figure"><figcaption>' + label +
    '</figcaption><div data-picture="' + variant + '" class="qip-pixel-grid' +
    (variant === "methods" ? ' qip-pixel-grid--methods"' : '" dir="ltr"') + '></div></figure>';
}
const addresses = ["00", "01", "10", "11"];
const missing = t("Missing", "مفقود");
function draw(grid, values, labels, max) {
  grid.innerHTML = values.map((value, index) => {
    const absent = value === null;
    const gray = absent ? 0 : Math.round(255 * value / max);
    const swatch = absent ? "" : ' style="background:rgb(' + [gray, gray, gray].join(",") + ')"';
    return '<div class="qip-pixel' + (absent ? ' qip-pixel--missing' : '') +
      '"><span>' + labels[index] + '</span><span class="qip-pixel-swatch" aria-hidden="true"' +
      swatch + '></span><strong>' + (absent ? missing : value) + '</strong></div>';
  }).join("");
}
function setup(id,controls,visual,defaults,compute){const h=document.getElementById(id);if(!h||h.dataset.ready)return;h.dataset.ready="1";h.classList.add("qip-panel");h.innerHTML='<div class="qip-controls">'+controls+'</div>'+visual+'<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight"></p><button type="button" class="md-button qip-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';function refresh(){const r=compute(h);h.querySelector(".qip-result").textContent=r[0];h.querySelector(".qip-insight").textContent=r[1];}h.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",refresh));h.querySelector(".qip-reset").addEventListener("click",()=>{Object.entries(defaults).forEach(([n,v])=>get(h,n).value=v);refresh();});refresh();}
const ints=a=>a.map(v=>[v,String(v)]),bit=n=>select(n,n,ints([0,1]),1);
setup("cap-audio",range("x",t("Signed sample","نمونه علامت‌دار"),-4,3,1,-3),"",{x:-3},h=>{const x=num(h,"x"),r=audio(x,3);return ["QRDA offset = "+binary(r.offset,3)+"\nFRQA two's complement = "+binary(r.twos,3)+"\nLogical width for 5 samples = "+r.width,t("Three amplitude bits and three address bits. The two words decode to the same signed value; padding is separate.","سه بیت دامنه و سه بیت آدرس. دو کلمه به یک مقدار علامت‌دار بازمی‌گردند؛ پدینگ جداست.")];});
setup("cap-image",
  range("pixel", t("Intensity", "شدت"), 0, 255, 1, 85) +
    select("n", t("Total shots across 4 addresses", "کل شات‌ها در ۴ آدرس"), ints([1, 32, 128, 1024, 8192]), 128) +
    select("seed", t("Sampling seed", "بذر نمونه‌گیری"), ints([42, 4096]), 42),
  picture(t("Readout at address 00", "خوانش آدرس 00"), "methods"), {pixel:85,n:128,seed:42}, h => {
    const pixel = num(h, "pixel");
    const r = image(pixel, num(h, "n"), num(h, "seed"));
    draw(h.querySelector("[data-picture]"), [pixel, r.frqi === null ? null : Math.round(r.frqi), r.neqr],
      [t("Reference", "مرجع"), "FRQI", "NEQR"], 255);
    return [
      "FRQI exact P(1|a) = " + fmt(r.p) + "\nAddress hits = " + r.hits +
      "\nFRQI ones = " + r.ones + "\nFRQI estimate = " + fmt(r.frqi) +
      "\nNEQR observed word = " + (r.neqr ?? "missing"),
      t("The two methods use the same address draws from the selected seed. FRQI divides color-one hits by address hits. The display rounds the resulting intensity; the numerical output retains four decimal places.",
        "هر دو روش از نمونه‌های آدرس یکسان با بذر انتخاب‌شده استفاده می‌کنند. FRQI تعداد رنگِ یک را بر تعداد مشاهدهٔ همان آدرس تقسیم می‌کند. کارت شدت گرد شده و خروجی عددی چهار رقم اعشار دارد."),
    ];
  }
);
setup("cap-toggle",range("k",t("Scaled integer","عدد صحیح مقیاس‌یافته"),-3,3,1,-3)+select("bit",t("Fractional bit","بیت کسری"),ints([0,1]),0),"",{k:-3,bit:0},h=>{const k=num(h,"k"),b=num(h,"bit"),r=toggle(k,b),after=toggle(Math.round(r.decoded*4),b);return ["QRDS input = "+binary(r.word,3)+"\nOutput = "+binary(r.out,3)+"\nValue = "+fmt(r.decoded)+"\nBlocked = "+r.blocked+"\nSecond toggle restores = "+(after.out===r.word),t("m=0, f=2; word 100 is forbidden. Fix both members of the forbidden XOR pair.","m=0 و f=2؛ کلمه 100 ممنوع است. زوج XOR ممنوع ثابت نگه داشته می‌شود.")];});
setup("cap-hiding",bit("a")+select("b","b",ints([0,1]),0),picture(t("Edited pixels by address","پیکسل‌های ویرایش‌شده بر حسب آدرس")),{a:1,b:0},h=>{const r=hiding(num(h,"a"),num(h,"b"));draw(h.querySelector("[data-picture]"),r.out,addresses,3);return ["Edited pixels = "+r.out.join(", ")+"\nRecorded masks = "+r.masks.join(", ")+"\nExtracted bits = "+r.extracted.join(", ")+"\nMSE = "+fmt(r.mse)+"\nRestored = "+r.restored.join(", "),t("Ideal LSB write and known-mask inverse. Not blind recovery, robustness or authentication.","نوشتن ایده‌آل LSB و وارون با ماسک معلوم؛ نه بازیابی کور، مقاومت یا احراز اصالت.")];});
setup("cap-kernel",range("x","x (rad)",0,3.14,.01,.4)+range("y","y (rad)",0,3.14,.01,1.4),"",{x:.4,y:1.4},h=>{const k=kernel(num(h,"x"),num(h,"y"));return ["Exact fidelity kernel = "+fmt(k)+"\nMatched classical cosine = "+fmt(k)+"\nAnalytic difference = 0",t("One-qubit RY family has a closed-form classical kernel. This is a negative baseline, not a trained classifier.","خانواده RY تک‌کیوبیتی کرنل کلاسیک بسته دارد. خط مبنای منفی است، نه طبقه‌بند آموزش‌دیده.")];});
setup("cap-selection",range("k",t("Candidate compilations","کامپایل‌های نامزد"),1,4,1,4),"",{k:4},h=>{const r=choose(num(h,"k"));return ["Synthetic (CX, depth, seed):\n"+r.rows.map(v=>[v.cx,v.depth,v.seed].join(", ")).join("\n")+"\nBest = "+[r.best.cx,r.best.depth,r.best.seed].join(", ")+"\nSelection cost = "+r.rows.length,t("Illustrative fixed candidate table, not measured transpiler results. Actual Qiskit counts appear above.","جدول نمونه مصنوعی نامزدها، نه نتیجه اندازه‌گیری ترنسپایلر؛ شمار واقعی Qiskit در بالا آمده است.")];});
const outcomes=[[0,"0"],[1,"1"],[2,t("Missing","مفقود")]];
setup("cap-security",select("a","r0",outcomes,0)+select("b","r1",outcomes,0)+select("c","r2",outcomes,2),"",{a:0,b:0,c:2},h=>{const r=assess(["a","b","c"].map(k=>num(h,k)));return ["Conditional BER = "+fmt(r.ber)+"\nErasure rate = "+fmt(r.erasure)+"\nFailure fraction = "+fmt(r.failure)+"\nDecision = "+r.decision,t("Hypothetical observations against 0,1,1; three-way teaching decision, not an authentication protocol.","مشاهده فرضی در برابر 0,1,1؛ تصمیم آموزشی سه‌حالته، نه پروتکل احراز اصالت.")];});
setup("cap-quality",
  range("error", t("Intensity error", "خطای شدت"), 0, 85, 1, 10) +
    select("mask", t("Observed addresses", "آدرس‌های دیده‌شده"), [
      [15,t("All","همه")], [13,t("Hide 01","پنهان‌کردن 01")],
      [11,t("Hide 10","پنهان‌کردن 10")], [9,t("Only 00 and 11","فقط 00 و 11")], [0,t("None","هیچ")],
    ], 15),
  '<div class="qip-pixel-comparison">' + picture(t("Reference", "مرجع"), "reference") +
    picture(t("Reconstruction", "بازسازی"), "reconstruction") + '</div>',
  {error:10,mask:15}, h => {
    const r = quality(num(h, "error"), num(h, "mask"));
    draw(h.querySelector('[data-picture="reference"]'), r.ref, addresses, 255);
    draw(h.querySelector('[data-picture="reconstruction"]'),
      r.out.map((v, i) => r.mask & (1 << i) ? v : null), addresses, 255);
    return [
      "Coverage = " + fmt(r.coverage) + "\nObserved MSE = " + fmt(r.mse) +
      "\nObserved PSNR = " + (r.psnr === null ? "missing" : fmt(r.psnr) + " dB") + "\nFull reconstruction = " +
      (r.coverage === 1 ? "available" : "unavailable"),
      t("Remove an address and compare coverage with observed MSE. The complete reference remains visible so the intensity zero and an erasure have distinct labels.",
        "یک آدرس را پنهان کنید و پوشش را با MSE پیکسل‌های مشاهده‌شده بسنجید. تصویر مرجع کامل است تا شدت صفر و پیکسل مفقود با برچسب جدا دیده شوند."),
    ];
  }
);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
