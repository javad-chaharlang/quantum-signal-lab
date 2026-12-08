/* Exact two-qubit circuit builder; little-endian qubit indices. */
(function(){
  "use strict";
  const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
  function calculate(operations){
    if(!Array.isArray(operations)||operations.length>32)throw new RangeError("operations");
    let state=[[1,0],[0,0],[0,0],[0,0]];
    const z=[0,0],one=[1,0],q=Math.SQRT1_2;
    const matrices={X:[z,one,one,z],Y:[z,[0,-1],[0,1],z],Z:[one,z,z,[-1,0]],
      H:[[q,0],[q,0],[q,0],[-q,0]],S:[one,z,z,[0,1]],T:[one,z,z,[q,q]]};
    for(const op of operations){
      if(!op||![0,1].includes(op.target))throw new RangeError("target");
      const bit=1<<op.target;
      if(op.gate==="CX"){
        const control=1<<(1-op.target),next=Array(4);
        for(let i=0;i<4;i++)next[i&control?i^bit:i]=state[i];
        state=next;
      }else{
        if(!Object.hasOwn(matrices,op.gate))throw new RangeError("gate");
        const m=matrices[op.gate],next=Array(4);
        for(let i=0;i<4;i++)if(!(i&bit)){
          const a=state[i],b=state[i|bit];
          next[i]=add(mul(m[0],a),mul(m[1],b));
          next[i|bit]=add(mul(m[2],a),mul(m[3],b));
        }
        state=next;
      }
    }
    return {state,p:state.map(a=>a[0]*a[0]+a[1]*a[1])};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={calculate};return;}
  function start(){
    const host=document.getElementById("circuit-builder");
    if(!host||host.dataset.ready)return;
    host.dataset.ready="1";
    host.classList.add("qip-panel");
    const fa=document.documentElement.lang==="fa",t=(a,b)=>fa?b:a;
    host.innerHTML='<div class="qip-controls"><label>'+t("Gate","گیت")+'<select id="cb-gate">'+
      ["H","X","Y","Z","S","T","CX"].map(g=>'<option>'+g+'</option>').join("")+
      '</select></label><label>'+t("Target (CX control is the other wire)","هدف (کنترل CX سیم دیگر است)")+
      '<select id="cb-target"><option value="0">q0</option><option value="1">q1</option></select></label></div>'+
      '<div class="qip-controls"><button class="md-button" id="cb-add">'+t("Append gate","افزودن گیت")+
      '</button><button class="md-button" id="cb-undo">'+t("Undo","برگشت")+'</button><button class="md-button" id="cb-reset">'+t("Clear","پاک کردن")+
      '</button><button class="md-button" id="cb-bell">'+t("Bell preset","نمونه بل")+'</button></div>'+
      '<div dir="ltr" class="qip-circuit-scroll" tabindex="0" role="region" aria-label="'+t("Scrollable circuit","مدار قابل پیمایش")+'"><svg id="cb-diagram" role="img" aria-label="'+t("Circuit diagram","نمودار مدار")+'"></svg></div>'+
      '<div class="qip-bars" id="cb-probabilities" dir="ltr"></div>'+
      '<pre class="qip-result qip-math-result" dir="ltr" id="cb-state" aria-live="polite"></pre>'+
      '<p class="qip-insight">'+t("Append gates in time order; undo removes the last operation. This is an exact local statevector, not sampled hardware data.","گیت‌ها را به ترتیب زمانی اضافه کنید؛ برگشت آخرین عمل را حذف می‌کند. این بردار حالت دقیق محلی است، نه داده نمونه‌برداری سخت‌افزار.")+'</p>';
    const el=id=>document.getElementById("cb-"+id);
    let ops=[];
    function render(){
      const width=Math.max(280,70+ops.length*44),y=[35,85];
      el("diagram").setAttribute("viewBox","0 0 "+width+" 115");
      el("diagram").setAttribute("width",width);
      el("diagram").setAttribute("height",115);
      let markup='<g fill="currentColor" font-size="13"><text x="5" y="39">q0</text><text x="5" y="89">q1</text></g>'+
        '<path d="M30 35H'+(width-8)+' M30 85H'+(width-8)+'" stroke="currentColor" fill="none"/>';
      ops.forEach((op,i)=>{
        const x=52+i*44,ty=y[op.target],cy=y[1-op.target];
        if(op.gate==="CX")markup+='<path d="M'+x+' 35V85" stroke="currentColor"/><circle cx="'+x+'" cy="'+cy+'" r="4" fill="currentColor"/><circle cx="'+x+'" cy="'+ty+'" r="11" fill="#147d82"/><path d="M'+(x-8)+' '+ty+'h16 M'+x+' '+(ty-8)+'v16" stroke="white"/>';
        else markup+='<rect x="'+(x-15)+'" y="'+(ty-15)+'" width="30" height="30" rx="4" fill="#147d82"/><text x="'+x+'" y="'+(ty+5)+'" text-anchor="middle" fill="white" font-size="14">'+op.gate+'</text>';
      });
      el("diagram").innerHTML=markup;
      const result=calculate(ops),f=x=>(Math.abs(x)<1e-12?0:x).toFixed(4);
      el("probabilities").innerHTML=result.p.map((p,i)=>'<div class="qip-bar-row"><span>'+i.toString(2).padStart(2,"0")+'</span><div class="qip-track"><div style="width:'+Math.min(100,100*p)+'%"></div></div><strong>'+(100*p).toFixed(1)+'%</strong></div>').join("");
      el("state").textContent=ops.length+" gates · |q1 q0⟩\n"+result.state.map((a,i)=>{
        const bits=i.toString(2).padStart(2,"0");
        return "|"+bits+"⟩: ("+a.map(f).join(", ")+")   P("+bits+") = "+f(result.p[i]);
      }).join("\n");
      el("add").disabled=ops.length>=32;el("undo").disabled=!ops.length;
    }
    el("add").addEventListener("click",()=>{if(ops.length<32)ops.push({gate:el("gate").value,target:Number(el("target").value)});render();});
    el("undo").addEventListener("click",()=>{ops.pop();render();});
    el("reset").addEventListener("click",()=>{ops=[];render();});
    el("bell").addEventListener("click",()=>{ops=[{gate:"H",target:0},{gate:"CX",target:1}];render();});
    render();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
