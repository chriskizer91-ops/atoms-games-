// Opens the film set without a screen and keeps it open.
//   const {open}=require('./open');  const g=await open({W,H});  await g.ev('S.something()')
// The art never lives in this repository: it is read from the creature-catch repository beside it (or CREATURE_CATCH=its folder).
const fs=require('fs'),path=require('path'),http=require('http');
const HERE=__dirname,ROOT=path.join(HERE,'..');
const first=(name,list,probe)=>{for(const d of list.filter(Boolean))if(fs.existsSync(path.join(d,probe)))return path.resolve(d);throw Error(name+' is missing. Put its repository beside this one, or set the folder (see README).');};
exports.game=()=>first('creature-catch',[process.env.CREATURE_CATCH,path.join(ROOT,'../../creature-catch')],'characters/INDEX.csv');
exports.lantern=()=>first('lantern-engine',[process.env.LANTERN,path.join(ROOT,'../../lantern-engine'),path.join(ROOT,'../../chriskizer91-ops/lantern-engine')],'lantern.py');
const three=()=>first('three',[path.join(ROOT,'node_modules/three'),process.env.THREE],'build/three.module.js');
function pw(){for(const n of ['playwright','/opt/node22/lib/node_modules/playwright'])try{return require(n);}catch(e){}throw Error('Playwright is missing: npm i playwright');}
const MIME={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',glb:'model/gltf-binary',jpg:'image/jpeg',webp:'image/webp',ttf:'font/ttf',woff2:'font/woff2'};
/* the same addresses the game's own viewer uses, so that every model.json, set and effect file works unchanged */
function serve(){const G=exports.game(),T=three(),OWN=new Set(['player-a','embroak','crystalwyrm']);
  const where=u=>{let m;if(u.startsWith('/three/'))return path.join(T,u.slice(7));if(u.startsWith('/fonts/'))return path.join(T,'../@fontsource',u.slice(7));if(u.startsWith('/studio/'))return path.join(HERE,u.slice(8));if(u.startsWith('/films/'))return path.join(ROOT,u.slice(1));
    if((m=u.match(/^\/web\/chars\/([^/]+)\/(.+)$/)))return OWN.has(m[1])?path.join(G,'toolkit/web/chars',m[1],m[2]):path.join(G,'characters',m[1],m[2]);
    if(u.startsWith('/web/'))return path.join(G,'toolkit/web',u.slice(5));if(u==='/')return path.join(HERE,'set.html');return null;};
  return new Promise(ok=>{const s=http.createServer((q,r)=>{const u=path.posix.normalize(decodeURIComponent(q.url.split('?')[0])),f=where(u);if(!f||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':MIME[f.split('.').pop()]||'text/plain','cache-control':'no-store'});fs.createReadStream(f).pipe(r);}).listen(0,'127.0.0.1',()=>ok({port:s.address().port,close:()=>s.close()}));});}
exports.open=async({W=1920,H=864,log=()=>{}}={})=>{
  const srv=await serve(),{chromium}=pw();
  /* Mesa's software painter is several times faster than Chrome's own */
  const mesa=['/usr/lib/x86_64-linux-gnu/libEGL_mesa.so.0','/usr/lib64/libEGL_mesa.so.0'].some(f=>fs.existsSync(f))&&!process.env.NO_MESA;
  const env={...process.env,...(mesa?{LIBGL_ALWAYS_SOFTWARE:'1',GALLIUM_DRIVER:'llvmpipe',EGL_PLATFORM:'surfaceless',...(process.env.LP_NUM_THREADS?{}:{LP_NUM_THREADS:'4'})}:{})};
  const b=await chromium.launch({env,args:[...(mesa?['--use-gl=angle','--use-angle=gl-egl']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--ignore-gpu-blocklist','--disable-gpu-watchdog']});
  const p=await(await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();p.setDefaultTimeout(600000);
  p.on('pageerror',e=>log('page error: '+String(e.stack||e).slice(0,900)));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|favicon|404/.test(m.text()))log('console: '+m.text().slice(0,900));});p.on('response',r=>{if(r.status()===404&&!/favicon/.test(r.url()))log('missing: '+r.url());});
  await p.goto(`http://127.0.0.1:${srv.port}/?shot=1&t=0`);await p.waitForFunction(()=>window.S&&S.ready);
  /* shot=1 in the address tells the game's effect files not to save work on slow machines */
  return {page:p,ev:s=>p.evaluate(s),grab:async()=>Buffer.from((await p.evaluate(()=>S.grab())).split(',')[1],'base64'),close:async()=>{await b.close();srv.close();},painter:mesa?'mesa':'chrome'};};
