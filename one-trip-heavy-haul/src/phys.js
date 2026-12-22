// ---------------------------------------------------------------------------
// Rigid bodies for the two beds, on Rapier. Real kilograms, compound shapes,
// 9.81 m/s². Each bed is its own world, fixed to the bed; the truck's motion is
// felt as the field a passenger in that bed would feel: linear and angular
// acceleration, centrifugal and Coriolis terms, different at every point.
// Bodies keep plain position / quaternion / velocity objects that game code may
// read or write; writes are picked up before the next step.
// ---------------------------------------------------------------------------
const GRAV=9.81,SOLVE_HZ=120;
let bodyUid=0;
class BedBody{
 constructor({mass=0,boxes=[],com=null,half=[.5,.5,.5],friction=.5,restitution=.04,piece=null}={}){
   this.id=++bodyUid;this.mass=mass;this.boxes=boxes;this.com=com;this.half=half;this.friction=friction;this.restitution=restitution;this.piece=piece;
   this.position=new C.Vec3();this.quaternion=new C.Quaternion();this.velocity=new C.Vec3();this.angularVelocity=new C.Vec3();
   this.aabb={lowerBound:new C.Vec3(),upperBound:new C.Vec3()};
   this.last=new Float64Array(13);this.r=null;this.world=null;this.cols=[];
 }
 get sleepState(){return this.r&&this.r.isSleeping()?2:0}
 wakeUp(){if(this.r)this.r.wakeUp()}
 updateAABB(){
   const q=this.quaternion,h=this.half,p=this.position,x=q.x,y=q.y,z=q.z,w=q.w;
   const ex=Math.abs(1-2*(y*y+z*z))*h[0]+Math.abs(2*(x*y-w*z))*h[1]+Math.abs(2*(x*z+w*y))*h[2];
   const ey=Math.abs(2*(x*y+w*z))*h[0]+Math.abs(1-2*(x*x+z*z))*h[1]+Math.abs(2*(y*z-w*x))*h[2];
   const ez=Math.abs(2*(x*z-w*y))*h[0]+Math.abs(2*(y*z+w*x))*h[1]+Math.abs(1-2*(x*x+y*y))*h[2];
   this.aabb.lowerBound.set(p.x-ex,p.y-ey,p.z-ez);this.aabb.upperBound.set(p.x+ex,p.y+ey,p.z+ez)
 }
 // Force in newtons at a point given relative to the body's origin.
 applyForce(f,rel){
   if(!this.r)return;const p=this.position;this.push();
   this.r.addForceAtPoint(f,{x:p.x+rel.x,y:p.y+rel.y,z:p.z+rel.z},false);this.pushed=true
 }
 push(){
   const p=this.position,q=this.quaternion,v=this.velocity,w=this.angularVelocity,l=this.last,r=this.r;
   if(p.x!==l[0]||p.y!==l[1]||p.z!==l[2]){r.setTranslation(p,true);this.world.stale=true}
   if(q.x!==l[3]||q.y!==l[4]||q.z!==l[5]||q.w!==l[6]){r.setRotation(q,true);this.world.stale=true}
   if(v.x!==l[7]||v.y!==l[8]||v.z!==l[9])r.setLinvel(v,true);
   if(w.x!==l[10]||w.y!==l[11]||w.z!==l[12])r.setAngvel(w,true);
   this.mark()
 }
 mark(){const p=this.position,q=this.quaternion,v=this.velocity,w=this.angularVelocity,l=this.last;l[0]=p.x;l[1]=p.y;l[2]=p.z;l[3]=q.x;l[4]=q.y;l[5]=q.z;l[6]=q.w;l[7]=v.x;l[8]=v.y;l[9]=v.z;l[10]=w.x;l[11]=w.y;l[12]=w.z}
 pull(){
   const r=this.r,t=r.translation(),q=r.rotation(),v=r.linvel(),w=r.angvel();
   const m=r.worldCom();this.mid=this.mid||new C.Vec3();this.mid.set(m.x-t.x,m.y-t.y,m.z-t.z);
   this.position.set(t.x,t.y,t.z);this.quaternion.set(q.x,q.y,q.z,q.w);this.velocity.set(v.x,v.y,v.z);this.angularVelocity.set(w.x,w.y,w.z);
   this.mark();this.updateAABB()
 }
}
class BedWorld{
 // walls: [x,y,z,w,h,d,kind] full sizes, kind 'floor' takes the liner's grip
 constructor(walls,grip){
   const R=RAPIER;this.r=new R.World({x:0,y:-GRAV,z:0});this.r.timestep=1/SOLVE_HZ;this.r.numSolverIterations=4;
   this.queue=new R.EventQueue(true);this.bodies=[];this.byCol=new Map();this.stale=false;this.floors=[];
   this.gravity=new C.Vec3(0,-GRAV,0);this.alpha=new C.Vec3();this.omega=new C.Vec3();this.moving=false;
   this.fixed=this.r.createRigidBody(R.RigidBodyDesc.fixed());
   for(const [x,y,z,w,h,d,kind] of walls){
     const c=this.r.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(kind==='floor'?grip:.38).setRestitution(.04),this.fixed);
     if(kind==='floor')this.floors.push(c)
   }
   this.r.step(this.queue)
 }
 setGrip(g){for(const c of this.floors)c.setFriction(g)}
 free(){this.queue.free();this.r.free();this.r=null;this.bodies.length=0;this.byCol.clear()}
 addBody(b){
   const R=RAPIER,p=b.position,q=b.quaternion;
   const d=R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinearDamping(.02).setAngularDamping(.18).setAdditionalSolverIterations(1);
   b.r=this.r.createRigidBody(d);b.world=this;b.cols=[];
   let vol=0;for(const k of b.boxes)vol+=k[3]*k[4]*k[5];
   for(const k of b.boxes){
     // Slightly rounded corners: pieces slide past each other instead of catching.
     const rr=Math.min(.012,k[3]*.3,k[4]*.3,k[5]*.3);
     const c=R.ColliderDesc.roundCuboid(k[3]-rr,k[4]-rr,k[5]-rr,rr).setTranslation(k[0],k[1],k[2]).setFriction(b.friction).setRestitution(b.restitution)
       .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(Math.max(40,b.mass*14));
     if(b.com)c.setDensity(0);else c.setMass(b.mass*k[3]*k[4]*k[5]/vol);
     const col=this.r.createCollider(c,b.r);b.cols.push(col);this.byCol.set(col.handle,b)
   }
   if(b.com){
     // Known centre of mass: spread the inertia of the envelope about it.
     const h=b.half,m=b.mass*.85;
     b.r.setAdditionalMassProperties(b.mass,{x:b.com[0],y:b.com[1],z:b.com[2]},{x:m*(h[1]*h[1]+h[2]*h[2])/3,y:m*(h[0]*h[0]+h[2]*h[2])/3,z:m*(h[0]*h[0]+h[1]*h[1])/3},{x:0,y:0,z:0,w:1},true)
   }
   const v=b.velocity,w=b.angularVelocity;b.r.setLinvel(v,true);b.r.setAngvel(w,true);b.mark();b.updateAABB();this.bodies.push(b);this.stale=true
 }
 removeBody(b){
   if(!b.r||b.world!==this)return;
   for(const c of b.cols)this.byCol.delete(c.handle);
   this.r.removeRigidBody(b.r);b.r=null;b.world=null;b.cols=[];const i=this.bodies.indexOf(b);if(i>=0)this.bodies.splice(i,1);this.stale=true
 }
 step(dt){
   const n=Math.max(1,Math.round(dt*SOLVE_HZ)),h=dt/n,g=this.gravity,al=this.alpha,om=this.omega;
   this.r.timestep=h;this.r.gravity=g;
   // Sleeping bodies must feel it when the field changes.
   const f=this.felt||(this.felt=new C.Vec3(0,-GRAV,0));
   if(Math.abs(f.x-g.x)+Math.abs(f.y-g.y)+Math.abs(f.z-g.z)>.05){f.copy(g);for(const b of this.bodies)b.wakeUp()}
   for(const b of this.bodies)b.push();
   for(let k=0;k<n;k++){
     if(this.moving)for(const b of this.bodies){
       const r=b.r,p=r.worldCom(),v=r.linvel(),w=r.angvel();
       // -α×r - ω×(ω×r) - 2ω×v, and the body keeps its own spin while the bed turns under it
       const cx=om.y*p.z-om.z*p.y,cy=om.z*p.x-om.x*p.z,cz=om.x*p.y-om.y*p.x;
       v.x-=h*(al.y*p.z-al.z*p.y+om.y*cz-om.z*cy+2*(om.y*v.z-om.z*v.y));
       v.y-=h*(al.z*p.x-al.x*p.z+om.z*cx-om.x*cz+2*(om.z*v.x-om.x*v.z));
       v.z-=h*(al.x*p.y-al.y*p.x+om.x*cy-om.y*cx+2*(om.x*v.y-om.y*v.x));
       w.x-=h*al.x;w.y-=h*al.y;w.z-=h*al.z;
       r.setLinvel(v,true);r.setAngvel(w,true)
     }
     this.r.step(this.queue);
     this.queue.drainContactForceEvents(e=>{
       const a=this.byCol.get(e.collider1()),b=this.byCol.get(e.collider2()),F=e.totalForceMagnitude();
       if(a)this.press(a,b,F);if(b)this.press(b,a,F)
     });
     for(const b of this.bodies)this.settle(b,h)
   }
   for(const b of this.bodies){if(b.pushed){b.r.resetForces(false);b.r.resetTorques(false);b.pushed=false}b.pull()}
   this.stale=false
 }
 // Strongest single contact this step; soft neighbours take most of the shock.
 press(b,o,F){
   const key=o?o.id:0,s=o?.piece&&SOFT[o.piece.id];
   if(!b.touch)b.touch=new Map();const t=b.touch.get(key)||{F:0,s};t.F+=F;b.touch.set(key,t)
 }
 // A knock is a spike above the load the piece was already carrying, given as
 // the speed change it causes in m/s: what a drop test measures.
 settle(b,h){
   let hard=0;if(b.touch){for(const t of b.touch.values()){const F=t.s?t.F*.3:t.F;if(F>hard)hard=F}b.touch.clear()}
   const base=b.base||0,spike=hard-base;b.base=base+spike*Math.min(1,h/.12);
   // Spread over the 25 ms or so that packing and panels take to give.
   b.shock=(b.shock||0)*Math.exp(-h/.025)+(spike>b.mass*6?spike*h/b.mass:0);
   if(b.shock>(b.peak||0))b.peak=b.shock
 }
 refresh(){for(const b of this.bodies)b.push();if(!this.stale)return;const g=this.r.gravity;this.r.gravity={x:0,y:0,z:0};this.r.timestep=1e-7;this.r.step(this.queue);this.r.gravity=g;this.queue.drainContactForceEvents(()=>{});this.stale=false}
 // Lower a body's real shape straight down at (x, z): the height it comes to rest at.
 rest(b,x,z,q,from=5){
   this.refresh();let best=Infinity;const v=new C.Vec3(),o=new C.Vec3();
   if(!b.casts)b.casts=b.boxes.map(k=>new RAPIER.Cuboid(Math.max(.004,k[3]-.004),Math.max(.004,k[4]-.004),Math.max(.004,k[5]-.004)));
   b.boxes.forEach((k,i)=>{
     v.set(k[0],k[1],k[2]);q.vmult(v,o);
     const hit=this.r.castShape({x:x+o.x,y:from+o.y,z:z+o.z},q,{x:0,y:-1,z:0},b.casts[i],0,from+3,true,undefined,undefined,undefined,b.r||undefined);
     if(hit)best=Math.min(best,hit.time_of_impact)
   });
   return Number.isFinite(best)?from-best+.004:null
 }
}
