/*! Arc dock adapted from beUI (c) Saurabh, MIT license, github.com/starc007/ui-components */
var qt=Object.defineProperty;var Gt=(t,e,o)=>e in t?qt(t,e,{enumerable:!0,configurable:!0,writable:!0,value:o}):t[e]=o;var j=(t,e,o)=>Gt(t,typeof e!="symbol"?e+"":e,o);var F=(t,e,o)=>t+(e-t)*o,z=(t,e=0,o=1)=>Math.min(o,Math.max(e,t)),s=t=>+t.toFixed(2);var q=60,B=10,it=6,Y=20,H=Y+B,P=q/2,Z=P+B,A=B/2,k={w:4*q+2*it+2*Z+2*B,h:q+2*B},g=k.h+A,K=k.h+g-A,Q=g-B,C=Math.PI/3,bt=2/3*(Q**3-P**3)*Math.sin(C/2)/((Q**2-P**2)*(C/2)),J=.3,st=Math.PI/(Math.PI+J),gt=[{id:"discover"},{id:"layers"},{id:"messages"},{id:"studio"}],V=[{id:"draft",at:2.5*C},{id:"capture",at:1.5*C},{id:"voice",at:.5*C}],nt=(t,e)=>`${s(g+t*Math.cos(e))} ${s(g-t*Math.sin(e))}`,vt=t=>`path("M${nt(0,0)}L${nt(g,t+C/2)}A${g} ${g} 0 0 1 ${nt(g,t-C/2)}Z")`;var ct=t=>t-Math.floor(t),lt=t=>Math.abs(Math.sin(Math.PI*t)),pt=(t,e,o,a,r)=>`M${t+r} ${e}h${s(o-2*r)}a${r} ${r} 0 0 1 ${r} ${r}v${s(a-2*r)}a${r} ${r} 0 0 1 ${-r} ${r}h${s(2*r-o)}a${r} ${r} 0 0 1 ${-r} ${-r}v${s(2*r-a)}a${r} ${r} 0 0 1 ${r} ${-r}z`,dt=(t,e,o)=>`M${s(t-o)} ${s(e)}a${s(o)} ${s(o)} 0 1 0 ${s(2*o)} 0a${s(o)} ${s(o)} 0 1 0 ${s(-2*o)} 0z`,xt={home:t=>{let e=F(15.4,12.6,lt(t));return{shape:"M3.6 10.4L11 4.1Q12 3.3 13 4.1L20.4 10.4Q21 10.9 21 11.7V18.6A2.4 2.4 0 0 1 18.6 21H5.4A2.4 2.4 0 0 1 3 18.6V11.7Q3 10.9 3.6 10.4Z",line:`M9.8 21V${s(e+1.2)}Q9.8 ${s(e)} 11 ${s(e)}H13Q14.2 ${s(e)} 14.2 ${s(e+1.2)}V21`}},reviews:(t,{x:e,near:o})=>{let a=[[11.6,6.4],[7,6.2],[3.4,3.4],[1.6,.6]],r=ct(t),d=o*Math.max(-1,Math.min(1,e/10));return{shape:pt(3,10.6,18,10.4,3.2),bare:[0,1,2].map(i=>{let c=F(a[i][1],a[i+1][1],r);return[`M${s(12-c+d*2.3*(i+r))} ${s(F(a[i][0],a[i+1][0],r))}h${s(2*c)}`,i===2?1-r:1]})}},updates:t=>{let e=ct(t),o=Math.sin(2*Math.PI*e)*(1-e)*1.8;return{shape:"M12 3.2A6 6 0 0 0 6 9.2C6 14.2 4.4 16.2 3.6 17Q3.1 17.8 4 17.8H20Q20.9 17.8 20.4 17C19.6 16.2 18 14.2 18 9.2A6 6 0 0 0 12 3.2Z",move:o,bare:[[`M${s(10.2-o*.6)} 20.6Q${s(12-o*.6)} 21.9 ${s(13.8-o*.6)} 20.6`,1]]}},support:(t,{x:e,near:o})=>({shape:"M8 3.4H16A5.2 5.2 0 0 1 21.2 8.6V12.6A5.2 5.2 0 0 1 16 17.8H12.6L8.5 21.1Q7.2 22 7.2 20.4V17.7A5.2 5.2 0 0 1 2.8 12.6V8.6A5.2 5.2 0 0 1 8 3.4Z",mark:[0,1,2].map(a=>{let r=2.2*o**2*Math.exp(-(((e-4*(a-1))/3.6)**2))+3*Math.sin(Math.PI*z((ct(t)-.18*a)/.64));return dt(8+4*a,10.6-Math.min(3.2,r),.85)}).join("")}),search:t=>{let e=6.6+.9*lt(t);return{shape:dt(10.6,10.6,e),bare:[[`M${s(10.6+e*.72)} ${s(10.6+e*.72)}L20.6 20.6`,1]]}},explore:t=>{let e=Math.PI/4+Math.PI*t,o=(a,r)=>`${s(12+a*Math.sin(e+r))} ${s(12-a*Math.cos(e+r))}`;return{shape:dt(12,12,9.4),mark:`M${o(5.1,0)}L${o(1.7,Math.PI/2)}L${o(5.1,Math.PI)}L${o(1.7,-Math.PI/2)}Z`}},pay:t=>({shape:pt(2.6,5.4,18.8,13.2,3),line:"M2.6 10H21.4",mark:pt(5.8,13.6,4.4,2,1),move:1.4*lt(t)})},Ct={x:0,y:0,near:0},$t=t=>s(F(25,-13,t)),Dt=0;function ut(t,e=!1){let o=`translate(0 ${$t(e?1:0)})`,a=xt[t](0,Ct),r=`arcdock${++Dt}`,d=`url(#${r}-ink)`,i=c=>(a.bare??[]).map(([h],m)=>`<path data-p="bare${m}" d="${h}"${c} />`).join("");return`<svg data-icon="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
<clipPath id="${r}-in"><path data-p="shape" d="${a.shape}" /></clipPath>
<linearGradient id="${r}-ink" data-p="front" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="15" gradientTransform="${o}"><stop style="stop-color:var(--arc-lit)" /><stop offset="1" style="stop-color:var(--arc-ink-on)" /></linearGradient>
<linearGradient id="${r}-soft" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0" /><stop offset=".16" stop-color="#fff" /></linearGradient>
<mask id="${r}-up" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect data-p="front" x="-2" width="28" height="44" stroke="none" fill="url(#${r}-soft)" transform="${o}" /></mask>
${i("")}
<g data-p="move"><path data-p="line" d="${a.line??""}" clip-path="url(#${r}-in)" /><path data-p="mark" d="${a.mark??""}" fill="currentColor" stroke-width="1" /><path data-p="shape" d="${a.shape}" stroke-width="4" stroke-linejoin="miter" clip-path="url(#${r}-in)" /></g>
<g mask="url(#${r}-up)">${i(` stroke="${d}"`)}<g data-p="move"><path data-p="shape" d="${a.shape}" fill="${d}" stroke="none" /><g stroke="var(--arc-paper)" clip-path="url(#${r}-in)"><path data-p="line" d="${a.line??""}" /><path data-p="mark" d="${a.mark??""}" fill="var(--arc-paper)" stroke-width="1" /></g></g></g>
</svg>`}function yt(t){let e=xt[t.dataset.icon],o=v=>[...t.querySelectorAll(`[data-p="${v}"]`)],[a,r,d,i]=["shape","line","mark","move"].map(o),c=[0,1,2].map(v=>o(`bare${v}`)),[h,m]=o("front"),y="",p="";return(v,b,M)=>{let E=`translate(0 ${$t(v)})`;E!==p&&(p=E,h.setAttribute("gradientTransform",E),m.setAttribute("transform",E));let S=`${b.toFixed(3)} ${M.near?`${M.x.toFixed(2)} ${M.y.toFixed(2)} ${M.near.toFixed(3)}`:""}`;if(S===y)return;y=S;let O=e(b,M),I=(G,n,f)=>{for(let L of G)L.setAttribute(n,f)};I(a,"d",O.shape),I(r,"d",O.line??""),I(d,"d",O.mark??""),I(i,"transform",`translate(${s(O.move??0)} 0)`),O.bare?.forEach(([G,n],f)=>{I(c[f],"d",G),I(c[f],"opacity",String(s(n)))})}}var T=class{constructor(e){this.x=e;j(this,"v",0);j(this,"goal");j(this,"w",20);j(this,"z",1);j(this,"wait",0);this.goal=e}to(e,o=.3,a=1,r=0){this.goal=e,this.w=5.2/o,this.z=a,this.wait=r}set(e){this.x=this.goal=e,this.v=this.wait=0}step(e,o){let a=this.w,r=this.z,d=this.x-this.goal;if(o||Math.abs(d)<4e-4&&Math.abs(this.v)<.004)return this.set(this.goal),!1;if(this.wait>0)return this.wait-=e,!0;let i=Math.exp(-r*a*e);if(r>=1){let c=this.v+a*d;this.x=this.goal+(d+c*e)*i,this.v=(this.v-c*a*e)*i}else{let c=a*Math.sqrt(1-r*r),h=(this.v+r*a*d)/c,[m,y]=[Math.cos(c*e),Math.sin(c*e)];this.x=this.goal+i*(d*m+h*y),this.v=i*((h*c-r*a*d)*m-(d*c+r*a*h)*y)}return!0}};function Mt(t){let e=Z,o=e+A,a=Math.sqrt((t+e)**2-o**2),r=s(a*t/(t+e)),d=s(-o*t/(t+e)),i=k.w/2,c=k.h-A,h=`A${H} ${H} 0 0 1`;return`M${-i+H} -${A}H${-s(a)}A${e} ${e} 0 0 0 ${-r} ${d}A${t} ${t} 0 0 1 ${r} ${d}A${e} ${e} 0 0 0 ${s(a)} ${-A}H${i-H}${h} ${i} ${H-A}V${c-H}${h} ${i-H} ${c}H${-i+H}${h} ${-i} ${c-H}V${H-A}${h} ${-i+H} ${-A}Z`}var Vt=Mt(Z),wt=Mt(g);function kt(t,e){if(t<=0)return"";let o=Math.min(Math.PI,t),a=Math.min(Y,e*o/3),r=o-Math.asin(a/(e-a)),d=Math.sqrt(e*(e-2*a)),i=(c,h)=>`${s(-c*Math.cos(h))} ${s(-c*Math.sin(h))}`;return`M0 0H${-e}A${e} ${e} 0 0 1 ${i(e,r)}A${a} ${a} 0 0 1 ${i(d,o)}Z`}var Ft=0;function Et(){let t=`arcsurf${++Ft}`,e=o=>`url(#${t}-${o})`;return`<svg class="arc-body" aria-hidden="true" focusable="false" viewBox="${-k.w/2} ${-g} ${k.w} ${K}">
<defs>
<linearGradient id="${t}-tray" gradientUnits="userSpaceOnUse" x1="0" y1="${-g}" x2="0" y2="${k.h-A}"><stop stop-color="var(--arc-rim)" /><stop offset=".125" stop-color="var(--arc-base)" /><stop offset="1" stop-color="var(--arc-base)" /></linearGradient>
<linearGradient id="${t}-sheet" x1="0" y1="0" x2="1" y2="0.4"><stop stop-color="var(--arc-base)" /><stop offset=".8" stop-color="var(--primary)" /><stop offset="1" stop-color="var(--arc-glint)" /></linearGradient>
<radialGradient id="${t}-ice" data-ice="" cx=".5" cy=".96" r="1.05"><stop stop-color="var(--primary)" /><stop offset=".55" stop-color="var(--arc-ice)" /><stop offset=".93" stop-color="var(--arc-glass)" /><stop offset="1" stop-color="var(--arc-glint)" /></radialGradient>
<linearGradient id="${t}-lip" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--arc-glint)" /><stop offset="1" stop-color="var(--primary)" stop-opacity=".35" /></linearGradient>
<radialGradient id="${t}-wave"><stop offset=".65" stop-color="var(--primary)" stop-opacity="0" /><stop offset=".94" stop-color="var(--primary)" stop-opacity=".65" /><stop offset=".97" stop-color="var(--arc-glint)" /><stop offset="1" stop-color="var(--arc-glint)" stop-opacity="0" /></radialGradient>
<clipPath id="${t}-reveal"><path data-sweep="" /></clipPath>
<clipPath id="${t}-top"><rect x="${-k.w/2}" y="${-g}" width="${k.w}" height="${g-A}" /></clipPath>
<clipPath id="${t}-outline"><path d="${wt}" /></clipPath>
</defs>
<g clip-path="${e("top")}" stroke="var(--arc-glint)" stroke-width=".8"><path data-sheet="" fill="${e("sheet")}" opacity=".53" /><path data-sheet="" fill="${e("sheet")}" /></g>
<path d="${Vt}" fill="var(--arc-base)" stroke="var(--arc-rim)" stroke-width="1" />
<g clip-path="${e("reveal")}"><path d="${wt}" fill="${e("tray")}" stroke="var(--arc-rim)" stroke-width="1" /></g>
<g clip-path="${e("outline")}"><circle data-wave="" fill="${e("wave")}" opacity="0" /><g clip-path="${e("top")}"><path data-cone="" opacity="0" d="M0 -7L-26 -52Q-36 -71 -13 -74A${Q} ${Q} 0 0 1 13 -74Q36 -71 26 -52Z" fill="${e("ice")}" stroke="${e("lip")}" stroke-width="1.3" /></g></g>
</svg>`}function Lt(t){let e=t.querySelectorAll("[data-sheet]"),o=t.querySelector("[data-sweep]"),a=t.querySelector("[data-cone]"),r=t.querySelector("[data-wave]"),d=t.querySelector("[data-ice]");return({turn:i,out:c,angle:h,amount:m,press:y,lit:p,power:v})=>{e.forEach((M,E)=>{M.setAttribute("d",kt(i[E],c[E]))}),o?.setAttribute("d",kt(i[2],c[2]*1.6));let b=(P-8+(Q-P+8)*m)/Q;a?.setAttribute("transform",`rotate(${s(90-h*180/Math.PI)}) scale(${s(b)})`),a?.setAttribute("opacity",String(s(m))),d?.setAttribute("r",String(s(1.05+y*.6))),r?.setAttribute("r",String(s(p))),r?.setAttribute("opacity",String(s(v*.4)))}}var D=t=>t*5.2/(2*Math.PI),Bt=D(.56),Nt=D(.32),zt=.7,At=D(.5),St=D(.34),_=D(.3),tt={time:D(.7),damp:.58},Qt=D(.45);function It(t){let e=t.querySelector(":scope > svg[data-icon]");return{element:t,pose:e?yt(e):null,compass:e?.dataset.icon==="explore",fill:new T(0),turns:new T(0),spinning:!1,x:new T(0),y:new T(0),near:new T(0),held:new T(0),tip:{x:0,y:0},light:t.querySelector(".arc-light i"),dent:t.querySelector(".arc-dent"),sunk:t.querySelector(".arc-sunk"),drop:t.querySelector(".arc-drop")}}function Ut(t){let{fill:e,turns:o,x:a,y:r,near:d,light:i,dent:c,sunk:h,drop:m,tip:y}=t;if(t.pose?.(e.x,o.x,{x:a.x,y:r.x,near:d.x}),!i||!c||!h||!m)return;let p=e.x,v=t.held.x;i.style.transform=`translate(${s(y.x*.5*(1-p))}px, ${s((1-Math.max(p,.42*v))*100)}%)`,i.style.opacity=Math.min(1,.5+2*p*(1-p)+.45*v).toFixed(3),c.style.transform=`translate(${y.x.toFixed(1)}px, ${y.y.toFixed(1)}px)`,c.style.opacity=h.style.opacity=v.toFixed(3),m.style.opacity=(1-v).toFixed(3)}function jt({element:t},e,o,a){let r=e-a,d=o*Math.cos(r),i=-o*Math.sin(r);t.style.visibility=r<Math.PI+.5?"":"hidden",t.style.transform=`translate(${s(d)}px, ${s(i)}px) rotate(${a.toFixed(4)}rad)`}function Zt(t,e,o){let a=e&&t.drop?.getBoundingClientRect(),r=a?Math.max(1,a.width)/q*(30/24):1,d=a&&e?(e.x-a.left-a.width/2)/r:0,i=a&&e?(e.y-a.top-a.height/2)/r:0,c=Math.hypot(d,i),h=a?z(1.5-c/74):0;if(t.near.to(h,_),h&&(t.x.to(d,_),t.y.to(i,_)),!o)return;let{turns:m}=t;m.x===m.goal&&m.v===0&&(t.spinning=!1);let y=p=>t.spinning?m.to(p,tt.time,tt.damp):m.to(p,Qt);if(h<.15)y(Math.round(m.goal));else if(c>3.5){let p=Math.atan2(d,-i)/Math.PI-.25-m.goal;y(m.goal+p-Math.round(p))}}function Pt(t,e){let o=Lt(t),a=t.querySelector(".arc-plus path"),r=Array.from(t.querySelectorAll(".arc-side > .arc-tile"),It),d=Array.from(t.querySelectorAll(".arc-tools > [data-rider]"),It),i=[...r,...d],c=V.map(()=>new T(e?1:0)),h=new T(V[1].at),m=new T(0),y=new T(0),p=[h,m,y,...i.flatMap(l=>[l.fill,l.held,l.turns,l.x,l.y,l.near])],v=e,b=!1,M=-1,E=1,S=0,O=0,I=l=>l.x*(Math.PI+J),G=()=>I(c[2])-(Math.PI+J);function n(l){let x=c[2].x,u=!1,w=v?1:0;for(let ot of v?[0,1,2]:[2,1,0]){let U=c[ot];U.to(w,v?Bt:Nt),U.step(l,b)&&(u=!0),w=U.x}E=Math.min(1,E+l/zt),v&&!b&&x<st&&c[2].x>=st&&(E=0);let R=M>=0&&v&&I(c[2])>Math.PI-V[M].at+C/2;return m.to(R?1:0,D(R?.34:.26)),u||E<1}function f(){let l=G(),x=c.map((u,w)=>F(Z-8,g-5*(2-w),1-(1-z(u.x/.5))**3));for(let u of i)Ut(u);d.forEach((u,w)=>{jt(u,V[w].at,bt*x[2]/g,l)}),a?.setAttribute("transform",`rotate(${s(c[1].x*135)} 12 12)`),o({turn:c.map(I),out:x,angle:h.x-l,amount:m.x,press:y.x,lit:F(P-6,g+60,1-(1-E)**2),power:Math.min(1,E*9)*(1-E)**.7})}function L(l){S=0;let x=z((l-O)/1e3,0,.034);O=l;let u=n(x);for(let w of p)w.step(x,b)&&(u=!0);f(),u&&(S=requestAnimationFrame(L))}function $(){S||(O=performance.now(),S=requestAnimationFrame(L))}function N(){cancelAnimationFrame(S),L(performance.now())}function ft(l){l.spinning=!0,l.turns.to(l.turns.goal+(l.compass?2:1),tt.time,tt.damp),$()}return{open(l,x){if(E=1,v=l,b=x,b){for(let u of i)u.near.set(0);for(let u of i)u.compass&&u.turns.set(Math.round(u.turns.goal));N()}else $()},toolAt(l,x){let u=t.getBoundingClientRect(),w=Math.max(1,u.width)/k.w,R=(l.x-u.left)/w-k.w/2,ot=A-(l.y-u.top)/w,U=Math.atan2(ot,R)+G();return U<0?x:z(2-Math.floor(U/C),0,2)},point(l,x=!1){if(l>=0){l!==M&&!x&&!b&&ft(d[l]);let u=V[l].at;m.x<.02&&h.set(u),h.to(u,_)}if(M=l,d.forEach((u,w)=>{u.fill.to(w===l?1:0,w===l?At:St)}),x&&c[2].x<1){for(let u of c)u.set(1);N()}else $()},look(l){b||(r.forEach(x=>{Zt(x,l,x.compass)}),$())},press(l){y.to(l?1:0,D(l?.3:.4)),$()},hold(l,x){let u=r[l];if(x&&u.drop){let w=u.drop.getBoundingClientRect(),R=Math.max(1,w.width)/q;u.tip={x:(x.x-w.left)/R-q/2,y:(x.y-w.top)/R-q/2}}u.held.to(x?1:0,D(x?.12:.5)),$()},touch(l){ft(r[l])},choose(l,x){r.forEach((u,w)=>{let R=w===l?1:0;x?u.fill.set(R):u.fill.to(R,R?At:St)}),x?N():$()},free(){cancelAnimationFrame(S)}}}var Tt=`
.arc {
  --primary: #fc6e20;
  --primary-foreground: #fff;
  --background: var(--page, #fafafa);
  --foreground: var(--text, #1d1d1f);
  --muted-foreground: var(--muted, #6e6e73);
  --card: #141416;
  --border: var(--line, rgb(255 255 255 / .1));
  container-type:inline-size; pointer-events:none; position: relative;
  overflow: clip; overflow-clip-margin: 10px;
  --arc-ink: var(--muted-foreground);
  --arc-ink-on: var(--foreground);
  --arc-lit: var(--primary);
  --arc-paper: var(--background);
  --arc-focus: var(--foreground);
  --arc-base: color-mix(in oklab, var(--primary) 9%, var(--background));
  --arc-rim: color-mix(in oklab, var(--primary) 21%, var(--background));
  --arc-glint: color-mix(in oklab, var(--background) 88%, white);
  --arc-glass: color-mix(in oklab, var(--primary) 6%, var(--arc-glint));
  --arc-ice: color-mix(in oklab, var(--primary) 40%, var(--background));
  --arc-shadow: color-mix(in oklab, var(--primary) 18%, transparent);
  --arc-glow: radial-gradient(64% 100% at 50% 100%, color-mix(in oklab,var(--primary) 75%,transparent),var(--arc-shadow) 65%,transparent);
  --arc-sunk: inset 0 5px 9px -1px var(--arc-shadow), inset 0 0 0 .5px var(--arc-rim);
  --arc-dent: radial-gradient(closest-side,var(--arc-shadow), transparent);
  --arc-tile: linear-gradient(var(--arc-glint),var(--background) 35%,var(--arc-base));
  --arc-tile-edge: inset 0 0 5px 2px var(--arc-glint);
  --arc-drop: 0 5px 8px -2px var(--arc-shadow), 0 1px 2px var(--arc-shadow);
  --arc-plus-drop: 0 6px 10px -2px var(--arc-shadow), 0 1px 2px var(--arc-shadow);
  min-width: 0; width: 100%; max-width: ${k.w}px; aspect-ratio: ${k.w}/${K};
  display:grid;grid-template-columns:100%;align-items:end;justify-items:center;
  user-select:none;-webkit-tap-highlight-color:transparent;
}
html[data-theme="dark"] .arc {
  --arc-glass: color-mix(in oklab,var(--primary) 23%,var(--card));
  --arc-ice: color-mix(in oklab,var(--primary) 67%,var(--card));
  --arc-base: color-mix(in oklab,var(--primary) 5%,var(--card));
  --arc-rim: color-mix(in oklab,var(--primary) 16%,var(--card));
  --arc-glint: color-mix(in oklab,var(--foreground) 22%,var(--card));
  --arc-shadow: rgb(0 0 0 / .48);
  --arc-tile: linear-gradient(var(--arc-rim),var(--arc-base) 70%);
  --arc-tile-edge: inset 0 1px 0 var(--arc-glint), inset 0 0 5px 1px var(--border);
}
.arc button, .arc .arc-tile { text-decoration:none; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; outline: none; touch-action: manipulation; }
.arc svg { display: block; overflow: visible; }

.arc-dock {
  pointer-events:auto; position: relative; box-sizing: border-box; flex: none;
  width: ${k.w}px; height: ${k.h}px; padding: ${B}px;
  display: flex; justify-content: space-between;
  transform-origin:center bottom;
  /* atan2 gives the same ratio in browsers without length division. */
  transform:scale(min(1,tan(atan2(100cqi,${k.w}px))));
  transform:scale(min(1,calc(100cqi / ${k.w}px)));
}
.arc-body {position:absolute;left:0;bottom:0;width:100%;height:${K}px;pointer-events:none;filter:drop-shadow(0 3px 3px var(--arc-shadow));}
.arc-side { display: flex; gap: ${it}px; }

.arc .arc-tile {
  position: relative; display: grid; place-items: center;
  width: ${q}px; height: ${q}px; border-radius: ${Y}px;
  color: var(--arc-ink); background: var(--arc-tile); isolation: isolate;
  transition: color 150ms cubic-bezier(0.16, 1, 0.3, 1);
}
/* On its own, so that it can close up under a finger. */
.arc-drop { position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: var(--arc-drop); }
/* Pressed, it lies level with the tray, whose edge now shades it from above. */
.arc-sunk { position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--arc-sunk); opacity: 0; }
/* Where the finger is, it gives way most. */
.arc-dent { position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px; border-radius: 50%; background: var(--arc-dent); opacity: 0; }
/* Light from below, kept inside the tile. Its edge is laid over the light. */
.arc-light { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
.arc-light i { position: absolute; inset: 0 -30%; background: var(--arc-glow); transform: translateY(100%); }
.arc-light::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--arc-tile-edge); }
.arc-tile svg { position: relative; width: 30px; height: 30px; }
.arc-tools [data-rider] svg { width: 26px; height: 26px; }

.arc .arc-plus {
  position: absolute; z-index: 2; left: calc(50% - ${P}px); top: ${A-P}px; overflow: hidden;
  display: grid; place-items: center;
  width: ${2*P}px; height: ${2*P}px; border-radius: 50%; color: var(--primary-foreground);
  background: linear-gradient(color-mix(in oklab, var(--primary), white 23%),var(--primary) 88%);
  box-shadow: inset 0 0 5px 2px rgb(255 255 255 / .26), var(--arc-plus-drop);
}
.arc .arc-plus::before { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent, rgb(255 255 255 / .22) 45%, rgb(255 255 255 / .6)); transform: translateY(100%); transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1); }
.arc .arc-plus:active::before { transform: none; transition-duration: 160ms; }
.arc-plus svg { position: relative; width: 28px; height: 28px; }

.arc .arc-tile:focus-visible, .arc .arc-plus:focus-visible { outline: 2px solid var(--arc-focus); outline-offset: 2px; }

/* Cut off along the bar's top edge, where the sheet goes under. */
.arc-tools { pointer-events:none; padding:0; margin:0; border:0; min-width:0; position: absolute; left: calc(50% - ${g}px); top: -${g-A}px; width: ${2*g}px; height: ${g-A}px; overflow: hidden; }
.arc-tools[aria-hidden="false"] .arc-tool {pointer-events:auto}
.arc .arc-custom {position:relative;display:grid;place-items:center}
.arc .arc-tile[aria-current] {color:var(--arc-ink-on)}
.arc .arc-tool { position: absolute; left: 0; top: 0; width: ${2*g}px; height: ${g}px; }
@media (hover: hover) and (pointer: fine) {
  .arc .arc-tile:hover { color: var(--arc-ink-on); }
}
.arc-tools [data-rider] { display:grid;place-items:center;width:26px;height:26px;
  position: absolute; left: ${g-13}px; top: ${g-13}px; pointer-events: none; color: var(--arc-ink); }
.arc-tool:focus-visible + [data-rider] { outline: 2px solid var(--arc-focus); outline-offset: 3px; border-radius: 50%; }

@media (prefers-reduced-motion: reduce) {
 .arc .arc-plus::before {display:none}
 .arc .arc-tile {transition:none}
}

/* Site placement: fixed at the foot of the screen on phones, centred, inside the safe area. */
.arc-dock-mount {
  position: fixed; z-index: 101; left: 0; right: 0;
  bottom: calc(8px + env(safe-area-inset-bottom, 0px));
  display: flex; justify-content: center; padding-inline: 8px;
  pointer-events: none;
}
/* The Updates count, as on the old tab bar. */
.arc .arc-tile[data-badge]::after {
  content: attr(data-badge); position: absolute; top: 5px; right: 5px; z-index: 2;
  min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 999px;
  background: var(--primary); color: #fff; font: 600 11px/18px var(--site-font, system-ui); text-align: center;
  box-shadow: 0 0 0 2px var(--arc-paper);
}
@media print { .arc-dock-mount { display: none; } }
`;var W="https://avhishek.in",at=[{id:"home",label:"Home",icon:"home",href:W+"/"},{id:"reviews",label:"Reviews",icon:"reviews",href:W+"/card-reviews",nav:"reviews"},{id:"updates",label:"Updates",icon:"updates",href:W+"/updates",nav:"updates"},{id:"support",label:"Support",icon:"support",href:W+"/bank-support",nav:"support"}],X=[{id:"search",label:"Search the site",icon:"search"},{id:"explore",label:"Explore my cards and tools",icon:"explore"},{id:"pay",label:"Pay your card bill",icon:"pay"}],rt=document.documentElement,Rt=window.matchMedia("(max-width: 640px)"),ht=window.matchMedia("(prefers-reduced-motion: reduce)"),Ht=window.matchMedia("(hover: hover) and (pointer: fine)");function Yt(t){let o=t?.querySelector(':scope > a[aria-current]:not([aria-current="false"])')?.dataset.nav;return o?at.findIndex(r=>r.nav===o):!location.hostname.startsWith("cards.")&&/^\/(home(\.html)?)?$/.test(location.pathname)?0:-1}function Ot(t,e){let o=t.key==="ArrowRight"?1:t.key==="ArrowLeft"?-1:0;if(!o)return;let a=t.currentTarget.closest("nav"),r=Array.from(a.querySelectorAll(e));t.preventDefault(),r[(r.indexOf(t.currentTarget)+o+r.length)%r.length].focus()}function Kt(){let t=document.querySelector("body.unified-navbar .topbar-links");if(!t)return null;let e=Yt(t),o=document.createElement("style");o.textContent=Tt,document.head.append(o);let a=document.createElement("div");a.className="arc-dock-mount";let r=(n,f)=>`<a class="arc-tile" href="${n.href}" data-tab="${n.id}"${n.nav?` data-nav="${n.nav}"`:""} aria-label="${n.label}"${f===e?' aria-current="page"':""}><span class="arc-drop" aria-hidden="true"></span><span class="arc-light" aria-hidden="true"><i></i><b class="arc-dent"></b></span><span class="arc-sunk" aria-hidden="true"></span>`+ut(n.icon,f===e)+"</a>",d=V.map(({at:n},f)=>`<button type="button" class="arc-tool" data-tool="${X[f].id}" aria-label="${X[f].label}" style="clip-path:${vt(n).replace(/"/g,"'")}" disabled></button><span data-rider="" aria-hidden="true">${ut(X[f].icon)}</span>`).join("");a.innerHTML=`<div class="arc"><nav class="arc-dock" aria-label="${t.getAttribute("aria-label")||"Main sections"}">`+Et()+`<div class="arc-side">${at.slice(0,2).map((n,f)=>r(n,f)).join("")}</div><button type="button" class="arc-plus" aria-expanded="false" aria-controls="arcDockTools" aria-label="Quick actions: search, explore, pay bill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5.4V18.6M5.4 12H18.6" /></svg></button><fieldset id="arcDockTools" class="arc-tools" aria-label="Quick actions" aria-hidden="true" inert>${d}</fieldset><div class="arc-side">${at.slice(2).map((n,f)=>r(n,f+2)).join("")}</div></nav></div>`,document.body.append(a);let i=a.querySelector(".arc-dock"),c=a.querySelector(".arc-plus"),h=a.querySelector(".arc-tools"),m=Array.from(i.querySelectorAll("[data-tab]")),y=Array.from(h.querySelectorAll("[data-tool]")),p=Pt(i,!1),v=ht.matches,b=!1,M=null;p.choose(e,!0),p.open(!1,v);let E=n=>{n!==b&&(b=n,c.setAttribute("aria-expanded",String(b)),c.setAttribute("aria-label",b?"Close quick actions":"Quick actions: search, explore, pay bill"),h.setAttribute("aria-hidden",String(!b)),h.inert=!b,y.forEach(f=>f.disabled=!b),p.open(b,v))},S=()=>{h.contains(document.activeElement)&&c.focus({preventScroll:!0}),p.point(-1),p.press(!1),E(!1)};addEventListener("keydown",n=>{b&&n.key==="Escape"&&(n.preventDefault(),S())}),addEventListener("pointerdown",n=>{b&&!i.contains(n.target)&&S()},!0),addEventListener("focusin",n=>{b&&!i.contains(n.target)&&S()}),ht.addEventListener("change",()=>{v=ht.matches,p.open(b,v)}),i.addEventListener("keydown",()=>M=null,!0),i.addEventListener("pointermove",n=>{Ht.matches&&n.pointerType==="mouse"&&p.look({x:n.clientX,y:n.clientY})}),i.addEventListener("pointerleave",()=>p.look(null)),m.forEach((n,f)=>{let L=()=>p.hold(f);n.addEventListener("pointerdown",$=>p.hold(f,{x:$.clientX,y:$.clientY})),n.addEventListener("pointerup",L),n.addEventListener("pointerleave",L),n.addEventListener("pointercancel",L),n.addEventListener("keydown",$=>Ot($,"[data-tab]")),n.addEventListener("click",$=>{$.metaKey||$.ctrlKey||$.shiftKey||$.altKey||$.button!==0||(b&&S(),m.forEach(N=>N===n?N.setAttribute("aria-current","page"):N.removeAttribute("aria-current")),p.choose(f,v),$.detail&&!v&&p.touch(f))})}),c.addEventListener("click",()=>b?S():E(!0));let O=n=>{n==="search"?document.querySelector(".site-search-btn")?.click():n==="explore"?document.querySelector(".nav-tools-toggle")?.click():n==="pay"&&(location.href=W+"/pay-credit-card-bill")};y.forEach((n,f)=>{n.addEventListener("pointerenter",L=>{Ht.matches&&L.pointerType==="mouse"&&p.point(f)}),n.addEventListener("pointerleave",()=>{p.point(-1),p.press(!1)}),n.addEventListener("pointerdown",L=>{let $=p.toolAt({x:L.clientX,y:L.clientY},f)??f;M=$,p.point($),p.press(!0)}),n.addEventListener("pointercancel",()=>{M=null,p.point(-1),p.press(!1)}),n.addEventListener("focus",()=>{M===null&&p.point(f,!0)}),n.addEventListener("blur",()=>p.point(-1)),n.addEventListener("click",L=>{let $=M??f;M=null,S(),L.stopPropagation(),setTimeout(()=>O(X[$].id),0)}),n.addEventListener("keydown",L=>Ot(L,"[data-tool]"))});let I=t.querySelector(':scope > a[data-nav="updates"]'),G=m.find(n=>n.dataset.tab==="updates");if(I&&G){let n=()=>{I.dataset.badge?G.dataset.badge=I.dataset.badge:delete G.dataset.badge};new MutationObserver(n).observe(I,{attributes:!0,attributeFilter:["data-badge"]}),n()}return a}var et=null;function mt(){if(!(et||!Rt.matches))try{et=Kt(),et?rt.classList.add("arc-dock-on"):rt.classList.add("arc-dock-off")}catch(t){rt.classList.add("arc-dock-off"),et?.remove(),console.error(t)}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",mt,{once:!0}):mt();Rt.addEventListener("change",mt);(gt.length!==at.length||V.length!==X.length)&&rt.classList.add("arc-dock-off");
