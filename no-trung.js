// Cảnh nở trứng của Đảo kho báu. Chỉ vẽ và chạy hoạt ảnh, không đổi túi đồ hay thú của người chơi.
// makeHatch(cv,{sprite,pet3d,tone,calm,lite}) trả về {start(o), tap(), step(dt), on()}.
//   sprite(id): ảnh 2D của thú (khi máy không có WebGL); pet3d(id,pose,w,h): canvas 3D nền trong, hoặc null.
function makeHatch(cv,{sprite,pet3d,tone,calm,lite}){
const X=cv.getContext('2d'),TAU=6.2832,rnd=(a=1,b=0)=>b+Math.random()*(a-b),cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>1-(1-cl(v))**3,spring=t=>t<=0?0:1-Math.exp(-6*t)*Math.cos(11*t);
// theo bậc: 1 thường, 2 hiếm, 3 sử thi, 4 huyền thoại, 5 thú đế
const CHARGE=[0,.25,.7,1.3,1.7,2.7],SHOW=[0,1.1,1.6,2.3,3,4.6],BG=[0,['#ffeec0','#eeb765'],['#c4ebff','#2f78bd'],['#a874ea','#25104c'],['#a86a12','#1c0d02'],['#5a1030','#070210']],
TC=[0,['#ffffff','#ffd76a'],['#8fdcff','#ffffff'],['#e08bff','#8fd0ff'],['#ffd23f','#fff3b0'],['#ff5a3a','#ffd23f','#ff8fd0']],
KIND={19:'fire',20:'fire',18:'ice',17:'ice',16:'ice',6:'ice',14:'leaf',12:'leaf',5:'sea',15:'sea',0:'sea',4:'sea',23:'rainbow',8:'rainbow',22:'light',21:'rainbow'},
KC={fire:['#ff3a12','#ff8a1a','#ffd23f'],ice:['#ffffff','#a9e6ff','#5bbcf0'],leaf:['#8be05a','#3fae57','#ffe98a'],sea:['#7ff0de','#2fb6d8','#ffffff'],rainbow:['#ff6fa8','#ffd23f','#7fe884','#6fc4ff','#c99bff'],light:['#ffffff','#ffe68a','#cfe0ff'],star:['#ffffff','#ffe68a']};
let H=null,W=0,HH=0,u=1,cx=0,gy=0,time=0;
const EGG=new Path2D('M24 3q16 8 16 25 0 17-16 17T8 28Q8 11 24 3z'),ZIG=[[7,26],[11,22],[15,28],[19,22],[24,28],[29,21],[33,27],[37,22],[41,26]];
// vết nứt: đường răng cưa chính lan từ giữa ra hai bên, rồi các nhánh
function cracks(){const L=[ZIG.slice(3,6),ZIG.slice(2,7),ZIG.slice(1,8),ZIG];const br=[[4,-1],[2,1],[6,1],[3,-1],[5,1],[1,-1],[7,-1]].map(([i,s])=>{let[x,y]=ZIG[i];const o=[[x,y]];for(let k=0;k<4;k++){x+=rnd(3,-3);y+=s*rnd(4.4,2.4);o.push([x,y])}return o});return{L,br}}
function eggArt([a,b,k]){const c=document.createElement('canvas');const q=lite?480:768;c.width=c.height=q;const x=c.getContext('2d');x.scale(q/48,q/48);x.save();x.clip(EGG);
 const g=x.createRadialGradient(17,14,2,24,26,24);g.addColorStop(0,'#fff');g.addColorStop(.18,a);g.addColorStop(.72,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,48,48);
 x.fillStyle=k;for(const[p,q,r,s]of[[17,20,3.6,.9],[29,30,4.7,1],[15,33,2.9,.9],[30,15,2.6,.8],[23,39.5,2.8,.6],[36,23,2.4,1.2],[23,10,1.8,.7]]){x.globalAlpha=.9;x.beginPath();x.ellipse(p,q,r,r*s,.3,0,TAU);x.fill()}x.globalAlpha=1;
 const d=x.createLinearGradient(24,24,42,44);d.addColorStop(0,'#0000');d.addColorStop(1,'#0006');x.fillStyle=d;x.fillRect(0,0,48,48);const rl=x.createLinearGradient(8,46,16,38);rl.addColorStop(0,'#fff7');rl.addColorStop(1,'#fff0');x.fillStyle=rl;x.fillRect(0,30,20,18);
 x.globalAlpha=.75;x.fillStyle='#fff';x.beginPath();x.ellipse(17.5,13.5,2.5,4.6,.55,0,TAU);x.fill();x.restore();return c}
function start({pet,r,colors}){H={pet,r,need:[0,3,3,4,5,6][r],n:0,t:-1,sh:0,sq:0,P:[],R:[],cr:cracks(),art:eggArt(colors),col:colors,k:KC[KIND[pet]]?KIND[pet]:'star',bolt:0,B:[],born:time,ev:{}};tone(300,420,.12)}
const add=(n,f)=>{for(let i=0;i<n&&H.P.length<(lite?300:620);i++)H.P.push(Object.assign({x:0,y:0,vx:0,vy:0,g:0,l:1,m:1,s:.08,a:rnd(TAU),va:rnd(6,-6),k:H.k,c:0},f(i,n)))};
const burst=(n,v,o={})=>add(n,()=>{const a=rnd(TAU),q=v*(r5()+(1-r5())*Math.sqrt(Math.random())),l=rnd(1.5,.6);return{y:-1,vx:Math.cos(a)*q,vy:Math.sin(a)*q-v*.2,g:2.2,l,m:l,s:rnd(.16,.05),...o}});
const r5=()=>H.r>3?.5:.2;
const ring=(c,d=0,w=.12,s=5)=>H.R.push({t:-d,c,w,s});
function tap(){if(!H||H.t>=0)return false;H.n++;H.sh=1;H.sq=1;const d=H.n/H.need;tone(170+H.n*45,60,.09,'square',.09);tone(1500+H.n*200,700,.05,'sawtooth',.03);
 add(7+H.r*3,()=>{const a=rnd(TAU);return{x:Math.cos(a)*.5,y:-1+Math.sin(a)*.5,vx:Math.cos(a)*rnd(3,1),vy:Math.sin(a)*2-1.6,g:9,l:.7,m:.7,s:rnd(.11,.05),k:'shell',c:rnd(3)|0}});if(H.r>1)burst(H.r*5*d,2.4,{l:.6,m:.6,g:0});if(H.r>2)ring(TC[H.r][0],0,.07,2.2);
 if(H.n>=H.need){H.t=0;if(H.r>1)tone(90,H.r>3?900:600,CHARGE[H.r],'sawtooth',.05);if(H.r>3)tone(45,120,CHARGE[H.r],'square',.05)}return H.t>=0}
function zig(x,y,X2,Y2,w,c){const n=9,p=[[x,y]];for(let i=1;i<n;i++){const t=i/n;p.push([x+(X2-x)*t+rnd(.32,-.32),y+(Y2-y)*t+rnd(.18,-.18)])}p.push([X2,Y2]);return{p,w,c,l:.2}}
// tư thế thú sau khi vỏ vỡ: s giây kể từ lúc vỡ
function pose(r,s){const o={x:0,y:0,s:1,ry:.45,rx:.1,rz:0,fl:4,z:0},hop=(a,b,h)=>s>a&&s<b?Math.sin((s-a)/(b-a)*3.1416)*h:0;
 if(r===1){o.s=spring(s);o.y=hop(.35,.62,.35)+hop(.7,.95,.25)}
 else if(r===2){o.s=spring(s);o.ry=.45+(1-ease(s/.9))*-TAU;o.y=hop(.05,.75,.95)+hop(.95,1.25,.35)}
 else if(r===3){const k=cl(s/1.05);o.s=.25+.75*ease(s/.35);o.y=Math.sin(k*3.1416)*2.1;o.ry=.45-(1-ease(k))*TAU*2;o.rx=.1-Math.sin(k*TAU)*.3;if(s>1.05)o.s=1+Math.exp(-(s-1.05)*7)*Math.sin((s-1.05)*22)*.14;o.y+=hop(1.5,1.85,.4)}
 else{const d=r===5?1.05:0,q=s-d,T=r===5?2.1:1.65,k=cl(q/T),a=k*TAU*(r===5?2:1);
  if(q<0){o.dark=1;o.s=1.5+s*.35;o.ry=.7;o.fl=5;o.y=.1+s*.12;return o} // thú đế: hiện bóng đen khổng lồ trước
  const out=Math.sin(k*3.1416);o.x=Math.sin(a)*out*1.75;o.y=out*1.75+Math.sin(a*2)*out*.25;o.s=(r===5?1.02:.95)*(.4+.6*ease(q/.3))*(1+Math.cos(a)*out*-.38);o.ry=.45+a+(k<1?1.2*out:0);o.rz=-Math.sin(a)*out*.28;o.rx=.1-out*.15;o.fl=k<1?15:4;
  if(k>=1){const e=q-T;o.s=(r===5?1.12:1.02)*(1+Math.exp(-e*4)*Math.sin(e*20)*.16);o.rx=.1-hopR(e)*.35;o.y+=Math.abs(Math.sin(e*2.4))*.1}}
 return o}
const hopR=e=>e>.15&&e<1?Math.sin((e-.15)/.85*3.1416):0;
const once=(k,f)=>{if(!H.ev[k]){H.ev[k]=1;f()}};
function step(dt){
 if(!H)return;time+=dt;const D=Math.min(lite?1.25:2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(cv.width!==(w*D|0)||cv.height!==(h*D|0)){cv.width=w*D|0;cv.height=h*D|0}
 W=w;HH=h;u=Math.min(w/4.4,h/4.5);cx=w/2;gy=h*.5+u*1.0;const r=H.r,T=TC[r],E=KC[H.k],C=CHARGE[r];
 if(H.t>=0)H.t+=dt;const t=H.t,s=t-C,ch=t<0?0:cl(t/C);H.sh=Math.max(0,H.sh-dt*3.2);H.sq=Math.max(0,H.sq-dt*5);
 // ---- sự kiện theo thời gian
 if(t>=0&&s<0){const n=r*r*.9*ch;H.acc=(H.acc||0)+n*dt*7;while(H.acc>1){H.acc--;add(1,()=>{const a=rnd(TAU),q=rnd(3.4,1.8);return{x:Math.cos(a)*q,y:-1+Math.sin(a)*q*.8,vx:-Math.cos(a)*q*1.7+Math.sin(a)*1.6,vy:-Math.sin(a)*q*1.36-Math.cos(a)*1.6,l:.55,m:.55,s:rnd(.1,.04)}})}}
 if(s>=0)once('boom',()=>{H.sh=calm?0:[0,.3,.6,1.2,1.7,2.4][r];burst([0,26,60,110,170,260][r],[0,3.4,5,6.5,8,9.5][r]);if(r>1)add(r*8,()=>({x:0,y:-1,vx:rnd(5,-5),vy:rnd(-1,-6),g:5,l:1.8,m:1.8,k:'star',s:rnd(.16,.08)}));add(16,()=>({y:-1,vx:rnd(5,-5),vy:rnd(0,-6),g:10,l:1.2,m:1.2,k:'shell',c:rnd(3)|0,s:rnd(.2,.08)}));for(let i=0;i<r;i++)ring(T[i%T.length],i*.14,.09+r*.03,4+r);tone(r>3?110:180,40,.5+r*.1,'sawtooth',.1);[0,4,7,12,16,19].slice(0,r+1).forEach((n,i)=>tone(392*2**(n/12),392*2**(n/12),.35,'triangle',.11,.05+i*.09))});
 if(r===3&&s>=1.05)once('land',()=>{H.sh=calm?0:.8;ring(T[0],0,.12,4);ring(T[1],.12,.08,5);burst(30,4,{y:-.05});tone(120,40,.3,'square',.09)});
 const L=r===5?3.15:1.65;if(r>3&&s>=L)once('land',()=>{H.sh=calm?0:r===5?2:1.2;for(let i=0;i<r-1;i++)ring(T[i%T.length],i*.16,.14,6+i);burst(r===5?170:70,r===5?8:5.5,{y:-.4});tone(r===5?70:110,30,.7,'sawtooth',.13);[0,7,12,16,19,24].forEach((n,i)=>tone(262*2**(n/12),262*2**(n/12),.6,'triangle',.1,i*.07))});
 if(r===5&&s>=1.05)once('out',()=>{H.sh=calm?0:1.6;burst(140,8.5);ring(T[1],0,.2,7);ring(T[2],.1,.14,8);tone(160,900,.4,'sawtooth',.08)});
 if(r>3&&s>0&&s<L){const q=pose(r,s);add(r===5?4:2,()=>({x:q.x+rnd(.4,-.4),y:-q.y-.6+rnd(.4,-.4),vx:rnd(.6,-.6),vy:rnd(.8,-.4),l:.9,m:.9,s:rnd(.13,.05),b:1}))}
 if(s>0&&r>1){H.amb=(H.amb||0)+dt*(r*r*1.3);while(H.amb>1){H.amb--;add(1,()=>({x:rnd(W/u/2,-W/u/2),y:1.3,vx:rnd(.2,-.2),vy:rnd(-.8,-1.9),l:2.6,m:2.6,s:rnd(.1,.03)}))}}
 // sét: tối đa vài tia mỗi giây, không chớp cả màn hình
 const zap=!calm&&(r>3&&t>=0&&s<0&&ch>.25||r===5&&s>0&&s<1.05);if(zap&&(H.bolt-=dt)<0){H.bolt=r===5?.24:.38;const a=rnd(2.6,-2.6),a2=rnd(2.6,-2.6);H.B.push(zig(a,-4.2,a*.25,-1.5,.055,T[1]),zig(a2,-4.2,a2*.6,.1,.035,T[0]));tone(700,90,.12,'sawtooth',.035)}
 // ---- nền
 X.setTransform(D,0,0,D,0,0);X.globalCompositeOperation='source-over';X.globalAlpha=1;const bg=X.createRadialGradient(cx,gy-u,u*.3,cx,gy-u,Math.hypot(w,h)*.62);bg.addColorStop(0,BG[r][0]);bg.addColorStop(1,BG[r][1]);X.fillStyle=bg;X.fillRect(0,0,w,h);
 if(ch&&r>1){X.fillStyle=`rgba(6,2,20,${.5*ch*(s<0?1:Math.exp(-s*2.2))})`;X.fillRect(0,0,w,h)}
 const sh=H.sh*H.sh*u*.045;X.translate(cx+rnd(sh,-sh),gy+rnd(sh,-sh));X.scale(u,u);
 const glow=(x,y,R,c,a)=>{const g=X.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,c);g.addColorStop(1,c+'00');X.globalAlpha=a;X.fillStyle=g;X.fillRect(x-R,y-R,R*2,R*2);X.globalAlpha=1};
 if(r>2){X.fillStyle='#fff';for(let i=0;i<46;i++){const x=(i*73%97/97-.5)*W/u,y=-((i*41%89)/89)*(gy/u);X.globalAlpha=.25+.45*Math.abs(Math.sin(time*1.3+i));const q=.012+i%4*.007;X.fillRect(x,y,q*2,q*2)}X.globalAlpha=1}
 X.globalCompositeOperation='lighter';
 // tia sáng xoay sau lưng
 const ra=s<0?ch*.35*(r>1):(.35+.5*Math.exp(-s*1.5))*ease(s/.3);if(ra>.01){const n=[0,10,12,14,18,24][r];for(let lay=0;lay<(r>3?2:1);lay++)for(let i=0;i<n;i++){const a=i/n*TAU+time*(lay?-.22:.3)*(1+r*.1),R=lay?5.5:7.5;X.globalAlpha=ra*(lay?.32:.42);const g=X.createRadialGradient(0,-1,.2,0,-1,R);const c=r===5||H.k==='rainbow'&&r>2?[...T,...E][i%(T.length+E.length)]:T[i%T.length];g.addColorStop(0,c);g.addColorStop(1,c+'00');X.fillStyle=g;X.beginPath();X.moveTo(0,-1);X.arc(0,-1,R,a,a+TAU/n*.5);X.fill()}X.globalAlpha=1}
 // cột sáng
 if(r>3&&t>=0){const a=s<0?ch*.35:.35+.65*Math.exp(-s*1.1),q=(r===5?1.15:.8)*(s<0?ch*.5:1+.7*Math.exp(-s*4))*(1+Math.sin(time*17)*.04),g=X.createLinearGradient(-q,0,q,0);g.addColorStop(0,T[0]+'00');g.addColorStop(.35,T[0]);g.addColorStop(.5,'#ffffff');g.addColorStop(.65,T[0]);g.addColorStop(1,T[0]+'00');X.globalAlpha=a*.6;X.fillStyle=g;X.fillRect(-q,-gy/u-1,q*2,gy/u+1.15);X.globalAlpha=1}
 // vòng phép dưới chân
 if(r>3&&t>=0){const a=ease(t/.8),R=(r===5?2.05:1.6)*a;X.save();X.scale(1,.3);X.lineWidth=.045;X.globalAlpha=.85*a;for(const[k,v,c]of[[1,.5,T[0]],[.82,-.8,T[1]],[.45,1.3,T[T.length-1]]]){X.strokeStyle=c;X.beginPath();X.arc(0,0,R*k,0,TAU);X.stroke();if(k<1){const m=k>.6?6:4;X.beginPath();for(let i=0;i<=m*2;i++){const g=i*TAU/m*(m===6?1/3:1/2)+time*v+(i>m?TAU/m/2:0);X[i&&i!==m+1?'lineTo':'moveTo'](Math.cos(g)*R*k,Math.sin(g)*R*k)}X.stroke()}else for(let i=0;i<28;i++){const g=i/28*TAU+time*v;X.beginPath();X.moveTo(Math.cos(g)*R,Math.sin(g)*R);X.lineTo(Math.cos(g)*R*1.09,Math.sin(g)*R*1.09);X.stroke()}}X.restore();glow(0,0,R*1.1,T[0],.3*a)}
 for(const q of H.R){q.t+=dt;if(q.t<0)continue;const k=ease(q.t/.9);X.globalAlpha=(1-k)*.9;X.strokeStyle=q.c;X.lineWidth=q.w*(1-k*.6);X.beginPath();X.ellipse(0,-1+k*.6,q.s*k,q.s*k*(r>2?.62:.9),0,0,TAU);X.stroke()}H.R=H.R.filter(q=>q.t<.9);X.globalAlpha=1;
 if(s>0)glow(0,-1,2.6,T[0],.45);else glow(0,-1,1.5+ch*1.2,r>1?T[0]:'#ffffff',.3+ch*.5+H.n/H.need*.2);
 X.globalCompositeOperation='source-over';
 const solid=r<2,parts=back=>{for(const p of H.P){if(!!p.b!==!!back)continue;p.l-=dt;if(p.l<=0)continue;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.va*dt;if(p.g>0){p.vx*=1-dt*1.2}const k=cl(p.l/p.m),z=p.s*(p.k==='fire'?.4+k:Math.min(1,k*3));X.globalAlpha=Math.min(1,k*2);X.globalCompositeOperation=p.k==='shell'||solid?'source-over':'lighter';const C2=p.k==='shell'?H.col:KC[p.k];const c=p.k==='fire'?C2[k>.66?2:k>.33?1:0]:C2[(p.i??=rnd(C2.length)|0)%C2.length];X.fillStyle=c;X.save();X.translate(p.x,p.y);X.rotate(p.a);X.beginPath();
  if(p.k==='star'||p.k==='light'){for(let i=0;i<8;i++){const a=i*TAU/8,q=i%2?z*.35:z*1.3;X.lineTo(Math.cos(a)*q,Math.sin(a)*q)}}
  else if(p.k==='ice'){X.moveTo(0,-z*1.7);X.lineTo(z*.6,0);X.lineTo(0,z*1.7);X.lineTo(-z*.6,0)}
  else if(p.k==='leaf')X.ellipse(0,0,z*1.5,z*.6,0,0,TAU);
  else if(p.k==='shell'){X.moveTo(-z,-z*.5);X.lineTo(z*.6,-z*.8);X.lineTo(z,z*.5);X.lineTo(-z*.3,z*.8)}
  else X.arc(0,0,z,0,TAU);
  if(p.k==='sea'){X.strokeStyle=c;X.lineWidth=z*.4;X.stroke()}else X.fill();X.restore()}};
 // ổ rơm
 {const a=s<0?1:r>2?cl(1-s*2):1;if(a>0){X.globalAlpha=a*.3;X.fillStyle='#000';X.beginPath();X.ellipse(0,.18,1.35,.2,0,0,TAU);X.fill();X.globalAlpha=a;X.fillStyle='#6b431d';X.beginPath();X.ellipse(0,0,1.22,.34,0,0,TAU);X.fill()}
 // ---- trứng
 const lift=s<0?ease(ch*1.4)*(r>1?.28:.05)*(r>2?1.5:1):0,jit=calm?0:H.sh*.05+(s<0?ch*.035*(1+r*.25):0),rot=Math.sin(time*46)*(H.sh*.1+(s<0?ch*.05:0))*(calm?.3:1)+(t<0?Math.sin(time*2.2)*.025+(Math.sin(time*.9)>.93?Math.sin(time*38)*.06:0):0);
 const egg=(part)=>{X.save();X.scale(1/21,1/21);X.translate(-24,-45);if(part){X.beginPath();const y0=part<0?-4:52;X.moveTo(-4,y0);X.lineTo(-4,26);for(const p of ZIG)X.lineTo(...p);X.lineTo(52,26);X.lineTo(52,y0);X.closePath();X.clip()}X.drawImage(H.art,0,0,48,48);X.restore()};
 if(s<0){X.save();X.translate(rnd(jit,-jit),-lift+.06);X.rotate(rot);const q=H.sq*.09;X.scale(1+q,1-q);egg(0);
  // vết nứt và ánh sáng lọt ra
  const pr=H.n/H.need;if(H.n){X.save();X.scale(1/21,1/21);X.translate(-24,-45);X.save();X.clip(EGG);X.lineJoin='round';X.lineCap='round';const all=[H.cr.L[Math.min(3,Math.ceil(pr*4)-1)],...H.cr.br.slice(0,Math.round(pr*7))],dr=(c,lw,al)=>{X.strokeStyle=c;X.lineWidth=lw;X.globalAlpha=al;for(const l of all){X.beginPath();l.forEach((p,i)=>X[i?'lineTo':'moveTo'](...p));X.stroke()}};
   dr('#3a1d0c',1.5,.85);if(r>1){X.globalCompositeOperation='lighter';dr(T[0],1.7+ch*2.2,.22+.3*pr);dr('#ffffff',.4+ch*1,.5+.5*ch)}else dr('#fff3c4',.5,.9);X.restore();if(ch>0){X.globalCompositeOperation='source-atop'}X.restore();
   if(ch>0&&r>1){X.globalCompositeOperation='lighter';for(let i=0;i<4+r*2;i++){const p=ZIG[1+i%7],x=(p[0]-24)/21,y=(p[1]-45)/21,a=Math.atan2(y+.95,x||.01)+Math.sin(time*3+i)*.25+i,l=ch*(1.2+r*.35);X.globalAlpha=.35*ch;X.fillStyle=T[i%T.length];X.beginPath();X.moveTo(x,y);X.lineTo(x+Math.cos(a-.09)*l,y+Math.sin(a-.09)*l);X.lineTo(x+Math.cos(a+.09)*l,y+Math.sin(a+.09)*l);X.fill()}X.globalAlpha=1;X.globalCompositeOperation='source-over'}}
  X.restore()}
 if(s<0||r<3){const q=s<0?1:cl(1-(s-.6)*2);if(q>0){X.globalAlpha=q;X.strokeStyle='#c98f45';X.lineWidth=.075;X.lineCap='round';for(let i=0;i<26;i++){const a=.15+i/25*2.84,x=Math.cos(a)*1.18,y=Math.sin(a)*.27+.03;X.strokeStyle=['#c98f45','#e6b566','#a06a2c'][i%3];X.beginPath();X.moveTo(x-.2,y+.1-(i%4)*.03);X.lineTo(x+.24,y-.09+(i%5)*.035);X.stroke()}X.globalAlpha=1}}
 // ---- thú
 if(H.P.length)parts(1);X.globalAlpha=1;X.globalCompositeOperation='source-over';
 if(s>=0){const p=pose(r,s);p.t=time;const cvs=pet3d(H.pet,p,w,h);X.save();if(p.dark){X.globalAlpha=1}
  X.globalAlpha=.28;X.fillStyle='#000';X.beginPath();const ss=Math.max(.2,1-p.y*.25);X.ellipse(p.x,.02,.62*ss*p.s,.12*ss*p.s,0,0,TAU);X.fill();X.globalAlpha=1;
  if(cvs){const im=p.dark?shade(cvs):cvs;X.scale(1/u,1/u);X.drawImage(im,-cx,-gy,w,h)}else{const im=sprite(H.pet),fx=Math.cos(p.ry-.45),k=1.75*p.s/im.h;X.translate(p.x,-p.y);X.rotate(p.rz);X.scale(Math.abs(fx)<.15?.15:fx,1);X.drawImage(p.dark?shade(im.k):im.k,-im.w*k/2,-im.h*k,im.w*k,im.h*k)}X.restore();
  // vỏ trứng văng ra hai phía
  if(s<1.3){const f=r>2?1.5:1;for(const q of[-1,1]){X.save();X.globalAlpha=cl(1.3-s,0,1);X.translate(q*s*(1.6+r*.35)*f*(q<0?1:.8),-(q<0?3.6:1.1)*s*f+5.5*s*s);X.translate(0,-1);X.rotate(q*s*4.2);X.translate(0,1);egg(q);X.restore()}}}}
 // ---- lớp trước: sét, hạt, chớp sáng một lần lúc vỡ
 X.globalCompositeOperation='lighter';for(const b of H.B){b.l-=dt;X.globalAlpha=cl(b.l*6);for(const[c,k]of[[b.c,3.2],['#ffffff',1]]){X.strokeStyle=c;X.lineWidth=b.w*k;X.lineJoin='round';X.beginPath();b.p.forEach((p,i)=>X[i?'lineTo':'moveTo'](...p));X.stroke()}}H.B=H.B.filter(b=>b.l>0);
 parts(0);H.P=H.P.filter(p=>p.l>0);X.globalAlpha=1;X.globalCompositeOperation='source-over';
 X.setTransform(D,0,0,D,0,0);if(s>=0&&s<.55){X.globalAlpha=(calm?.25:r>2?.95:.6)*(1-s/.55)**2;X.fillStyle='#fff';X.fillRect(0,0,w,h);X.globalAlpha=1}
 return{done:s>=SHOW[r],crack:H.n/H.need,open:s>=0}}
let tmp=null;function shade(im){tmp??=document.createElement('canvas');tmp.width=im.width;tmp.height=im.height;const x=tmp.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#0a0212';x.fillRect(0,0,tmp.width,tmp.height);return tmp}
return{start,tap,step,stop(){H=null;cv.width=cv.height=1;tmp=null},skip(){if(H&&H.t>=0)H.t=Math.max(H.t,CHARGE[H.r]+SHOW[H.r])},left:()=>H?H.need-H.n:0}}
