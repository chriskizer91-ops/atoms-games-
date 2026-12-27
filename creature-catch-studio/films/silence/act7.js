import {B} from '../silence_before_the_drop.js';
/* EVERYBODY: eight faces, one per beat (91.8 .. 95.3), then the poster: the explorer and his team above the clouds */
export default async S=>{const {V3,ss,mix,out,hit}=S;
const T=i=>B(45,i);                                       // 91.8 + .5 i
/* every cut lands with a push that is fast at first and then floats */
const push=(q,a,b)=>mix(a,b,out(0,1,q.u)*.8+q.u*.2),kick=(q,k=.35)=>k*Math.exp(-q.t*9);
/* the pounce has landed: on the drum the head is up, the eyes are wide open and the stars fly */
S.add('act7-starlynx',T(0),T(1),{hero:'starlynx',clips:[['TwinklePounce',{on:T(0),hit:1.57}]],setup:L=>{for(const e of L.cfg.effects)if(e.at?.[0]==='TwinklePounce')e.at[1]=1.56/2;},
 cam:q=>({yaw:push(q,20,28),pitch:-5,k:push(q,.86,.66),shift:[0,.12,0],shake:kick(q)}),look:{expo:1.12,bloom:.6,streak:.2,ap:.35}});
S.add('act7-geysape',T(1),T(2),{hero:'geysape',clips:[['SteamSplash',{on:T(1)+.12,hit:2.12}]],
 cam:q=>({yaw:push(q,10,2),pitch:-9,k:push(q,.9,.72),shift:[0,.12,0],shake:kick(q,.5)}),look:{con:.42}});
S.add('act7-umbramoth',T(2),T(3),{hero:'umbramoth',clips:[['ShadeDust',{on:T(2)+.15,hit:1.62}]],
 cam:q=>({yaw:push(q,-6,6),pitch:4,k:push(q,.9,.74),shift:[0,.05,0],shake:kick(q)}),look:{expo:1.15,bloom:.6}});
S.add('act7-queenbuzz',T(3),T(4),{hero:'queenbuzz',clips:[['StaticHop',{on:T(3)+.2,hit:1.5}]],
 cam:q=>({yaw:push(q,30,18),pitch:-4,k:push(q,.8,.58),shift:[0,.27,0],shake:kick(q)}),look:{expo:.9,con:.42}});
S.add('act7-pengarch',T(4),T(5),{hero:'pengarch',idle:{clip:'Idle',from:3},
 cam:q=>({yaw:push(q,-46,-34),pitch:-8,k:push(q,.84,.64),shift:[0,.14,0],shake:kick(q)}),look:{expo:.95,con:.45,sat:1.28}});
S.add('act7-gemonitor',T(5),T(6),{hero:'gemonitor',clips:[['GemGlint',{on:T(5)+.12,hit:.85}]],
 cam:q=>({yaw:push(q,46,36),pitch:-3,k:push(q,.72,.52),shift:[.05,.05,.25],shake:kick(q)}),look:{bloom:.65,streak:.3,streakTint:[1,.5,.9]}});
S.add('act7-puffadmiral',T(6),T(7),{hero:'puffadmiral',idle:{clip:'Idle',from:3.57,rate:.85},
 cam:q=>({yaw:push(q,-14,-20),pitch:-4,k:push(q,.84,.62),shift:[0,.1,0],shake:kick(q)}),look:{con:.42}});
S.add('act7-snoozeloth',T(7),T(8),{hero:'snoozeloth',warm:3.2,clips:[['BigYawn',{on:T(7)+.25,hit:2.2}]],
 cam:q=>({yaw:push(q,14,20),pitch:-2,k:push(q,.9,.66),shift:[0,.08,0],shake:kick(q,.2)}),look:{expo:1.05}});
/* the clips of a poster: nobody blinks; and a stretch of a clip can be bridged (the way from pose a to pose b without what lies between) */
const tracks=(actor,clips,f)=>{for(const a of actor.gltf.animations)if(clips.includes(a.name))for(const t of a.tracks)f(t,a);};
/* the pose the lids have most of the time, read at even steps through the clip (or the one at a given moment) */
const eyesOpen=(actor,clips,at)=>tracks(actor,clips,(t,a)=>{if(!/lid/.test(t.name))return;const n=t.values.length/t.times.length,I=t.createInterpolant(new Float32Array(n));const P=Array.from({length:81},(_,i)=>[...I.evaluate(a.duration*i/80)]),c=P[0].map((_,k)=>P.map(p=>p[k]).sort((x,y)=>x-y)[40]),far=p=>p.reduce((d,x,k)=>d+(x-c[k])**2,0),best=at!=null?[...I.evaluate(at)]:P.reduce((x,y)=>far(y)<far(x)?y:x);for(let i=0;i<t.times.length;i++)t.values.set(best,i*n);});
const bridge=(actor,clip,a,b)=>tracks(actor,[clip],t=>{const n=t.values.length/t.times.length,I=t.createInterpolant(new Float32Array(n)),A=[...I.evaluate(a)],Z=[...I.evaluate(b)];if(/quaternion/.test(t.name)&&A.reduce((s,x,i)=>s+x*Z[i],0)<0)Z.forEach((x,i)=>Z[i]=-x);t.times.forEach((x,i)=>{if(x<=a||x>=b)return;const u=ss(a,b,x),v=A.map((y,k)=>mix(y,Z[k],u));if(/quaternion/.test(t.name)){const l=Math.hypot(...v);v.forEach((y,k)=>v[k]=y/l);}t.values.set(v,i*n);});});
let CAST=null;const HERO=2.9;
/* THE POSTER: legends behind and above, friends beside him, the small ones in front. It ends half a second early: the letters of the title fly in on the swell and stand on 99.80 (act8) */
S.add('act7-poster',T(8),B(48,3),{hero:'solarion',clips:[['Roar',{on:B(48),hit:1.3,from:.98,rate:.62,fade:.4}]],
 cfg:{place:{turn:-40,sun:[-.16,.26,-.9],sunSize:.05,glow:'#ffae70',clouds:['#ffc4dc','#3f3a9c']},sky:{top:'#0c2a9a',horizon:'#9a66cc'}},
 setup:async L=>{L.hero.root.scale.multiplyScalar(1.3);L.hero.root.position.z-=.8;const by=id=>L.guests.find(g=>g.id===id),boy=CAST=by('player-a'),wyrm=by('crystalwyrm');
  eyesOpen(L.hero,['Idle']);eyesOpen(L.hero,['Roar'],1.45);eyesOpen(by('lunarion'),['Idle']);
  /* one crouch, one jump, and then he stands with his fist up and looks at us: the second hop of the clip is bridged */
  bridge(boy,'Celebrate',.64,1.0);
  boy.root.traverse(o=>{const D=o.morphTargetDictionary;if(D)tracks(boy,['Idle','Celebrate'],t=>{if(t.name!==o.name+'.morphTargetInfluences')return;const n=t.values.length/t.times.length;for(const k of ['blink_L','blink_R'])if(k in D)for(let i=0;i<t.times.length;i++)t.values[i*n+D[k]]=0;});});
  /* the wyrm wears the crystal of its own scene: light in the stone, violet eyes. What else that file brings (cave, dust) goes into an empty room */
  const room=new S.THREE.Scene(),r=wyrm.root,home=r.parent;home.remove(r);r.updateMatrixWorld(true);const own=await import('/web/chars/crystalwyrm/fx.js');wyrm.fx?.dispose?.();
  wyrm.fx=own.setup({...L.ctx,scene:room,gltf:wyrm.gltf,set:null,cfg:wyrm.cfg,style:'real',mixer:wyrm.mixer,getClip:()=>wyrm.name,getClipTime:()=>wyrm.phase()});
  r.traverse(o=>{const m=o.material;if(!/^gem_/.test(o.name)||!m.onBeforeCompile)return;const was=m.onBeforeCompile;m.onBeforeCompile=x=>{was(x);x.fragmentShader=x.fragmentShader.replace('outgoingLight=clamp(o,','outgoingLight=clamp(o*vec3(1.6,1.55,1.75),');};m.customProgramCacheKey=()=>'gem poster';});
  /* it holds its head up while it waits and roars in three-quarter view, or nobody would see its eyes */
  wyrm.mixer.update(0);r.updateMatrixWorld(true);{const Q=S.THREE.Quaternion,turn=(clip,k)=>tracks(wyrm,[clip],t=>{if(t.name!=='head.quaternion')return;for(let i=0;i<t.times.length;i++)new Q().fromArray(t.values,i*4).premultiply(k).toArray(t.values,i*4);}),h=wyrm.bones.head,P=h.parent.getWorldQuaternion(new Q()),d=V3(0,1,0).transformDirection(h.matrixWorld),ax=V3(-d.z,0,d.x).normalize(),by=(a,g)=>P.clone().invert().multiply(new Q().setFromAxisAngle(a,g*Math.PI/180)).multiply(P);turn('Idle',by(ax,32));turn('Roar',by(V3(0,1,0),-28));}
  home.add(r);
  /* petals nearer than the cast fly at the edges only, never over a face */
  for(const m of L.motes)m.material.vertexShader=m.material.vertexShader.replace('gl_Position=projectionMatrix*c;}','vec4 sc=projectionMatrix*c;vec2 nc=abs(sc.xy/sc.w);k*=mix(smoothstep(.72,.9,max(nc.x,nc.y)),1.,smoothstep(10.5,12.,-c.z));gl_Position=sc;}');},
 guests:[
  {id:'player-a',at:[.15,0,HERO],turn:0,size:1.1,clips:[['Celebrate',{on:B(48),hit:.6}]],path:t=>{if(CAST?.name==='Celebrate')CAST.cur.timeScale=t<B(48)+.42?1:.24;return{at:[.15,0,HERO]};}},
  {id:'lunarion',at:[-2.5,0,.4],turn:20,size:1.15,idle:{clip:'Idle',from:2}},
  {id:'crystalwyrm',at:[3.3,0,.3],turn:-62,size:1.08,clips:[['Roar',{on:B(48),hit:1.3,from:.88,rate:.72,fade:.35}]]},
  {id:'yetitan',at:[-3.3,0,2.4],turn:22,size:.95},
  {id:'infernotoad',at:[2.4,0,2.7],turn:-20,size:1},
  {id:'sprigkin',at:[1.1,0,3.35],turn:-8,size:1.75,clips:[['Twirl',{on:B(48),hit:.5}]]},
  {id:'starlynx',at:[-1.25,0,3.3],turn:12,size:.65,clips:[['Happy',{on:B(48),hit:1}]]}],
 cam:q=>{const u=S.io(-.15,1.1,q.u);return{aim:V3(0,mix(1.6,2.0,u),1.2),yaw:mix(-18,14,u),pitch:mix(-3,5,u),dist:mix(7.4,10.3,u),minY:.25,focus:mix(6.2,9.1,u)};},
 look:{expo:.77,con:.5,sat:1.16,warm:-.35,ap:.2,near:.4,shafts:.35,sun:[-16,26,-90]},motes:{n:90,kind:'petal',color:'#ffd9a0',color2:'#ff9ab0',size:.05,box:[9,6,9],ahead:5},
 lights:[{type:'point',color:'#ffe2c0',power:5,range:3.4,pos:[1.4,1.1,5.2]}]});
};
