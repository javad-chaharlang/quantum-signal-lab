/* Synthetic four-pixel reconstruction; coverage and conditional metrics. */
(function(){
  "use strict";
  function calculate(error,mask){
    if(!Number.isFinite(error)||error<0||error>85||!Number.isInteger(mask)||mask<0||mask>15)throw new RangeError("inputs");
    const reference=[0,85,170,255],candidate=[0,85-error,170+error,255];
    const visible=reference.map((_,i)=>Boolean(mask&(1<<i)));
    const count=visible.filter(Boolean).length;
    const squared=reference.reduce((s,v,i)=>s+(visible[i]?(v-candidate[i])**2:0),0);
    const mse=count?squared/count:null;
    return {reference,candidate,visible,coverage:count/4,mse,psnr:mse===null?null:mse===0?Infinity:10*Math.log10(255**2/mse)};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("capstone-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>'+t("Intensity error","خطای شدت")+'<input id="ce-error" type="range" min="0" max="85" value="10"></label>'+
      '<label>'+t("Observed addresses","آدرس‌های مشاهده‌شده")+'<select id="ce-mask"><option value="15">'+t("All","همه")+'</option><option value="13">'+t("Missing 1","آدرس ۱ مفقود")+'</option><option value="11">'+t("Missing 2","آدرس ۲ مفقود")+'</option><option value="0">'+t("None","هیچ")+'</option></select></label></div>'+
      '<svg class="qip-plot" id="ce-image" viewBox="0 0 340 190" width="100%" role="img" aria-label="'+t("Reference and synthetic reconstruction","مرجع و بازسازی مصنوعی")+'"></svg><pre class="qip-result qip-math-result" dir="ltr" id="ce-state" aria-live="polite"></pre>'+
      '<p class="qip-insight">'+t("Blue cells marked ? are missing, not zero intensities. Metrics describe the observed subset.","خانه‌های آبی با علامت ؟ مفقودند، نه شدت صفر. معیارها مربوط به زیرمجموعه مشاهده‌شده‌اند.")+'</p>'+
      '<button class="md-button qip-reset" id="ce-reset" type="button">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("ce-"+id);
    function refresh(){
      const error=Number(el("error").value),q=calculate(error,Number(el("mask").value));
      let svg='<g fill="currentColor" font-size="13" text-anchor="middle"><text x="83" y="18">Reference</text><text x="257" y="18">Candidate</text></g>';
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const x=18+174*j+65*(i%2),y=30+65*Math.floor(i/2),v=j?q.candidate[i]:q.reference[i],missing=j&&!q.visible[i];
        const fill=missing?"#3985d3":"rgb("+v+","+v+","+v+")";
        svg+='<rect x="'+x+'" y="'+y+'" width="62" height="62" fill="'+fill+'" rx="3" stroke="#9bb6cb"/><text x="'+(x+31)+'" y="'+(y+35)+'" text-anchor="middle" font-size="13" fill="'+(missing||v<128?"white":"black")+'">'+(missing?"?":v)+'</text>';
      }
      el("image").innerHTML=svg;
      const f=v=>v===null?"N/A":v===Infinity?"Infinity":v.toFixed(4);
      el("state").textContent="Coverage = "+(100*q.coverage).toFixed(0)+"%\nObserved MSE = "+f(q.mse)+"\nObserved PSNR = "+f(q.psnr)+" dB\nFull reconstruction = "+(q.coverage===1?"available":"unavailable");
    }
    ["error","mask"].forEach(id=>el(id).addEventListener("input",refresh));el("reset").addEventListener("click",()=>{el("error").value="10";el("mask").value="15";refresh();});refresh();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
