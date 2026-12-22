# --- beds and pieces on the new engine -------------------------------------
a=s.index("function makeBed(towed){"); b=s.index("function buildBed(){")
s=s[:a]+"""function makeBed(towed){
 const walls=[[0,.88,1.46,2.18,.30,2.9,'floor']];
 for(let x of [-1.05,1.05])walls.push([x,1.21,1.46,.10,.50,2.86]);
 walls.push([0,1.21,2.85,2,.5,.10],[0,1.19,.07,2,.46,.10]);
 if(!towed)walls.push([0,1.39,-.69,2.05,1.54,1.43],[0,1,-2.1,2.11,.82,1.39]);
 return new BedWorld(walls,bedGrip())
}
"""+s[b:]
rep(""" world=makeBed(false);bed=world.bodies[0];
 towWorld=job.tow?makeBed(true):null;shaking=0""",""" world?.free();towWorld?.free();world=makeBed(false);towWorld=job.tow?makeBed(true):null;shaking=0""")
rep("function mass(id){return Math.sqrt(items[id][4]/10)}\n","const LB=.45359;\nfunction mass(id){return items[id][4]*LB}\nconst bedGrip=()=>stats.up.liner?.78:.5;\n")
a=s.index(" let a=items[id], b=new C.Body({mass:mass(id)"); b=s.index(" b.quaternion.copy(q);(towed?towWorld:world).addBody(b);")
s=s[:a]+""" const a=items[id],shape=SHAPES[id]||{},half=[a[1]/2,a[2]/2,a[3]/2];
 const b=new BedBody({mass:mass(id),half,boxes:shape.boxes||[[0,0,0,...half]],com:shape.com,friction:shape.friction??.5,restitution:shape.restitution??.05});
"""+s[b:]
# parked well clear of the bed until setPos puts it somewhere
rep(" b.quaternion.copy(q);(towed?towWorld:world).addBody(b);"," b.quaternion.copy(q);b.position.set(0,40+parts.length*4,0);")
a=s.index(" parts.push(p);p.view=spawnModel(id,p.tow);b.piece=p;"); b=s.index("function setPos(p,x,y,z,q=p.rot){")
s=s[:a]+""" parts.push(p);p.view=spawnModel(id,p.tow);b.piece=p;(towed?towWorld:world).addBody(b);return p
}
"""+s[b:]
rep("b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();b.aabbNeedsUpdate=true;b.wakeUp();","b.angularVelocity.setZero();b.updateAABB();b.base=b.shock=b.peak=0;p.grace=.3;b.wakeUp();")
rep("function bounds(p){if(p.b.aabbNeedsUpdate)p.b.updateAABB();return p.b.aabb}","function bounds(p){return p.b.aabb}")
# let the real shape settle into gaps the envelope cannot see
rep(" return [x,floor+h/2+.016,z]\n}\nfunction bestSpot(p){",""" return [x,floor+h/2+.016,z]
}
// The same spot, with the piece's true shape lowered onto whatever is there.
function rested(p,at){
 const y=physicsFor(p).rest(p.b,at[0],at[2],p.rot,Math.max(5,at[1]+1));
 return y===null||y>at[1]+.6?at:[at[0],y,at[2]]
}
function bestSpot(p){""")
rep(" return best||landing(p,0,1.46,d)\n"," return rested(p,best||landing(p,0,1.46,d))\n")
rep(" let target=landing(p,x,z,w);setPos(p,...target)"," let target=rested(p,landing(p,x,z,w));setPos(p,...target)")
rep("setPos(p,...landing(p,x,z,d));wakeAll();SFX.play('rotate')","setPos(p,...rested(p,landing(p,x,z,d)));wakeAll();SFX.play('rotate')")
rep("drag.p.drag=false;drag.p.b.position.y+=.032;drag.p.b.aabbNeedsUpdate=true;wakeAll();","drag.p.drag=false;wakeAll();")
# --- stepping the load ------------------------------------------------------
a=s.index("function stepPieces(dt,ax=0,ay=0,az=0){"); b=s.index("</script>",a)
s=s[:a]+"""function stepPieces(dt){
 const run=mode==='drive';
 if(run)feelTheRide();
 else for(const w of [world,towWorld])if(w){
   w.moving=false;w.omega.setZero();w.alpha.setZero();let x=0,y=0,z=0;
   // The shake test: about what a pothole, a hard stop and a fast bend feel like.
   if(shaking>0){const k=Math.sin(Math.min(1,shaking)*PI*.5);x=5.4*k*Math.sin(shaking*9);y=4.2*k*Math.sin(shaking*23);z=5.6*k*Math.sin(shaking*6.1)}
   w.gravity.set(x,-GRAV+y,z)
 }
 if(shaking>0&&!run){shaking=Math.max(0,shaking-dt);wakeAll()}
 applyTies(dt,run);
 world.step(dt);if(towWorld)towWorld.step(dt);
 crushStep(dt,run);
 for(let i=parts.length-1;i>=0;i--){
   const p=parts[i],b=p.b;if(p.drag||p.lost)continue;
   if(p.grace>0){p.grace-=dt;b.peak=0}
   p.thud-=dt;
   const hit=b.peak||0;b.peak=0;
   if(hit>.5){
     const [safe,k]=TOUGH(p.id);
     // A knock and its rebound are one event: only the worst of it counts.
     p.worst=p.thud>0?p.worst:0;
     if(run&&hit>safe&&hit>p.worst){
       const n=Math.min(100-p.damage,Math.round((Math.max(0,hit-safe)-Math.max(0,p.worst-safe))*k*(stats.up.blankets?.66:1)));
       if(n>0){p.damage+=n;p.told2=(p.told2||0)+n;if(p.told2>=6){onImpact(p,p.told2);p.told2=0}}
     }
     p.worst=Math.max(p.worst,hit);
     if(p.thud<=0&&hit>.7)SFX.play('drop',clamp(hit*.22,.12,1));
     p.thud=.22
   }
   if(b.position.y<.39||b.position.y>8||run&&onRoad(p)||Math.abs(b.position.x)>3.1||b.position.z>5||b.position.z< -3.6||!Number.isFinite(b.position.y)){
     if(run){if(p.fixed)anchor(p,false);p.lost=true;const v=b.velocity.clone(),w=b.angularVelocity.clone();physicsFor(p).removeBody(b);b.velocity.copy(v);b.angularVelocity.copy(w);onLost(p)}
     else{discard(p);onReturn(p)}
   }
 }
}
"""+s[b:]
rep("if(id==='liner'&&world){world.defaultContactMaterial.friction=.6;if(towWorld)towWorld.defaultContactMaterial.friction=.6}","if(id==='liner')for(const w of [world,towWorld])w?.setGrip(bedGrip());")
rep("undoPoint();physicsFor(p).removeBody(p.b);\n p.tow=deck=!p.tow;physicsFor(p).addBody(p.b);","undoPoint();physicsFor(p).removeBody(p.b);p.b.position.y+=40;\n p.tow=deck=!p.tow;physicsFor(p).addBody(p.b);")
# --- straps in real units ---------------------------------------------------
rep("const TIE={K1:220,X1:.1,K2:1400,T:[22,55,120],LB:[10,40,110],NAME:['snug','tight','cranked'],N:21,MU:.75};","// Tension in newtons, stretch in metres: 2 in polyester webbing with hand-tightened ratchets.\nconst TIE={K1:9000,X1:.03,K2:34000,T:[250,650,1700],NAME:['snug','tight','cranked'],N:25,MU:.45};\nconst LBF=1/4.448;")
rep("const SHOCK=[1,.82,.66];\n","")
rep("function tieMax(){return stats.up.hd?600:300}","function tieMax(){return stats.up.hd?13000:6500}")
a=s.index("function frameOf(p){"); b=s.index("// A strap is a taut line from rail to rail across the bed.")
s=s[:a]+"""function frameOf(p){
 const f=p.frame||(p.frame={e:[new C.Vec3(),new C.Vec3(),new C.Vec3()],c:p.b.boxes.map(()=>new C.Vec3())}),v=tieR;
 for(let i=0;i<3;i++)p.b.quaternion.vmult(unitAxes[i],f.e[i]);
 p.b.boxes.forEach((k,i)=>{v.set(k[0],k[1],k[2]);p.b.quaternion.vmult(v,f.c[i])});
 return f
}
// Highest point of a piece on the vertical line through (x, z), or -1 if the line misses it.
function topAt(p,x,z){
 const f=p.frame,c=p.b.position,list=p.b.boxes;let top=-1;
 for(let n=0;n<list.length;n++){
   const k=list[n],o=f.c[n],rx=x-c.x-o.x,ry=-c.y-o.y,rz=z-c.z-o.z;let t0=-1e9,t1=1e9;
   for(let i=0;i<3&&t0<=t1;i++){
     const e=f.e[i],q=e.x*rx+e.y*ry+e.z*rz,d=e.y,h=k[3+i];
     if(Math.abs(d)<1e-6){if(Math.abs(q)>h)t1=-1e9}
     else{let a=(-h-q)/d,b=(h-q)/d;if(a>b){const s=a;a=b;b=s}if(a>t0)t0=a;if(b<t1)t1=b}
   }
   if(t0<=t1&&t1>top)top=t1
 }
 return top
}
"""+s[b:]
rep("   const T=Math.min(t.T,tieMax()*1.15),press=TIE.LB[t.lvl]*Math.min(2,t.T/TIE.T[t.lvl]);","   const T=Math.min(t.T,tieMax()*1.15);")
rep("     q.p.tieLb+=press/bends;\n     if(T<.5||q.p.b.sleepState===2)continue;","     if(T<4)continue;")
rep("q.fx=T*(ax+bx);q.fy=T*(ay+by);q.N=Math.hypot(q.fx,q.fy);","q.fx=T*(ax+bx);q.fy=T*(ay+by);q.N=Math.hypot(q.fx,q.fy);q.p.tieLb+=Math.max(0,-q.fy)*LBF;")
rep("const p=q.p,b=p.b,m=b.mass,k=Math.min(1,66*m/p.tieSum),N=q.N*k;","const p=q.p,b=p.b,m=b.mass,k=Math.min(1,(run?90:60)*m/p.tieSum),N=q.N*k;")
rep("const vx=v.x+w.y*rz-w.z*ry,vy=v.y+w.z*rx-w.x*rz,vz=v.z+w.x*ry-w.y*rx;","const o=b.mid||tieR.set(0,0,0),mx=rx-o.x,my=ry-o.y,mz=rz-o.z,vx=v.x+w.y*mz-w.z*my,vy=v.y+w.z*mx-w.x*mz,vz=v.z+w.x*my-w.y*mx;")
# Webbing friction holds a piece still, not only slows it down: the grip carries over from step to step up to its limit.
rep("const stop=.22*m/(dt*(p.tieN||1));","const share=q.N/p.tieSum,cap=TIE.MU*p.tieSum*k,was=p.grip||(p.grip=[0,0]),now=p.gripN||(p.gripN=[0,0]);")
rep("fz-=Math.sign(vz)*Math.min(TIE.MU*N,stop*Math.abs(vz));","const gz=clamp(was[0]-.12*m*vz/dt,-cap,cap)*share;fz+=gz;now[0]+=gz;")
rep("ft=-Math.sign(vt)*Math.min(TIE.MU*N,stop*Math.abs(vt));","ft=clamp(was[1]-.12*m*vt/dt,-cap,cap)*share;now[1]+=ft;")
rep(" for(const p of parts){p.tieN=0;p.tieSum=0;p.tieLb=0;"," for(const p of parts){p.tieN=0;p.tieSum=0;p.tieLb=0;if(p.gripN){p.grip=p.gripN;p.gripN=[0,0]}")
rep("tieF.set(fx,fy,fz);tieR.set(rx,ry,rz);b.applyForce(tieF,tieR)","tieF.set(fx,fy,fz);tieR.set(rx,ry,rz);if(b.sleepState!==2)b.applyForce(tieF,tieR)")
rep("const jump=t.len-t.prev;if(t.prev>0&&jump>(fresh?.04:.15))t.rest+=jump-.02;","const jump=t.len-t.prev;if(t.prev>0&&jump>(fresh?.03:.12))t.rest+=jump-.01;")
rep("t.slack=!contacts.length||tieT(t.len-t.rest)<3;\n   const pressure=TIE.LB[t.lvl]*Math.min(2,tieT(t.len-t.rest)/TIE.T[t.lvl]);\n   for(const q of contacts)q.p.tieLb+=pressure/contacts.length","""t.slack=!contacts.length||tieT(t.len-t.rest)<30;
   const T=tieT(t.len-t.rest),P=t.pts;
   for(let i=1;i<P.length-1;i++){const q=P[i],a=P[i-1],b=P[i+1];if(q.p)q.p.tieLb+=Math.max(0,-T*((a.y-q.y)/(Math.hypot(a.x-q.x,a.y-q.y)||1)+(b.y-q.y)/(Math.hypot(b.x-q.x,b.y-q.y)||1)))*LBF}""")
rep("""'Strap · '+TIE.NAME[p.tie.lvl]+' · '+TIE.LB[p.tie.lvl]+' lb<sub>It holds the stack beneath it. Check the load limit.</sub>'""","""'Strap · '+TIE.NAME[p.tie.lvl]+' · '+Math.round(p.tie.T*LBF)+' lb pull<sub>Drag the piece to slide its strap. Tighter grips harder, and crushes sooner.</sub>'""")
rep("(p.tie.T<3||p.tie.pts.length<3)","(p.tie.T<30||p.tie.pts.length<3)")
rep("   t.T=tieT(t.len-t.rest);\n","   // Webbing is stiff and some pieces are light: keep the spring within what one step can carry, and damp it.\n   let light=60;for(const q of P)if(q.p)light=Math.min(light,q.p.b.mass);\n   const pull=tieT(t.len-t.rest),soft=Math.min(1,.16*light/(dt*dt)/TIE.K2),was=t.lenWas??t.len;t.lenWas=t.len;\n   const base=TIE.T[t.lvl];t.T=Math.max(0,pull>base?base+(pull-base)*soft:pull);if(t.T>0)t.T=Math.max(0,t.T+clamp((t.len-was)/dt*light*9,-t.T*.5,t.T*.5));\n")
# --- crushing under real, changing load -------------------------------------
rep("const CRUSH={scope:30,clock:60,pinball:92,amp:125,drums:62,globe:32,tv:70,plant:45,aquarium:110,lamp:35,guitar:45,carton:130,case:170};","""const CRUSH={scope:55,clock:120,pinball:260,amp:300,drums:110,globe:45,tv:110,plant:75,aquarium:240,lamp:60,guitar:80,carton:240,case:330};
// Knock in m/s a piece shrugs off, and damage per m/s beyond it.
const TOUGH=id=>{const f=items[id][6]||1;return SOFT[id]?[4,8]:f>=1.4?[1.05,30*f/1.6]:f>1?[1.5,24]:[2.1,17]};""")
rep("p.squash=(p.squash||0)+(p.load/CRUSH[p.id]-1)*5*span;","p.squash=(p.squash||0)+(p.load/CRUSH[p.id]-1)*7*span;")
a=s.index("// A jolt multiplies whatever is already sitting on a fragile piece."); b=s.index("// --- Strap webbing drawn along the same path")
s=s[:a]+s[b:]
rep(" const live=parts.filter(p=>!p.lost&&!p.drag);\n for(const p of live)p.load=p.tieLb||0;"," const live=parts.filter(p=>!p.lost&&!p.drag),heavy=side=>mode==='drive'&&!dialog?clamp(D.press?.[side?1:0]??1,.2,3):1;\n for(const p of live)p.load=p.tieLb||0;")
rep("down=items[q.id][4]+q.load,under=[]","down=items[q.id][4]*heavy(q.tow)+q.load,under=[]")
# --- a strapped piece can be dragged to slide its strap along the rail -------
rep(" if(!p||p.fixed)return;\n let b=p.b.position,v=projectBed(e.clientX,e.clientY,1.03);\n if(!v)return;"," if(!p)return;\n let b=p.b.position,v=projectBed(e.clientX,e.clientY,1.03);\n if(!v)return;\n if(p.fixed){drag={p,pid:e.pointerId,x:e.clientX,y:e.clientY,strap:true,from:p.tie.z-v.z};return}")
rep(" let v=projectBed(e.clientX,e.clientY);if(!v)return;\n if(!d.active)undoPoint();"," let v=projectBed(e.clientX,e.clientY);if(!v)return;\n if(d.strap)return slideStrap(d,v);\n if(!d.active)undoPoint();")
rep("function dropGrab(){\n if(drag?.active){","""function slideStrap(d,v){
 const p=d.p,t=p.tie;if(!t)return;if(!d.moved){undoPoint();d.moved=true}
 const a=bounds(p),z=clamp(v.z+d.from,Math.max(.18,a.lowerBound.z+.05),Math.min(2.715,a.upperBound.z-.05));
 if(Math.abs(z-t.z)<.004)return;
 t.z=z;for(const q of parts)if(!q.lost)frameOf(q);
 tiePath(t);t.rest=t.len-tieX(TIE.T[t.lvl]);t.prev=t.len;t.ids=null;clearWeb(p.strap);p.strap=makeWeb(p);wakeAll();dirty=redraw=true
}
function dropGrab(){
 if(drag?.active){""")
# --- engine source -----------------------------------------------------------
rapier=open(R+'rapier.iife.js',encoding='utf-8').read(); assert '</script' not in rapier
phys=open(R+'phys.js',encoding='utf-8').read()
rep("<script>\n// Metre-scale truck frame.","<script>\n/* Rapier 0.21 (Apache-2.0), https://rapier.rs */\n"+rapier+"\n</script>\n<script>\n// Metre-scale truck frame.")
import json
shapes=json.load(open(R+'colliders.json')) if os.path.exists(R+'colliders.json') else {}
SH={k:{x:v[x] for x in ('boxes','com','friction','restitution') if x in v} for k,v in shapes.items()}
def r3(o): return [r3(x) for x in o] if isinstance(o,list) else ({k:r3(v) for k,v in o.items()} if isinstance(o,dict) else round(o,3) if isinstance(o,float) else o)
rep("const items={...FREIGHT,","// Compound shapes in each piece's own frame: [x,y,z, half width, half height, half depth].\nconst SHAPES="+json.dumps(r3(SH),separators=(',',':'))+";\n"+phys+"const items={...FREIGHT,")
BOOT="Promise.all([document.fonts.ready,RAPIER.init()]).then(boot).catch(e=>{$('loader').querySelector('small').textContent='Could not start: '+e.message;console.error(e)});"
