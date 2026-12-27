import {B} from '../silence_before_the_drop.js';
/* EVERYBODY: eight faces, one per beat (91.8 .. 95.3), then the poster: the explorer and his team above the clouds */
export default async S=>{const {V3,ss,mix,out,hit}=S;
const T=i=>B(45,i);                                       // 91.8 + .5 i
/* every cut lands with a push that is fast at first and then floats */
const push=(q,a,b)=>mix(a,b,out(0,1,q.u)*.8+q.u*.2),kick=(q,k=.35)=>k*Math.exp(-q.t*9);
S.add('act7-starlynx',T(0),T(1),{hero:'starlynx',clips:[['TwinklePounce',{on:T(0)+.02,hit:1.33}]],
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
/* THE POSTER: legends behind and above, friends beside him, the small ones in front. It ends half a second early: the letters of the title fly in on the swell and stand on 99.80 (act8) */
S.add('act7-poster',T(8),B(48,3),{hero:'solarion',clips:[['Roar',{on:B(48),hit:1.3,from:.5,rate:.62,fade:.4}]],
 cfg:{place:{turn:-40,sun:[-.16,.26,-.9],sunSize:.05,glow:'#ffae70',clouds:['#ffc4dc','#3f3a9c']},sky:{top:'#0c2a9a',horizon:'#9a66cc'}},
 setup:L=>{L.hero.root.scale.multiplyScalar(1.3);L.hero.root.position.z-=.8;},
 guests:[
  {id:'player-a',at:[0,0,2.9],turn:0,size:1.1,clips:[['Celebrate',{on:B(48),hit:.6}]]},
  {id:'lunarion',at:[-2.5,0,.4],turn:20,size:1.15,idle:{clip:'Idle',from:2}},
  {id:'crystalwyrm',at:[2.9,0,.2],turn:-60,size:1,clips:[['Roar',{on:B(48),hit:1.3}]]},
  {id:'yetitan',at:[-3.3,0,2.4],turn:22,size:.95},
  {id:'infernotoad',at:[2.4,0,2.7],turn:-20,size:1},
  {id:'sprigkin',at:[1.1,0,3.35],turn:-8,size:1.75,clips:[['Twirl',{on:B(48),hit:.5}]]},
  {id:'starlynx',at:[-1.25,0,3.3],turn:12,size:.65,clips:[['Happy',{on:B(48),hit:1}]]}],
 cam:q=>{const u=S.io(-.15,1.1,q.u);return{aim:V3(0,mix(1.6,2.0,u),1.2),yaw:mix(-18,14,u),pitch:mix(-3,5,u),dist:mix(7.4,10.3,u),minY:.25,focus:mix(6.2,9.1,u)};},
 look:{expo:.77,con:.5,sat:1.16,warm:-.35,ap:.2,near:.4,shafts:.35,sun:[-16,26,-90]},motes:{n:90,kind:'petal',color:'#ffd9a0',color2:'#ff9ab0',size:.05,box:[9,6,9],ahead:5},
 lights:[{type:'point',color:'#ffe2c0',power:5,range:3.4,pos:[1.4,1.1,5.2]}]});
};
