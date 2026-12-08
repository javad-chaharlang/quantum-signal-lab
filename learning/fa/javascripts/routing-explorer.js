/* Exact shortest path costs for a specified swap-routing strategy. */
(function(){
  "use strict";
  function calculate(n,topology,a,b,restore){
    if(!Number.isInteger(n)||n<2||n>8||!["line","complete"].includes(topology)||![a,b].every(v=>Number.isInteger(v)&&v>=0&&v<n)||a===b||typeof restore!=="boolean")throw new RangeError("inputs");
    const path=topology==="complete"?[a,b]:Array.from({length:Math.abs(b-a)+1},(_,i)=>a+i*Math.sign(b-a));
    const distance=path.length-1,swaps=(distance-1)*(restore?2:1);
    return {path,distance,swaps,cx:3*swaps+1};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("routing-explorer");
    if(!host||host.dataset.ready)return;host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>n<select id="rt-n">'+[2,3,4,5,6,7,8].map(x=>'<option>'+x+'</option>').join("")+'</select></label>'+
      '<label>'+t("Topology","توپولوژی")+'<select id="rt-top"><option value="line">'+t("Line","خطی")+'</option><option value="complete">'+t("Complete","کامل")+'</option></select></label>'+
      '<label>'+t("Control","کنترل")+'<select id="rt-a"></select></label><label>'+t("Target","هدف")+'<select id="rt-b"></select></label>'+
      '<label><input id="rt-restore" type="checkbox" checked>'+t("Restore layout","بازگردانی چیدمان")+'</label></div>'+
      '<svg class="qip-plot" id="rt-diagram" viewBox="0 0 340 170" width="100%" role="img" aria-label="'+t("Routing topology","توپولوژی مسیریابی")+'"></svg><pre class="qip-result qip-math-result" dir="ltr" id="rt-state" aria-live="polite"></pre>'+ 
      '<button class="md-button qip-reset" type="button" id="rt-reset">'+t("Reset experiment","بازنشانی آزمایش")+'</button>';
    const el=id=>document.getElementById("rt-"+id);
    function options(){
      const n=Number(el("n").value);
      ["a","b"].forEach((id,i)=>{el(id).innerHTML=Array.from({length:n},(_,j)=>'<option>'+j+'</option>').join("");el(id).value=i?n-1:0;});
      refresh();
    }
    function refresh(){
      const n=Number(el("n").value),top=el("top").value,a=Number(el("a").value),b=Number(el("b").value);
      try{
        const q=calculate(n,top,a,b,el("restore").checked),points=Array.from({length:n},(_,i)=>top==="line"?[25+i*290/(n-1),85]:[170+65*Math.cos(2*Math.PI*i/n),85+65*Math.sin(2*Math.PI*i/n)]);
        let svg="";
        for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(top==="complete"||j===i+1)svg+='<path d="M'+points[i].join(" ")+'L'+points[j].join(" ")+'" stroke="currentColor" opacity=".22"/>';
        for(let i=1;i<q.path.length;i++)svg+='<path d="M'+points[q.path[i-1]].join(" ")+'L'+points[q.path[i]].join(" ")+'" stroke="#3985d3" stroke-width="3"/>';
        points.forEach(([x,y],i)=>{svg+='<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(i===a||i===b?"#147d82":"#132c46")+'"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="white" font-size="12">'+i+'</text>';});
        el("diagram").innerHTML=svg;
        el("state").textContent="Path = "+q.path.join(" → ")+"\nDistance = "+q.distance+"\nSWAPs = "+q.swaps+"\nCX count = "+q.cx;
      }catch(e){el("diagram").innerHTML="";el("state").textContent=t("Choose distinct endpoints.","دو انتهای متفاوت انتخاب کنید.");}
    }
    el("n").addEventListener("input",options);["top","a","b","restore"].forEach(id=>el(id).addEventListener("input",refresh));function reset(){el("n").value="4";el("top").value="line";el("restore").checked=true;options();}
    el("reset").addEventListener("click",reset);reset();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
