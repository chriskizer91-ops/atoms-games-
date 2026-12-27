import {B} from '../silence_before_the_drop.js';
/* THE WORLD AND ITS PEOPLE, 35.8 to 51.3: two quiet beauties, then the drums bring on the people one by one, and it ends in a battle */
export default async S=>{const {V3,ss,mix,out,io,hit,cl}=S,C=48.47;
const rush=(q,p=3.2)=>1-Math.exp(-q.t*p*2)*(1-q.u);                       // arrives fast with the drum, then goes on gliding
S.WORDS.push({text:'175 CREATURES',a:36.05,b:39.62,y:.87,size:.085,font:'Cinzel',weight:700,track:.30,power:1.25,fill:['#ffffff','#ffe3a8'],dark:.2,in:.9,out:.5,grow:.03});

/* the koi swims a straight line of its own: the camera function moves it (the viewer would send it round in a circle) */
S.add('act3-koi',B(17),B(18),{hero:'koidrake',idle:{clip:'Swim'},cfg:{speed:{Swim:0}},cam:q=>{q.hero.root.position.set(0,.75+.12*Math.sin(q.t*1.1),mix(-1.1,.5,q.u));return{aim:[0,1.52,mix(-.75,.55,q.u)],yaw:mix(80,44,q.u),pitch:mix(-15,-9,q.u),dist:mix(4.0,3.2,ss(0,1,q.u)),minY:.45};},
 look:{shafts:.6,sun:[-14,20,-6],shaftTint:[.7,1,.95],haze:.03,hazeTint:[.05,.30,.36],hazeTop:3},motes:{kind:'bubble',n:70,color:'#d8fff6',size:.03,box:[6,4,6],ahead:3}});
S.add('act3-aurora',B(18),B(19),{hero:'aurorelly',idle:{clip:'Drift'},clips:[['NorthernLights',{on:B(18,2),hit:2}]],each:()=>S.dim(.5,.62),cam:q=>({aim:[.05,.68,0],yaw:mix(-24,8,q.u),pitch:mix(-9,-4,q.u),dist:mix(3.3,2.6,q.u)}),
 look:{bloom:.7,streak:.15},motes:{kind:'snow',n:120,color:'#dff0ff',size:.02,box:[5,3,5],ahead:2.5}});

/* the rival, under a storm: the meadow of Tempestram without its ram, rainbow and rain */
const storm={place:'tempestram',cfg:{fleece:{arc:null,curtain:null,idleRain:0}}},sunset={type:'dir',color:'#ff9a50',power:3,pos:[-4,1.6,-3]};
S.add('act3-rival',B(19),B(19,2),{...storm,guests:[{id:'juniper',clips:[['Dare',{on:B(19),hit:.9}]]}],lights:[{type:'point',color:'#ffc890',power:5,range:6,pos:[-1.2,1.7,2]},sunset],
 cam:q=>({aim:[0,1.1,0],yaw:mix(32,10,rush(q)),pitch:-13,dist:mix(4.3,2.7,rush(q)),fov:34}),motes:{kind:'leaf',n:50,size:.03,color:'#c8a040',color2:'#6a8a30',box:[5,3,5],vel:[2.5,.1,.4],ahead:2}});
S.add('act3-frida',B(19,2),B(19,3),{hero:'frida',clips:[['Wave',{on:B(19,2),hit:.8}]],cam:q=>({aim:[0,1.17,0],yaw:mix(-50,-22,rush(q)),pitch:2,dist:mix(3.3,2.45,rush(q))}),look:{expo:.9},motes:{kind:'snow',n:200,size:.02,color:'#ffffff',box:[4,3,4],ahead:2}});
S.add('act3-corvin',B(19,3),B(20),{hero:'corvin',idle:{from:1.2},setup:L=>{L.lights.face?.color.set('#ffc48a');},lights:[{type:'point',color:'#ffa850',power:1.5,range:4,pos:[-.6,.8,1.0]}],cam:q=>({aim:[-.1,1.25,0],yaw:mix(20,-2,rush(q)),pitch:-7,dist:mix(4.4,3.2,rush(q))}),look:{expo:.86,haze:.05,hazeTint:[.08,.14,.30]},motes:{kind:'ember',n:40,size:.01,color:'#ffc060',power:2,box:[3,3,3],ahead:2}});
S.add('act3-amani',B(20),B(20,2),{hero:'amani',idle:{from:2.6},lights:[{type:'point',color:'#ffc27a',power:4,range:5,pos:[-.9,1.7,1.4]}],cam:q=>({aim:[.1,1.2,0],yaw:mix(40,14,rush(q)),pitch:-10,dist:mix(4.4,3.0,rush(q))}),look:{shafts:.35,sun:[20,14,-40]},motes:{kind:'dust',n:200,size:.015,color:'#ffe0a8',box:[4,3,4],vel:[1.6,.05,.1],ahead:2}});
/* he carries his torch into Rex's crystal cave: only the place is borrowed, so that the flame stays his own */
const cave=await(await fetch('/web/chars/trainer-6/model.json')).json(),K={};for(const k of ['set','fx','sky','skyVisible','env','envIntensity','lights','exposure','fog','setScale','ground','place'])if(k in cave)K[k]=cave[k];
S.add('act3-rafe',B(20,2),B(21),{hero:'trainer-30',cfg:K,cam:q=>({aim:[.12,1.18,0],yaw:mix(18,46,ss(-.3,1.1,q.u)),pitch:-5,dist:mix(3.0,2.5,q.u)}),motes:{kind:'ember',n:80,size:.014,color:'#ffb050',color2:'#ff6a20',power:3,box:[3,3,3],ahead:2}});

/* down the beach with a goose */
S.add('act3-run',B(21),B(21,2),{place:'trainer-18',guests:[{id:'player-b',idle:{clip:'Run'},path:T=>({at:[0,0,-1.6+2.0*(T-B(21))]})},{id:'honkwave',size:1.2,idle:{clip:'Fly'},path:T=>({at:[-1.25,.85+.08*Math.sin(T*9),-1.9+2.15*(T-B(21))],turn:6,roll:8*Math.sin(T*4)})}],
 cam:q=>{const z=-1.6+2.0*q.t;return{aim:[-.35,1.05,z],yaw:mix(48,20,rush(q)),pitch:mix(-5,-1,q.u),dist:mix(4.2,3.3,rush(q)),fov:36};}});
S.add('act3-partner',B(21,2),B(22,2),{hero:'player-a',clips:[['Celebrate',{on:B(21,3),hit:.8}]],guests:[{id:'tuftail',at:[.85,0,.3],turn:4,size:1.45,clips:[['Happy',{on:B(21,3),hit:.6}]],idle:{from:1}}],cam:q=>({aim:[.36,.9+.62*Math.max(0,q.bone('head').y-1.42),0],yaw:mix(-34,14,ss(-.2,1.2,q.u)),pitch:mix(-9,-4,q.u),dist:mix(4.7,3.6,ss(-.1,1,q.u))}),look:{shafts:.35,sun:[25,20,-60]},motes:{kind:'petal',n:40,size:.02,color:'#ffc0d8',color2:'#fff0c0',box:[5,3,5],vel:[.8,-.1,.2],ahead:2.5}});
S.add('act3-charge',B(22,2),B(23),{hero:'bogtusk',clips:[['MudCharge',{on:B(23)-.1,hit:1.6}]],guests:[{id:'moss',at:[-2.9,0,-.5],turn:45,clips:[['Wave',{on:B(22,3),hit:.8}]]}],cam:q=>({aim:[mix(-.6,0,q.u),1.15,.4],yaw:mix(34,8,q.u),pitch:-4,dist:mix(8.5,5.2,ss(0,1.1,q.u)),focus:mix(7.6,3.7,ss(0,1.1,q.u)),shake:.3*ss(.4,1,q.u)}),look:{ap:.35,haze:.03,hazeTint:[.12,.2,.14]}});
S.add('act3-beetle',B(23),C,{hero:'trainer-2',clips:[['Catch',{on:48.2,hit:1.2}]],guests:[{id:'timberbeetle',at:[1.0,0,1.25],turn:5,size:1.35,clips:[['HornShove',{on:48.3,hit:1.06}]]}],cam:q=>({aim:[.4,.75,.5],yaw:mix(-20,10,q.u),pitch:-4,dist:mix(5,4,rush(q)),focus:mix(4.4,3.4,rush(q))}),look:{ap:.3,shafts:.4,sun:[-20,25,-50]}});
S.add('act3-ice',C,B(23,3),{place:'doggywoggy',guests:[{id:'doggywoggy',size:1.2,idle:{clip:'Run'},path:T=>({at:[.55,0,-1.8+2.2*(T-C)],turn:0})},{id:'pengloo',size:1.4,clips:[['BellySlide',{on:C,hit:.9}]],path:T=>({at:[-.75,0,-1.2+2.1*(T-C)],turn:4})},{id:'trainer-25',at:[-.1,0,-2.6],clips:[['Celebrate',{on:C+.4,hit:.8}]]}],cam:q=>({aim:[0,.66,-.6+.9*q.t],yaw:mix(22,-6,rush(q)),pitch:mix(-1,3,q.u),dist:mix(4.4,3.5,rush(q))}),look:{ap:.3},motes:{kind:'snow',n:120,size:.015,color:'#ffffff',box:[4,3,4],ahead:2}});

/* explorer and rival: a battle begins. They stand along z, because the fires of a guest only sit right on a body that is not turned */
const front={type:'dir',color:'#ffd9b0',power:2.6,pos:[4,2.2,1]},gold={shafts:.16,sun:[-40,12,-30],shaftTint:[1,.75,.45]};
S.add('act3-throw',B(23,3),B(24),{...storm,guests:[{id:'player-a',at:[0,0,-1.75],turn:8,clips:[['Throw',{on:49.52,hit:.9}]]},{id:'juniper-battle',at:[0,0,1.75],turn:172,clips:[['Throw',{on:49.52,hit:.9}]]}],lights:[front],cam:q=>({aim:[0,1.0,0],yaw:mix(74,98,q.u),pitch:-6,dist:mix(5.4,4.7,rush(q)),fov:32}),look:gold});
/* out of the cubes: light bursts where they fall, the creatures grow out of it, and fire meets water */
const T1=B(24),grow=T=>Math.max(.001,1.0-Math.exp(-Math.max(0,T-T1+.03)*13)*Math.cos(Math.max(0,T-T1)*17)),T2=50.72;
S.add('act3-battle',B(24),B(24,3),{...storm,guests:[{id:'sunmane',at:[0,0,-1.8],path:T=>({size:grow(T)}),clips:[['BlazeMane',{on:50.8,hit:1.0}]]},{id:'rapidrake',at:[0,0,1.8],turn:180,path:T=>({size:1.6*grow(T)}),clips:[['DrizzleDart',{on:50.8,hit:1.1}]]}],
 lights:[front,{type:'point',color:'#e8d0ff',range:7,pos:[.3,1.1,0],power:q=>9*ss(T2+.1,T2+.3,q.T)*(1+.25*S.wob(q.T*14))}],
 setup:L=>{const T=S.THREE,c=document.createElement('canvas');c.width=c.height=128;const p=c.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=16;i++){const x=i/16;g.addColorStop(x,`rgba(255,255,255,${((Math.exp(-x*x*5.5)-.0041)/.9959*(1-x*x)).toFixed(4)})`);}p.fillStyle=g;p.fillRect(0,0,128,128);const map=new T.CanvasTexture(c);
  const dot=(col,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));m.userData={c:new T.Color(col),...o};L.scene.add(m);return m;};L.fly=[];L.jet=[];const jet=(c,o)=>{const m=dot(c,o);m.material.blending=T.NormalBlending;m.material.opacity=.75;return m;};
  for(const [z,col] of [[-1.8,'#c9a0ff'],[1.8,'#a8b4ff']])for(let i=0;i<34;i++){const a=i*2.4;L.fly.push(dot(col,{z,i,v:[Math.cos(a)*(1+i%5*.45),.9+(i*7%11)*.24,Math.sin(a)*(1+i%5*.45)]}));}
  for(const w of [0,1])for(let i=0;i<96;i++)L.jet.push(jet(w?['#0a50ff','#18a0ff','#70dcff'][i%3]:['#ff2c04','#ff6a10','#ffb030'][i%3],{w,i}));
  for(let i=0;i<56;i++)L.jet.push(dot(['#fff0d8','#ffa040','#60c8ff'][i%3],{w:2,i}));L.jet.push(dot('#ffe8f0',{w:3,i:0}));},
 each:(q,L)=>{const night=ss(50.45,50.9,q.T);S.dim(mix(1,.5,night),mix(1,.55,night));for(const m of L.fly){const u=m.userData,t=q.t+.03,e=u.i?Math.exp(-t*3.6)*4:Math.exp(-t*6)*3,s=u.i?.13*(1-ss(.5,1,t))+.001:1.4+3.4*(1-Math.exp(-t*7)),d=u.i?(1-Math.exp(-t*3.2))/1.7:0;m.position.set((u.i?0:.6)+u.v[0]*d,.75+(u.i?u.v[1]*d-.9*t*t:0),u.z+u.v[2]*d);m.scale.setScalar(s);m.material.color.copy(u.c).multiplyScalar(e);m.visible=e>.01;}
  const t=q.T-T2,mid=V3(0,1.12,.05*S.wob(q.T*5)),A=q.guests[0].bone('head').add(V3(0,-.05,.42)),D=q.guests[1].bone('head').add(V3(0,-.02,-.42));
  for(const m of L.jet){const u=m.userData,i=u.i,r=k=>{const x=Math.sin((i+1)*k)*43758.5;return x-Math.floor(x)-.5;};if(u.w===3){m.visible=t>.1;m.position.copy(mid);m.scale.setScalar(1.3+1.6*ss(.1,.58,t)+.15*S.wob(q.T*20));m.renderOrder=4;m.material.color.copy(u.c).multiplyScalar(2.2*ss(.1,.25,t));continue;}
   const life=u.w===2?.36:.2,a=(t-(u.w===2?.17:0))/life-i/(u.w===2?56:96);m.visible=a>0;if(a<=0)continue;const f=a%1;if(u.w===2){const n=Math.floor(a)*7+1,x=r(12.9*n),y=r(78.2*n),z=r(37.7*n);m.position.set(mid.x+x*3.2*f,mid.y+(y+.25)*3.0*f-.8*f*f,mid.z+z*1.6*f);m.renderOrder=5;m.scale.setScalar(.17*(1-f)+.04);m.material.color.copy(u.c).multiplyScalar(9*(1-f));}
   else{m.position.copy(u.w?D:A).lerp(mid,f).add(V3(r(12.9),r(78.2)+.35*Math.sin(f*7-q.T*22+u.w*2),r(37.7)).multiplyScalar(.06+.30*f));const hot=i%3===2;m.scale.setScalar((hot?.12+.14*f:.22+.34*f)*(1+1.2*r(5.1)));m.material.color.copy(u.c).multiplyScalar((hot?5:2.3)*(1-.25*f));m.renderOrder=hot?3:2;}}},
 cam:q=>({aim:[0,.95,0],yaw:mix(68,97,ss(-.1,1.1,q.u)),pitch:-4,dist:mix(6.3,4.9,ss(0,1,q.u)),shake:.4*hit(q.T,B(24),.05,.4)+.45*hit(q.T,50.85,.1,1.2)}),look:{...gold,expo:q=>mix(.9,.7,ss(50.45,50.9,q.T)),bloom:.6,ap:q=>mix(.2,.06,ss(50.45,50.72,q.T))}});
};
