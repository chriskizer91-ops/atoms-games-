// ---------------------------------------------------------------------------
// The road under the rig. Redline's vehicle runs in world space; these turn the
// winding county road, its bumps, potholes and ramps into ground it can feel.
// Its axes: x forward (our -Z), y up, z right (our +X).
// ---------------------------------------------------------------------------
let rigSim=null;const RF={x:0,z:0,tx:1,tz:0,k:0,d:0,m:1,near:[],side:[],verge:'dirt'};
const PIT={r:1.12,deep:.075},HUMP={h:.115,l:1.0},RAMP={h:.96,l:5.8,w:1.54};
function locate(x,z,d){
 for(let i=0;i<3;i++){const k=slope(d);d+=((x-d)+(z-pathX(d))*k)/(1+k*k)}
 const k=slope(d),m=Math.sqrt(1+k*k);return {d,k,m,lane:((z-pathX(d))-(x-d)*k)/m}
}
// Refresh the local frame of the road once a tick; wheels then need no trigonometry.
function roadFrame(x,z){
 const p=locate(x,z,D.s);RF.d=p.d;RF.m=p.m;RF.tx=1/p.m;RF.tz=p.k/p.m;RF.x=p.d;RF.z=pathX(p.d);RF.k=curve(p.d)/(p.m*p.m*p.m);
 RF.near.length=RF.side.length=0;
 for(const e of roadEvents){
   if(e.d<p.d-13)continue;if(e.d>p.d+11)break;
   if(e.type!=='pit'&&e.type!=='bump'&&e.type!=='ramp')continue;
   if(!e.at){const q=roadPos(e.d,e.type==='bump'?0:e.lane),k=slope(e.d),m=Math.sqrt(1+k*k);e.at=[-q.z,q.x,1/m,k/m]}
   if(e.type==='ramp'&&!e.solid){if(!e.over)RF.side.push(e);continue}RF.near.push(e)
 }
 return p
}
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function featureHeight(x,z){
 let h=0;
 for(const e of RF.near){
   const [ex,ez,tx,tz]=e.at,rx=x-ex,rz=z-ez,a=rx*tx+rz*tz,c=-rx*tz+rz*tx;
   if(e.type==='pit'){const r=Math.hypot(a,c)/PIT.r;if(r<1)h-=PIT.deep*ease(1,.62,r)}
   else if(e.type==='bump'){if(Math.abs(a)<HUMP.l&&Math.abs(c)<5.9)h+=HUMP.h*Math.cos(a/HUMP.l*PI/2)**2}
   else if(a>-RAMP.l&&a<.02&&Math.abs(c)<RAMP.w)h=Math.max(h,RAMP.h*(1+a/RAMP.l))
 }
 return h
}
function groundAt(x,z,o){
 const rx=x-RF.x,rz=z-RF.z,s=rx*RF.tx+rz*RF.tz,lane=-rx*RF.tz+rz*RF.tx-.5*RF.k*s*s,off=Math.abs(lane);
 // Fine texture: a few millimetres on tarmac, a couple of centimetres on the verge.
 const A=off<5.75?.0022:off<6.4?.007:.013,u=x*1.9+z*.7,w=x*4.7-z*1.3;
 let y=A*(Math.sin(u)+.6*Math.sin(w)),gx=A*(1.9*Math.cos(u)+2.8*Math.cos(w)),gz=A*(.7*Math.cos(u)-.8*Math.cos(w));
 if(RF.near.length){
   const e=.03,h=featureHeight(x,z);
   if(h!==0||RF.near.some(n=>n.type==='ramp')){y+=h;gx+=clamp((featureHeight(x+e,z)-featureHeight(x-e,z))/(2*e),-1.2,1.2);gz+=clamp((featureHeight(x,z+e)-featureHeight(x,z-e))/(2*e),-1.2,1.2)}
 }
 const l=Math.sqrt(1+gx*gx+gz*gz);o.y=y;o.n[0]=-gx/l;o.n[1]=1/l;o.n[2]=-gz/l;o.surf=off<5.8?'asphalt':off<6.4?'gravel':RF.verge;return o
}
// Posts, fences and rails line both sides: nothing gets past seven metres out.
function roadWall(P,o){
 // A ramp met from beside is a solid block, not a slope.
 for(const e of RF.side){
   const [ex,ez,tx,tz]=e.at,qx=P[0]-ex,qz=P[2]-ez,u=qx*tx+qz*tz,c=-qx*tz+qz*tx;
   if(u>-RAMP.l&&u<0&&Math.abs(c)<RAMP.w&&P[1]<RAMP.h*(1+u/RAMP.l)){const n=Math.sign(c)||1;o.pen=Math.min(RAMP.w-Math.abs(c),.008);o.n[0]=-tz*n;o.n[1]=0;o.n[2]=tx*n;D.sideRamp=D.clock;return true}
 }
 const rx=P[0]-RF.x,rz=P[2]-RF.z,s=rx*RF.tx+rz*RF.tz,lane=-rx*RF.tz+rz*RF.tx-.5*RF.k*s*s,pen=Math.abs(lane)-7.0;
 if(pen<=0||P[1]>1.7)return false;
 const g=-Math.sign(lane),a=RF.k*s;o.pen=pen;o.n[0]=-(RF.tz+a*RF.tx)*g;o.n[1]=0;o.n[2]=(RF.tx-a*RF.tz)*g;const l=Math.hypot(o.n[0],o.n[2]);o.n[0]/=l;o.n[2]/=l;return true
}
const WET=[0,.38,0,.12,.95,0];
const rigMass=()=>rigSim?rigSim.mass:2500;
function hitRig(f,r,yaw,towed){if(!rigSim)return;rigSim.hit(f,r,yaw,towed);D.shake=Math.max(D.shake,Math.min(.16,Math.hypot(f,r)*.05))}
function clearJunk(){for(const m of junk)m.view.removeFromParent();junk=[]}
function initDrive(){
 const up=stats.up;
 D={rpm:775,gear:1,shift:0,throttle:0,bite:0,slip:0,shoulder:0,slide:0,pedal:null,fees:0,s:0,lane:0,v:0,vx:0,turn:0,y:0,roll:0,pitch:0,grade:0,lift:0,flash:0,kick:0,
    seconds:0,lastHit:-4,load:totalWeight(),height:loadHeight(),cruise:false,steer:0,tap:0,tapTime:0,ramp:null,air:false,airT:0,shake:0,drift:0,
    camV:0,log:[],streak:0,smooth:0,press:[1,1],felt:{x:0,y:0,z:0},gasUp:-9,cruiseV:12,towAngle:0,trailerLb:0,rolled:0};
 tipCash=0;clearJunk();setupRoad();for(const e of roadEvents)e.solid=e.over=false;
 RF.verge=job.zone===2||job.zone===5?'dirt':'grass';
 rigSim=new RedlineRig.HaulRig({tow:!!job.tow,shocks:up.shocks||0,springs:!!up.springs,tires:!!up.tires,engine:!!up.engine,swayBar:!!up.tow,traction:stats.traction||1,wet:WET[job.zone]||0,ground:groundAt,wall:roadWall,track:job.tow?2*Math.abs(trailerModel.wheels[0].position.x):0});
 const o=roadPos(0,0);D.cam=-Math.atan(slope(0));roadFrame(-o.z,o.x);rigSim.place(-o.z,o.x,D.cam);
 syncLoad();
 // Let the springs take the weight before anyone is watching.
 for(let i=0;i<260;i++)rigSim.tick(1/120,2,{thr:0,brk:1,steer:0,park:true});
 rigSim.carry.fill(0);rigSim.carryT.fill(0);readRig(0);
 resetRoadFx();resetSignals();spawnTraffic();updateRoad(0);SFX.music(false);SFX.play('start')
}
// The cargo is real mass on the springs: where it sits changes how the truck stands, stops and turns.
function syncLoad(){
 const bed=[],deck=[];let lb=0,tlb=0,top=2.2;
 for(const p of parts)if(!p.lost&&!airborne(p)){
   const b=p.b,c=b.position,h=b.half,m=b.mass;lb+=items[p.id][4];top=Math.max(top,bounds(p).upperBound.y);
   (p.tow?deck:bed).push({m,x:-c.z,y:c.y,z:c.x,ix:m*(h[0]*h[0]+h[1]*h[1])/3,iy:m*(h[0]*h[0]+h[2]*h[2])/3,iz:m*(h[1]*h[1]+h[2]*h[2])/3});if(p.tow)tlb+=items[p.id][4]
 }
 rigSim.setLoad(bed,deck);D.load=lb;D.trailerLb=tlb;return top
}
// A piece in mid-air presses on nothing, so the springs must not carry it.
function airborne(p){
 const a=bounds(p),low=a.lowerBound.y;if(low<2.3||p.b.position.z<.7&&low<2.75)return false;
 for(const q of parts)if(q!==p&&!q.lost&&q.tow===p.tow){const b=bounds(q);if(b.upperBound.y>low-.5&&b.lowerBound.y<low&&b.upperBound.x>a.lowerBound.x&&b.lowerBound.x<a.upperBound.x&&b.upperBound.z>a.lowerBound.z&&b.lowerBound.z<a.upperBound.z)return false}
 return true
}
// In a rollover the road is not in the bed's own world: once a piece reaches it, it is off the truck.
function onRoad(p){
 const b=p.tow&&rigSim.trailer?rigSim.trailer:rigSim.truck;if(b.M[4]>.8)return false;
 const o=p.b.position;return rigSim.at(b,[-o.z,o.y,o.x])[1]<.16
}
// What a passenger in each bed would feel, handed to that bed's rigid bodies.
function feelTheRide(){
 const put=(w,f)=>{w.moving=true;w.gravity.set(f.g[2],f.g[1],-f.g[0]);w.omega.set(f.w[2],f.w[1],-f.w[0]);w.alpha.set(f.a[2],f.a[1],-f.a[0])};
 put(world,rigSim.field);if(towWorld&&rigSim.trailer)put(towWorld,rigSim.fieldT);
 const k=1-Math.exp(-1/120/.05);D.press[0]=mix(D.press[0],-rigSim.field.g[1]/GRAV,k);if(rigSim.trailer)D.press[1]=mix(D.press[1],-rigSim.fieldT.g[1]/GRAV,k)
}
// --- Hands and feet, shaped the way Redline shapes them ----------------------
function tapSteer(k){
 const n=k==='left'?-1:k==='right'?1:0;if(n){D.tap=n;D.tapTime=.1}
}
function driveInput(dt){
 const held=down('gas'),pad=Object.values(pads).includes('gas'),brake=down('brake');
 if(held&&!D.gasOn)D.floor=D.clock-D.gasUp<.33;if(!held&&D.gasOn)D.gasUp=D.clock;D.gasOn=held;D.clock=(D.clock||0)+dt;
 // Half throttle, or a quick double tap for the floor. On screen, sliding the thumb up gives more and down gives less.
 let gas=held?(pad&&!D.floor?1-(1-clamp(D.pedal??.27,0,1))**2.2:D.floor?1:.5):0;
 if(brake||held)D.cruise=false;
 if(D.cruise)gas=clamp(.16+(D.cruiseV-D.v)*.3+.00042*D.v*D.v,0,.75);
 D.throttle+=clamp(gas-D.throttle,-8*dt,6*dt);D.bite+=clamp((brake?(D.foot??1):0)-D.bite,-10*dt,8*dt);
 let cmd=(down('right')?1:0)-(down('left')?1:0);D.tapTime-=dt;if(!cmd&&D.tapTime>0)cmd=D.tap;
 const rate=cmd===0?6:D.steer!==0&&Math.sign(cmd)!==Math.sign(D.steer)?8:3.2;
 D.steer+=clamp(cmd-D.steer,-rate*dt,rate*dt);
 let steer=D.slide||D.steer;
 if(stats.guide)steer=guideHand(steer);
 // Reverse only when it is needed: a second and a half on the brake, unless the truck is simply waiting its turn.
 // Skewed across the road near a signal could be either, so there it takes longer than any red light lasts.
 const crooked=Math.abs(D.turn)>.35||Math.abs(D.lane)>4.9,near=carAhead(),queued=near&&near.d-D.s<12;
 const signal=roadEvents.some(e=>e.d>D.s-4&&e.d-D.s<(queued?70:30)&&!e.done&&(e.type==='light'&&(e.state==='red'||e.state==='yellow')||e.type==='stop'));
 const over=roadEvents.some(e=>(e.type==='light'||e.type==='stop')&&e.done&&e.d>D.s-1&&e.d<D.s+3); // stopped a little past the line
 D.queue=brake&&D.v<.3&&(queued||signal||over)?(D.queue||0)+dt:0;
 const waiting=crooked?signal&&D.queue<5:signal||over&&D.queue<5||queued&&D.queue<8;
 D.stuck=brake&&D.v<.3&&!waiting?(D.stuck||0)+dt:rigSim.truck.rev?D.stuck:0;
 return {steer,thr:D.throttle,brk:D.stuck>1.5&&!rigSim.truck.rev&&brake?1:D.bite,hb:0,park:!(D.stuck>1.5)}
}
// Bend assist: a steady hand that follows the road and leaves the lane choice to you.
function guideHand(ask){
 const V=rigSim.truck,v=Math.max(3,V.vf),wb=V.c.wb,ahead=curve(D.s+v*.22)/RF.m**3;
 const limit=Math.min(V.c.lock,V.tyre.aPk*1.6+wb*9/Math.max(v*v,1)),want=ask*Math.min(v*.3,4.6);
 const angle=wb*ahead+.0031*v*v*ahead+(want-D.vx)*(.62/(v+4))-(V.w[1]*-1-ahead*v)*.055;
 return clamp(angle/limit,-1,1)
}
// --- Reading the machine back ------------------------------------------------
function readRig(dt){
 const V=rigSim.truck,o=rigSim.at(V,[0,0,0]),M=V.M,yaw=Math.atan2(-M[6],M[0]),p=roadFrame(o[0],o[2]),road=-Math.atan(p.k);
 D.s=p.d;const lane=D.lane;D.lane=p.lane;D.vx=dt?mix(D.vx,(p.lane-lane)/dt,.4):0;
 D.v=Math.abs(V.vf)<.03?0:Math.abs(V.vf);D.rev=V.rev;D.turn=road-yaw;D.yaw=yaw;D.lift=Math.max(0,o[1]);D.roll=-Math.asin(clamp(M[5],-1,1));D.pitch=Math.asin(clamp(M[3],-1,1));D.ox=o;
 D.rpm=V.pt.we*30/PI;D.shift=V.pt.shiftT||0;D.gear=V.pt.gear;D.frontSteer=-V.steer;
 let slip=0;for(const w of V.wheels)if(w.contact)slip=Math.max(slip,w.sg);D.slip=mix(D.slip,clamp((slip-1.02)*.85,0,1)*clamp(D.v*.2,0,1),dt?1-Math.exp(-dt*14):1);
 D.shoulder=clamp((Math.abs(D.lane)-4.75)*1.2,0,1);
 const air=V.airT>.05;if(air)D.airT+=dt;
 if(air&&!D.air)D.jumpV=D.v;
 if(!air&&D.air){
   const down=V.ev.land;if(D.airT>.22&&D.jumpV*2.237>=26&&D.jumped){tipCash+=25;D.coin=.63;SFX.play('cash');toast('Air time  +$25',false,1250);note('Took the ramp at '+Math.round(D.jumpV*2.237)+' mph',25,'jump')}
   if(down>1)SFX.play('bump',clamp(down*.32,.2,1.2));D.shake=Math.max(D.shake,Math.min(.17,down*.04));D.airT=0;D.jumped=false;blame('landing')
 }
 D.air=air;
 const T=rigSim.trailer;
 if(T){
   const t=D.tow||(D.tow={sway:0}),ax=rigSim.at(T,[-1.65,0,0]),q=locate(ax[0],ax[2],D.s-5),f=rigSim.fold(),was=D.towAngle;
   t.lane=q.lane;t.d=q.d;t.up=Math.max(0,ax[1]);t.air=T.airT>.05;D.towAngle=f;t.sway=dt?mix(t.sway,(f-was)/dt,1-Math.exp(-dt*9)):0
 }
}
const cornersOver=(e,l)=>Math.abs(e.lane-l);
function roadStep(dt){
 const top=syncLoad();D.height=mix(D.height,top,dt*2.2);
 const inp=driveInput(dt);if(D.over){inp.thr=0;inp.brk=1;inp.steer=0}
 rigSim.tick(dt,2,inp);readRig(dt);
 if(D.v>.3||D.s>.5)D.seconds+=dt;else D.parked=(D.parked||0)+dt;
 // Accelerations with gravity taken out, in the bed's axes, for the ride meter and the log.
 const a=rigSim.felt;D.felt={x:a[2],y:a[1],z:a[0]};
 D.flash=Math.max(0,D.flash-dt);D.shake*=1-7.3*dt;
 wheelNoise();signalStep(dt);trafficStep(dt);steadyStep(dt);
 const front=D.s+1.78,mph=()=>Math.round(D.v*2.237)+' mph';
 D.ramp=null;
 for(const e of roadEvents){
   const gap=e.d-D.s;if(gap>9)break;if(gap< -13)continue;
   const near=cornersOver(e,D.lane);
   if(e.type==='coin'){if(!e.hit&&gap<2.25&&gap>-2.5){e.hit=true;if(near<1.49&&D.lift<2.4){tipCash+=5;e.obj.visible=false;SFX.play('cash');D.coin=.47}}continue}
   if(e.type==='ramp'){
     if(!e.hit&&front>e.d-RAMP.l-.15){e.hit=true;e.solid=near<2.35}
     if(e.solid){if(gap>-1.9)D.ramp=e;if(gap<0&&near<1.6)D.jumped=true;if(gap<(job.tow?-11.5:-3)){e.solid=false;e.over=true}}
     continue
   }
   if(e.hit)continue;
   if(e.type==='pit'||e.type==='bump'){if(front>e.d-.6){e.hit=true;if(e.type==='bump'||near<2.05){blame((e.type==='pit'?'pothole at ':'speed bump at ')+mph());D.lastHit=D.seconds}}}
   else if(e.type==='gate'){
     const nose=near<2.3&&gap<2.95&&D.lift<.8,tail=D.tow&&!D.tow.air&&Math.abs(e.lane-D.tow.lane)<2.55&&Math.abs(e.d-D.tow.d)<1.6;
     if(nose||tail){
       e.hit=true;const v=D.v,obj=e.obj.clone();e.obj.visible=false;scene.add(obj);obj.position.copy(roadPos(e.d,e.lane));
       junk.push({view:obj,t:0,v:roadPos(e.d+1,e.lane).sub(roadPos(e.d,e.lane)).multiplyScalar(v*.85).add(V((e.lane-D.lane)*.9,2.2+v*.12,0))});
       // Eighty kilos of timber and sandbags.
       hitRig(-v*80*1.3/rigMass(),0,Math.sign(D.lane-e.lane)*.02*Math.min(1,v/12),!nose);D.flash=.13;const again=D.seconds-(D.gateAt??-9)<1.5;D.gateAt=D.seconds;D.lastHit=D.seconds;blame('barricade at '+mph());
       // Two boards side by side are one mistake.
       if(!again){D.fees+=35;note((nose?'Drove through':'Trailer clipped')+' a barricade at '+mph(),-35,'crash');toast((nose?'Barricade repair':'Trailer clipped a barricade')+'  −$35',true,1350)}SFX.play('crash',clamp(v*.07,.3,1))
     }else if(gap<(job.tow?-12:-4))e.hit=true
   }
 }
 trouble(dt);
 stepPieces(dt);
 if(!D.over&&D.s>=job.length){D.s=job.length;finishJob()}
}
// Bumps you hear are bumps the springs really took.
function wheelNoise(){
 let hard=0;for(const b of [rigSim.truck,rigSim.trailer])if(b)for(const w of b.wheels){hard=Math.max(hard,w.cv||0);w.cv=0;if(w.bot){hard=Math.max(hard,w.bot*1.6);w.bot=0}}
 if(hard>.85&&!(D.thump>D.clock)){D.thump=D.clock+.14;SFX.play('bump',clamp(hard*.3,.15,1));D.shake=Math.max(D.shake,clamp((hard-.8)*.022,0,.07))}
}
// Walls, folds and rollovers.
function trouble(dt){
 const V=rigSim.truck,T=rigSim.trailer,hit=Math.max(V.ev.wall,T?T.ev.wall*.8:0);
 if(hit>1.4&&!(D.wallAt>D.seconds-1.5)){
   D.wallAt=D.seconds;const fee=Math.round(Math.min(160,25+hit*18));D.fees+=fee;D.flash=.13;blame('roadside at '+Math.round(D.v*2.237)+' mph');const ramp=D.clock-(D.sideRamp??-9)<.3;note(ramp?'Hit the side of the ramp':'Went into the roadside',-fee,'crash');toast((ramp?'Hit the ramp':'Roadside damage')+'  −$'+fee,true,1400);SFX.play('crash',clamp(hit*.2,.3,1.1))
 }
 V.ev.wall=V.ev.land=V.ev.scrape=V.ev.ground=V.ev.gscr=0;if(T)T.ev.wall=T.ev.ground=T.ev.scrape=0;
 if(T&&Math.abs(D.towAngle)>1.05&&!D.folded){D.folded=true;D.flash=.13;note('Jackknifed the trailer',0,'crash');toast('Jackknife! Ease off and straighten up',true,1900);SFX.play('crash',.7)}
 if(D.folded&&Math.abs(D.towAngle)<.4)D.folded=false;
 const lean=Math.min(V.M[4],T?T.M[4]+.12:1);
 if(lean<.8&&!D.tipping){D.tipping=true;D.tipV=D.v}else if(lean>.95)D.tipping=false;
 if(lean<.62)D.rolled+=dt;else D.rolled=Math.max(0,D.rolled-dt*2);
 if(D.rolled>.9&&!D.over){D.over=true;D.overAt=D.seconds;note(V.M[4]<.62?'Rolled the truck':'Rolled the trailer',-250,'crash');SFX.play('crash',1.1);toast('Rolled over',true,2200)}
 if(D.over&&D.seconds-D.overAt>2.1||D.over&&(D.wait=(D.wait||0)+dt)>2.6)rolledOver()
}
function rolledOver(){
 if(dialog)return;
 openOverlay('<div class="kicker">'+job.name+' · '+formatClock(D.seconds)+'</div><h2>On its side</h2><p>'+(rigSim.truck.M[4]<.62?'The truck':'The trailer')+' started to go at '+Math.round((D.tipV||0)*2.237)+' mph. Keep the heavy pieces on the floor and the tall ones strapped, and take that bend slower.</p>'+tripLog()+button('repack','Repack lower','box','btn primary')+'<div class="two">'+button('retry','Retry drive','reset')+button('menu','Main menu','home','btn dark')+'</div>','receipt')
}
// --- Drawing the machine where the physics put it ------------------------------
const simQ=new T.Quaternion(),simY=new T.Quaternion(),steerQ=new T.Quaternion(),steerEuler=new T.Euler(0,0,0,'YXZ'),upY=new T.Vector3(0,1,0);
const drawQ=(q,o)=>o.set(q[2],q[1],-q[0],q[3]);
function updateRoad(dt){
 const d=D.s,V=rigSim.truck,o=D.ox;
 vehicle.position.set(o[2],0,-o[0]);vehicle.rotation.set(0,D.yaw,0);
 simY.setFromAxisAngle(upY,-D.yaw);rig.position.set(0,o[1],0);rig.quaternion.copy(simY).multiply(drawQ(V.q,simQ));
 for(const w of truck.wheels){
   const front=w.position.z<0,wh=V.wheels[(front?0:2)+(w.position.x>0?1:0)];
   w.position.y=rigSim.hubY[wh.i]-wh.len;steerEuler.set(-wh.ang%(2*PI),front?-V.steer:0,0,'YXZ');w.quaternion.setFromEuler(steerEuler)
 }
 if(typeof shadow!=='undefined'&&shadow)shadow.material.opacity=1/(1+D.lift*1.4);
 if(job.tow)syncTow();
 updateRoadFx(dt);drawTraffic();
 sun.target.position.copy(vehicle.position);
 for(let s of sections){
   let ahead=s.userData.s-d;
   s.visible=ahead>-82&&ahead<(lite?136:185);
   if((ahead < -150 || ahead > 270)&&s.userData.dressed){
     for(let i=s.children.length-1;i>=0;i--){const m=s.children[i];if(m.userData.verge){s.remove(m);m.geometry.dispose()}}
     s.userData.dressed=false;
   }
   if(ahead>-85&&ahead<205&&!s.userData.dressed){dressVerge(s,s.userData.s,job.zone);s.userData.dressed=true}
 }
 for(const e of roadEvents)if(e.mast)e.mast.visible=d<e.d+(job.tow?1.2:2.8);
 for(let ev of roadEvents)if(ev.type==='coin'&&!ev.hit){ev.obj.visible=ev.d-d>-2;if(ev.d-d<125&&ev.d>d)ev.obj.rotation.y=clock*2.98+ev.d*.03}
 for(let m of junk){
   m.t+=dt;m.view.position.addScaledVector(m.v,dt);m.v.y-=dt*GRAV;
   if(m.view.position.y<.27){m.view.position.y=.27;m.v.y*=-.32;m.v.z*=.6;m.v.x*=.6;if(m.w)m.w.multiplyScalar(.6)}
   if(m.w){const s=m.w.length();if(s>.05){simQ.setFromAxisAngle(steerV.copy(m.w).divideScalar(s),s*dt);m.view.quaternion.premultiply(simQ)}}else{m.view.rotation.x+=dt*2;m.view.rotation.z+=dt*1.8}
   if(m.t>4.5)m.view.removeFromParent()
 }
 junk=junk.filter(m=>m.t<=4.5)
}
const steerV=new T.Vector3();
function syncTow(){
 const t=rigSim.trailer,m=rigSim.at(t,[1.42,0,0]);
 trailerMount.position.set(m[2],m[1],-m[0]);drawQ(t.q,trailerMount.quaternion);trailerMount.updateMatrixWorld(true);
 const axle=trailerMount.localToWorld(V(0,0,WHEELBASE-.70)),yaw=Math.atan2(-t.M[6],t.M[0]);
 towShadow.position.set(axle.x,.005,axle.z);towShadow.rotation.set(-PI/2,yaw,0,'YXZ');
 towShadow.material.opacity=1/(1+Math.max(D.tow.up,0)*1.2);
 for(const w of trailerModel.wheels){const wh=t.wheels[w.position.x>0?1:0];w.rotation.x=-wh.ang%(2*PI);w.position.y=.374+(rigSim.trailer.o.rest-rigSim.trailer.o.static/rigSim.trailer.o.k)-wh.len}
 const brake=down('brake');tailFlare.visible=(sceneTime()===2||brake)&&D.tow.up<.07;tailFlare.children[0].material.opacity=brake?.89:.52
}
// Lost cargo carries the truck's speed plus its own.
function throwPiece(p){
 const m=p.view,r=p.tow&&rigSim.trailer?rigSim.trailer:rigSim.truck,frame=p.tow?trailerBed:rig;frame.updateMatrixWorld(true);scene.attach(m);
 const q=new T.Quaternion();frame.getWorldQuaternion(q);const v=V(p.b.velocity.x,p.b.velocity.y,p.b.velocity.z).applyQuaternion(q),w=V(p.b.angularVelocity.x,p.b.angularVelocity.y,p.b.angularVelocity.z).applyQuaternion(q);
 v.x+=r.v[2];v.y+=r.v[1];v.z-=r.v[0];junk.push({view:m,t:0,v,w})
}
// --- Chase camera: Redline's springs, raised for the load and set back for the trailer ----
const camSpring=(x,v,t,w,dt)=>{const a=2*dt*w,b=dt*dt*w*w,n=(x*(1+a)+dt*v+b*t)/(1+a+b);return [n,dt?(n-x)/dt:v]};
function chaseYaw(dt){
 const V=rigSim.truck;let dx=V.M[0],dz=V.M[6];const h=Math.hypot(dx,dz)||1;dx/=h;dz/=h;
 if(D.v>3&&!D.rev){const s=Math.hypot(V.v[0],V.v[2])||1,vx=V.v[0]/s,vz=V.v[2]/s,k=clamp((D.v-3)/12,0,1)*.45*(vx*dx+vz*dz>0?1:0);dx+=vx*k;dz+=vz*k}
 let d=Math.atan2(-dz,dx)-D.cam;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;
 // A long rig in a bend: let the view lean towards where the road goes.
 [D.cam,D.camV]=camSpring(D.cam,D.camV,D.cam+d,3.6+clamp(D.v/12,0,3),dt);return D.cam
}
function driveCamera(dt){
 const tow=job.tow,body=vehicle.position,yaw=chaseYaw(dt),sn=Math.sin(yaw),cs=Math.cos(yaw),forward=V(-sn,0,-cs),right=V(cs,0,-sn),shake=D.shake,at=D.seconds,high=clamp(D.height-2.28,0,3.7);
 const heave=(D.camLift=mix(D.camLift||0,rig.position.y,dt?1-Math.exp(-dt*16):1));
 let pos,aim,fov,anchor;D.cameraMoving=false;
 const hood=driveLook===3,wheel=driveLook===4,track=driveLook===5,side=driveLook===1,up=driveLook===2;
 if(hood||wheel){
   const left=D.lane>0?-1:1,q=V();
   pos=rig.localToWorld(hood?V(-.38,1.82,-1.452):V(left*1.284,.69,2.10));aim=rig.localToWorld(hood?V(-.38,1.62,-18):V(left*.4,1.0,-15));aim.addScaledVector(right,-D.turn*0);void q;
   anchor=hood?.48:.445;fov=(narrow?74:62)+clamp(D.v*.172,0,11)
 }else{
   // Look direction and camera arm are sprung separately, so the truck turns within the frame before the view follows.
   const dist=(narrow?8.9:7.6)+clamp(D.v*.03,0,1.6)+(tow?(narrow?5.6:5.3):0)+high*.5+(side?-.4:track?-2.3:0),tall=(side?2.15:track?.75:2.95)+(tow?1.15:0)+high*(track?.5:1.02)+(up?5.2:0),out=side?-Math.min(narrow?2.5:4.6,6.6+D.lane):track?Math.min(narrow?3.6:5.6,6.6-D.lane):0;
   const want=V().addScaledVector(forward,-dist).addScaledVector(right,out);want.y=tall;
   if(!D.arm||D.look!==driveLook){D.arm=want.clone();D.armV=V();D.look=driveLook}
   for(const k of ['x','y','z'])[D.arm[k],D.armV[k]]=camSpring(D.arm[k],D.armV[k],want[k],k==='y'?5:7,dt);
   pos=body.clone().add(D.arm);pos.y+=.9+heave*.8;
   aim=body.clone().addScaledVector(forward,(side||track?.4:2.4)-(tow?2.3:0));aim.y=1.34+heave*.8+high*.5+(tow?.1:0);
   fov=(narrow?66:track?60:54)+clamp(D.v*.172,0,11.5);anchor=narrow?.55:tow?.51:.555;if(side)anchor+=.03
 }
 pos.x+=shake*Math.sin(at*72)*.8;pos.y+=shake*Math.cos(at*85)*.6;if(pos.y<.5)pos.y=.5;
 return frameCamera(pos,aim,fov,.5,anchor)
}
