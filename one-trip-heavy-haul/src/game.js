// ---------------------------------------------------------------------------
// Traffic. A handful of cars share the three lanes: they keep their distance,
// go round roadworks, stop for lights and signs, and move over for the horn.
// ---------------------------------------------------------------------------
const LANES=[-3.6,0,3.6];
let traffic=[],hornAt=-9,trafficRng=Math.random;
function trafficCount(){return sandbox?4:Math.min(7,job.index<1?2:3+Math.floor((job.index%6)*.7)+(job.tow?1:0))}
function clearTraffic(){for(const c of traffic){c.obj.removeFromParent();c.obj.userData.dispose?.()}traffic=[]}
function spawnTraffic(){
 clearTraffic();if(typeof trafficGarage==='undefined')return;
 trafficRng=randGen(9001+job.index*77);
 const bag=['sedan','wagon','pickup','van','sedan','bus','wagon'];
 for(let i=0;i<trafficCount();i++){
   const kind=bag[(i*3+job.index)%bag.length],dim=trafficGarage.kinds[kind],obj=trafficGarage.build(kind,1+Math.floor(trafficRng()*900));
   highway.add(obj);const cruise=(kind==='bus'?9:kind==='van'?10.5:12)+trafficRng()*2.6;
   const c={kind,obj,len:dim.len,wid:dim.wid,cruise,v:cruise*.8,vx:0,d:0,lane:0,want:0,spin:0,brake:0,held:0,shove:0,honked:0,wreck:0,hitAt:-9};
   placeCar(c,95+i*(150+40*trafficRng()));traffic.push(c)
 }
}
function laneClear(lane,from,to,me,rough=false){
 for(const e of roadEvents){if(e.d<from-3)continue;if(e.d>to)break;if((e.type==='gate'&&e.obj.visible||!rough&&e.type==='pit'||e.type==='ramp')&&Math.abs(e.lane-lane)<2)return false}
 for(const o of traffic)if(o!==me&&!o.gone&&(Math.abs(o.lane-lane)<2||me&&o.d>me.d&&Math.abs(o.want-lane)<1)&&o.d+o.len/2>from&&o.d-o.len/2<to)return false;
 return true
}
function placeCar(c,d){
 const order=[...LANES].sort(()=>trafficRng()-.5);let lane=order.find(l=>laneClear(l,d-14,d+26,c));
 let n=0;while(lane===undefined&&n++<12){d+=11;lane=order.find(l=>laneClear(l,d-14,d+26,c))}
 c.d=d;c.lane=c.want=lane??0;c.v=c.cruise*.8;c.vx=0;c.held=c.shove=c.honked=c.wreck=c.boxed=c.force=c.creep=0;c.obj.rotation.set(0,0,0)
}
// Nothing moves sideways into something it is already beside.
function sideClear(c,dir){
 for(const o of traffic)if(o!==c&&!o.gone&&(o.lane-c.lane)*dir>0&&Math.abs(o.d-c.d)<(o.len+c.len)/2+.4&&Math.abs(o.lane-c.lane)<(o.wid+c.wid)/2+.3)return false;
 if(!(c.force>0))for(const e of roadEvents){
   if(e.d<c.d-c.len/2-.5)continue;if(e.d>c.d+c.len/2+6.5)break;
   if((e.type==='ramp'||e.type==='gate'&&e.obj.visible&&e.d<c.d+c.len/2+.5)&&(e.lane-c.lane)*dir>0&&Math.abs(e.lane-c.lane)<c.wid/2+1.75)return false
 }
 return true
}
const rigTail=()=>job.tow?D.s-(BALL+DRAWBAR+3.3):D.s-3.05;
function trafficStep(dt){
 if(!traffic.length)return;
 for(const c of traffic){
   // Once the last stretch is in sight, cars that leave the scene stay gone.
   if(!c.gone&&(c.d<D.s-75||c.d>D.s+330)){if(D.s<job.length-260)placeCar(c,D.s+175+trafficRng()*70);else{c.gone=true;c.obj.visible=false}}
   if(c.gone)continue;
   if(c.wreck>0){c.wreck-=dt;c.v=Math.max(0,c.v-7*dt)}
   // How far is the nearest reason to slow down, and how fast is it moving?
   let gap=1e3,lead=0;const nose=c.d+c.len/2;
   const see=(d,v)=>{const g=d-nose;if(g>-1&&g<gap){gap=g;lead=v}};
   for(const o of traffic)if(o!==c&&!o.gone&&o.d>c.d&&(Math.abs(o.lane-c.lane)<1.9||Math.abs(o.want-c.lane)<1.6)){
     // Even when they touch, the one behind gives way.
     const g=o.d-o.len/2-nose;if(g>-(c.len+o.len)&&g<gap){gap=Math.max(g,.1);lead=g<0?0:o.v}
   }
   const tail=rigTail();if(D.s>c.d&&Math.abs(D.lane-c.lane)<2.2)see(tail,D.v);
   for(const e of roadEvents){
     if(e.d<nose-1)continue;if(e.d>nose+75)break;
     if(e.type==='light'&&(e.state==='red'||e.state==='yellow'&&e.d-nose>c.v*1.1))see(e.d-1.2,0);
     else if(e.type==='stop'&&c.stopped!==e){see(e.d-1.2,0);if(e.d-nose<3.4&&c.v<.4){c.held+=dt;if(c.held>1.1){c.stopped=e;c.held=0}}}
     else if((e.type==='gate'&&e.obj.visible||e.type==='pit'||e.type==='ramp')&&Math.abs(e.lane-c.want)<2&&e.d-c.d<20+c.v*3.2){
       c.held=c.v<.6?c.held+dt:0;const pushy=c.held>1.5;
       const free=LANES.filter(l=>Math.abs(l-c.want)<(pushy?8:4)&&l!==c.want&&laneClear(l,c.d-(pushy?5:9),c.d+(pushy?16:34),c,pushy)&&!(Math.abs(D.lane-l)<2.2&&D.s>c.d-(pushy?8:15)&&D.v>1&&tail<c.d+10));
       if(free.length){c.want=free[0];c.creep=1.6}else if(e.type!=='pit'&&!(c.force>0))see(e.d-(e.type==='ramp'?14.5:9),0)
     }else if(e.type==='bump'&&e.d-nose<26)see(e.d+8,5);
     // Changing lane round something solid: hold back until the whole side is clear of it.
     if((e.type==='gate'&&e.obj.visible||e.type==='ramp')&&Math.abs(e.lane-c.want)>=2&&Math.abs(e.lane-c.lane)<1.45+c.wid/2&&e.d-c.d>-1&&!(c.force>0)){
       // Wheels have to roll to steer: leave room ahead for the sideways move that is still to come.
       const rest=Math.max(0,1.45+c.wid/2-Math.abs(e.lane-c.lane));see(e.d-(e.type==='ramp'?6:0)-1.3-rest/.8,0);c.creep=Math.max(c.creep||0,.5)}
   }
   if(c.honked>0&&(c.honked-=dt)<=0){
     const free=LANES.filter(l=>Math.abs(l-c.lane)>1.8&&Math.abs(l-c.lane)<5&&laneClear(l,c.d-8,c.d+30,c));
     if(free.length)c.want=free.sort((a,b)=>Math.abs(b-D.lane)-Math.abs(a-D.lane))[0];else c.hurry=3
   }
   if(c.hurry>0)c.hurry-=dt;
   // Nobody waits for ever: a car boxed in with no signal to wait for squeezes through.
   const signal=roadEvents.some(e=>(e.type==='light'&&(e.state==='red'||e.state==='yellow')||e.type==='stop')&&e.d>nose-1&&e.d-nose<45);
   c.boxed=c.v<.4&&!signal&&!(D.v<1&&D.s>c.d&&Math.abs(D.lane-c.lane)<2.2)?(c.boxed||0)+dt:0;if(c.boxed>7){c.boxed=0;c.force=4}
   c.force=Math.max(0,(c.force||0)-dt);
   // Intelligent-driver model: comfortable following, firm but believable braking.
   const v0=c.cruise*(c.hurry>0?1.35:1),wish=2.2+c.v*1.25+c.v*(c.v-lead)/(2*Math.sqrt(1.7*2.8));
   let a=1.7*(1-(c.v/v0)**4-(Math.max(0,wish)/Math.max(gap,.5))**2);a=clamp(a,-7.5,1.7);
   if(c.wreck<=0)c.v=Math.max(0,c.v+a*dt);if(gap<1.2&&lead<.2)c.v=0;if((c.force>0||c.creep>0&&Math.abs(c.want-c.lane)>.3)&&gap>1.2&&c.wreck<=0)c.v=Math.max(c.v,1.5);
   c.brake=mix(c.brake,a<-.9||c.wreck>0?1:0,Math.min(1,dt*12));
   c.creep=Math.max(0,(c.creep||0)-dt);const most=Math.min(1.9,c.v*.85),go=clamp((c.want-c.lane)*1.5,-most,most)*(sideClear(c,Math.sign(c.want-c.lane))?1:0);c.vx=mix(c.vx,go,Math.min(1,dt*4));
   c.shove*=1-2.6*dt;c.lane=clamp(c.lane+(c.vx+c.shove)*dt,-5.2,5.2);
   const k=slope(c.d);c.d+=c.v*dt/Math.sqrt(1+k*k);c.spin-=c.v*dt/(c.obj.userData.radius||.34);
   if(!c.gone)touchCar(c)
 }
}
// Does this car overlap a box of the player's rig (centre d, lane, half length, half width)?
const overlap=(c,d,lane,hl,hw)=>({s:Math.abs(c.d-d)-(c.len/2+hl),x:Math.abs(c.lane-lane)-(c.wid/2+hw)});
function touchCar(c){
 const boxes=[[D.s,D.lane,2.9,1.02,D.lift,false]];
 if(job.tow&&D.tow)boxes.push([D.s-BALL-DRAWBAR-1.45,D.tow.lane,1.75,1.27,Math.max(0,D.tow.up||0),true]);
 for(const [d,lane,hl,hw,lift,towed] of boxes){
   const o=overlap(c,d,lane,hl,hw);if(o.s>0||o.x>0||lift>1.1)continue;
   // One mistake, one bill: touching the same car again within a few seconds only pushes it clear.
   const again=D.seconds-c.hitAt<5;c.hitAt=D.seconds;const side=Math.sign(c.lane-lane)||1,dv=D.v-c.v,other={sedan:1500,wagon:1700,pickup:1900,van:2100,bus:7800}[c.kind];
   if(o.s>o.x*1.2&&!towed&&Math.abs(c.lane-lane)<1.55){
     // Nose to tail: momentum is shared, with a little bounce.
     const mine=rigMass(),j=(1.18*Math.abs(dv))*other/(other+mine);
     if(Math.abs(dv)>.7){
       const ahead=c.d>d;hitRig(ahead?-j:j,0,0);c.v=Math.max(0,c.v+(ahead?1:-1)*1.18*Math.abs(dv)*mine/(other+mine));
       const speed=Math.round(Math.abs(dv)*2.237);c.wreck=dv>4?1.6:.5;
       if(ahead&&!again){const fee=Math.min(240,40+speed*6);D.fees+=fee;blame('hitting a '+c.kind);note('Hit a '+c.kind+' at '+speed+' mph',-fee,'crash');toast('Rear-ended a '+c.kind+'  −$'+fee,true,1600);D.flash=.13;SFX.play('crash',clamp(j*.22,.3,1.2))}
     }
     c.d=d+(c.d>d?1:-1)*(c.len/2+hl+.06)
   }else{
     const rub=Math.abs((D.vx||0)-(c.vx||0));c.lane=clamp(c.lane+side*Math.min(.12,-o.x),-5.4,5.4);c.want=LANES.reduce((a,l)=>Math.abs(l-c.lane-side)<Math.abs(a-c.lane-side)?l:a,c.want);c.shove=Math.max(1.1,Math.abs(c.shove))*side;c.v=Math.max(0,c.v-.05);if(again)continue;
     hitRig(-.12*Math.min(4,D.v*.12),-side*(.25+.35*rub),-side*(d>c.d?.05:-.05),towed);
     c.shove=side*(1.6+rub);c.wreck=.8;const fee=45;D.fees+=fee;blame('sideswipe');note((towed?'Trailer sideswiped a ':'Sideswiped a ')+c.kind,-fee,'crash');toast((towed?'Trailer sideswipe':'Sideswipe')+'  −$'+fee,true,1500);SFX.play('crash',.45)
   }
 }
}
function drawTraffic(){
 const night=sceneTime()===2,hdr=look.ok&&lookFancy();
 for(const c of traffic){
   const near=c.d-D.s;c.obj.visible=near>-45&&near<(lite?130:215)&&!c.gone;if(!c.obj.visible)continue;
   const p=roadPos(c.d,c.lane);c.obj.position.copy(p);c.obj.rotation.y=-Math.atan(slope(c.d))-Math.atan2(c.vx+c.shove*.3,Math.max(1.6,c.v))*.9;
   for(const w of c.obj.userData.wheels||[])w.rotation.x=c.spin;
   const turn=Math.abs(c.want-c.lane)>.4?Math.sign(c.want-c.lane):0;
   c.obj.userData.setLights?.({brake:c.brake>.5,night,hdr,turn,blink:clock*1.5%1<.5})
 }
}
function blowHorn(){
 SFX.play('horn');if(mode!=='drive'||D.seconds-hornAt<.8)return;hornAt=D.seconds;
 for(const c of traffic)if(c.d>D.s&&c.d-D.s<46&&Math.abs(c.lane-D.lane)<2.4)c.honked=.35+trafficRng()*.4
}
const carAhead=()=>traffic.filter(c=>!c.gone&&c.d>D.s&&Math.abs(c.lane-D.lane)<2.1).sort((a,b)=>a.d-b.d)[0];

// ---------------------------------------------------------------------------
// The client's ride meter and the trip log. Every 100 m without a jolt is worth
// a little more than the last; hard braking, hard cornering and knocks end it.
// ---------------------------------------------------------------------------
const STEADY=[0,4,7,10,14,18];
function note(text,money=0,kind=''){if(!D.log)return;D.log.push({t:D.seconds,text,money,kind})}
function blame(what){D.cause={what,t:D.seconds}}
function because(){
 const c=D.cause;if(c&&D.seconds-c.t<2.6)return ' · '+c.what;
 if((D.feltX||0)>3.6)return ' · cornering at '+Math.round(D.v*2.237)+' mph';if((D.feltZ||0)>3.4)return D.felt.z>0?' · pulling away hard':' · hard braking';return ''
}
function steadyBreak(why){
 if(D.streak>1)toast('Rough ride · '+why,true,1100);D.streak=0;D.smooth=0
}
// Stopping for a light or a stop sign is good driving, however firm.
const obeying=()=>roadEvents.some(e=>!e.done&&e.d>D.s-2&&e.d-D.s<75&&(e.type==='stop'||e.type==='light'&&e.state!=='go'&&e.state!=='green'));
function steadyStep(dt){
 const g=D.felt||{x:0,y:0,z:0},k=1-Math.exp(-dt*9);
 D.feltX=mix(D.feltX||0,Math.abs(g.x),k);D.feltZ=mix(D.feltZ||0,Math.abs(g.z),k);D.feltY=Math.max((D.feltY||0)*(1-6*dt),Math.abs(g.y));
 if(D.v<2)return;
 if(D.feltX>4.3)return steadyBreak('hard cornering');if(obeying())D.obeyed=D.seconds;
 if(D.feltZ>5.2&&!(down('brake')&&D.seconds-(D.obeyed??-9)<2.5))return steadyBreak(g.z>0?'hard launch':'hard braking');if(D.feltY>7.5)return steadyBreak('jolt');
 D.smooth=(D.smooth||0)+D.v*dt;
 if(D.smooth>=100){D.smooth-=100;D.streak=Math.min(5,(D.streak||0)+1);const pay=STEADY[D.streak];tipCash+=pay;D.steadyPay=(D.steadyPay||0)+pay;D.coin=.47;if(D.streak===5&&!D.steadyTop){D.steadyTop=true;toast('Smooth as glass · +$18 every 100 m',false,1500)}}
}

// --- Pay, stars and what the client has to say ------------------------------
const needed=()=>sandbox?1:job.tow?job.need:Math.ceil(job.ids.length*.6);
// On time: a steady 26 mph, plus a little for every light, speed bump and barricade on the route.
const HOLDUPS=[[1,1,2],[2,2,3],[3,4,9],[3,4,16],[4,6,16],[5,7,22],[2,4,14],[3,5,22],[4,6,19],[5,7,29],[6,9,36],[6,11,43]];
const parTime=()=>{const [a,b,c]=HOLDUPS[job.index]||[3,4,12];return Math.round(job.length/11.5+8+6*a+3*b+c/2+(job.tow?job.length/110:0))};
function starCount(){let n=0;for(const k in stats.stars||{})n+=stats.stars[k];return n}
const starRow=(n,of=3)=>'<span class="stars" aria-label="'+n+' of '+of+' stars">'+'★'.repeat(n)+'<i>'+'★'.repeat(of-n)+'</i></span>';
function worth(){let a=0,b=0;for(const p of parts){const v=items[p.id][5];b+=v;if(!p.lost)a+=v*(1-p.damage/100)}return b?a/b:0}
function score(){
 const arrived=liveParts().length,ok=arrived>=needed(),whole=arrived===parts.length,care=worth()>=.93,quick=D.seconds<=parTime();
 return {arrived,ok,whole,care,quick,stars:ok?(whole?1:0)+(care?1:0)+(quick?1:0):0}
}
const SAYS={
 3:['“One trip. You actually meant it.”','“Not a scratch, and early. Who are you?”','“I had a speech ready about the damage. I don’t need it.”'],
 2:['“Very nearly perfect. Very nearly.”','“I’ve had worse movers. Most of them, in fact.”'],
 1:['“Well. Some of it got here the way it left.”','“I’m going to count everything again after you go.”'],
 0:['“That’s… most of what I own. Mostly.”','“I watched some of it arrive. Separately.”'],
 x:['“Where is the rest of my house?”','“The guarantee. I’d like to talk about the guarantee.”']
};
const RANKS=[[34,'Legend of Redline County'],[27,'Master hauler'],[19,'Trusted mover'],[11,'Working mover'],[4,'Owner of a truck'],[0,'New in town']];
const rank=()=>RANKS.find(r=>starCount()>=r[0])[1];
function tripLog(){
 const list=(D.log||[]).filter(e=>e.kind!=='minor').sort((a,b)=>(a.money||0)-(b.money||0)).slice(0,6).sort((a,b)=>a.t-b.t);
 if(!list.length)return '';
 return '<details class="trip"><summary>What happened out there</summary>'+list.map(e=>'<div><i>'+formatClock(e.t)+'</i><span>'+e.text+'</span>'+(e.money?'<b>'+(e.money<0?'−':'+')+cash(Math.abs(e.money))+'</b>':'')+'</div>').join('')+'</details>'
}
function finishJob(){
 if(dialog)return;
 const {lines,bonus,total:base}=invoice(),r=score(),quick=!sandbox&&r.ok&&r.quick?(job.tow?150:Math.round(40+job.index*20)):0;
 const total=base+quick,old=stats.results[job.index]||0,last=job.index===5||job.index===11,first=!(job.index in stats.results);
 stats.stars=stats.stars||{};const wasStars=stats.stars[job.index]||0;
 if(!sandbox&&r.ok){stats.bank+=Math.max(0,total-old);stats.results[job.index]=Math.max(old,total);stats.stars[job.index]=Math.max(wasStars,r.stars);saveStats()}
 const says=SAYS[r.ok?r.stars:'x'],quote=says[(job.index+parts.length+r.arrived)%says.length];
 const row=(name,note,val)=>'<div><span>'+name+'</span>'+(note?'<i>'+note+'</i>':'')+'<b>'+val+'</b></div>';
 const fast=D.top?Math.round(D.top*2.237):0;
 let html='<div class="kicker">'+(sandbox?'Sandbox':job.tow?'Trailer job '+(job.index-5)+' of 6':'Move '+(job.index+1)+' of 6')+' · '+job.name+'</div><h2>'+(!r.ok&&!sandbox?'Short delivery':r.arrived===0?'Empty truck!':r.stars===3||sandbox&&bonus?'Spotless move!':'Delivered')+'</h2>'+
  (sandbox?'':starRow(r.stars)+'<div class="goals"><span class="'+(r.whole?'on':'')+'">Everything arrived</span><span class="'+(r.care?'on':'')+'">'+Math.round(worth()*100)+'% intact</span><span class="'+(r.quick?'on':'')+'">'+formatClock(D.seconds)+' / '+formatClock(parTime())+'</span></div><p class="says">'+quote+' <b>'+job.client+'</b></p>')+
  '<div class="ledger">'+lines.map((x,i)=>row((job.tow?icon(parts[i].tow?'tow':'truck'):'')+items[x.id][0],x.condition,cash(x.fee))).join('')+
  row('Coins and stunts','',cash(tipCash-(D.steadyPay||0)))+(D.steadyPay?row('Smooth ride','',cash(D.steadyPay)):'')+(D.fees?row('Fines and repairs','','−'+cash(D.fees)):'')+(bonus?row('White glove bonus','',cash(bonus)):'')+(quick?row('On time','',cash(quick)):'')+'</div>'+tripLog();
 if(r.ok||sandbox)html+='<div class="summary"><b>Paycheck</b><strong>'+cash(total)+'</strong></div>'+(sandbox?'':'<p class="credited">'+(total>old?cash(total-old)+' added to the bank':'Beat '+cash(old)+' to earn more')+'</p>');
 else html+='<p>Bring at least '+needed()+' of '+parts.length+' pieces to get paid. Try a lower stack, tighter straps on the top layer, and brake earlier.</p>';
 if(!sandbox&&r.ok&&last)html+='<p><b>'+(job.tow?'County champion!':'Career complete!')+'</b> '+rank()+' · '+starCount()+' of 36 stars.</p>';
 if(sandbox)html+=button('fresh','New load','box','btn primary');
 else if(r.ok)html+=job.index===5?button('pairCampaign','Trailer jobs','tow','btn primary'):job.index===11?'':button('next',job.tow?'Next trailer job':'Next move',job.tow?'tow':'truck','btn primary');
 if(!sandbox)html+=button('parts','Truck parts · <span class="bankAmt">'+cash(stats.bank)+'</span>','cash');
 html+='<div class="two">'+button('retry','Retry drive','reset')+button('repack','Repack','box')+'</div>'+button('menu','Main menu','home','btn dark');
 receiptHTML=html;openOverlay(html,'receipt');SFX.play(r.ok||sandbox&&r.arrived?'finish':'lost')
}
