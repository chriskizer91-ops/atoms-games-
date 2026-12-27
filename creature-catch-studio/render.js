// Draws the pictures of a film:  node render.js <film> <song folder> <out folder> [--workers 3] [--size 1920x864] [--shots a,b]
// Every shot is drawn from its own beginning, so workers share them out; a shot whose pictures are all there is left alone, and a stopped run carries on.
const {open}=require('./studio/open'),fs=require('fs'),path=require('path');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A.splice(i,2)[1];};const workers=+opt('workers',3),[W,H]=opt('size','1920x864').split('x').map(Number),only=opt('shots',''),[film,song,out]=A;if(!out){console.log('node render.js <film> <song folder> <out folder>');process.exit(1);}
process.env.LP_NUM_THREADS??=String(Math.max(1,Math.ceil(require('os').cpus().length/workers)));
const dir=path.join(out,'pictures');fs.mkdirSync(dir,{recursive:true});const name=i=>path.join(dir,String(i).padStart(5,'0')+'.jpg'),SONG=fs.readFileSync(path.join(song,'song.json'),'utf8'),say=s=>console.log(new Date().toISOString().slice(11,19)+' '+s);let todo=null,total=0,done=0,t0=0;
const f0=t=>Math.ceil(t*30-1e-6);
async function worker(n){let g=null,fails=0;for(;;){
  if(!g){g=await open({W,H,log:s=>say('worker '+n+': '+s)});await g.ev(`S.SONG=${SONG};1`);const L=(await g.ev(`S.film(${JSON.stringify(film)})`)).map(([id,a,b])=>[id,f0(a),f0(b)]);
   if(!todo){fs.writeFileSync(path.join(out,'shots.json'),JSON.stringify(L));if(!only)L.forEach((s,i)=>{if(i&&s[1]!==L[i-1][2])throw Error(`the shots do not join up: ${L[i-1]} | ${s}`);});todo=L.filter(s=>!only||only.split(',').includes(s[0])).filter(([,a,b])=>{for(let i=a;i<b;i++)if(!fs.existsSync(name(i)))return true;return false;});todo.sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]));total=todo.reduce((k,s)=>k+s[2]-s[1],0);t0=Date.now();say(`${todo.length} shots, ${total} pictures to draw`);}}
  const s=todo.shift();if(!s)break;const t=Date.now(),[id,a,b]=s;try{await g.ev(`S.begin(S.SHOTS.find(s=>s.id===${JSON.stringify(id)}))`);for(let i=a;i<b;i++){await g.ev(`S.frame(${i}/30);1`);const buf=await g.grab();if(buf.length<2500)say(`very dark or empty picture ${i} (${id})`);fs.writeFileSync(name(i)+'.new',buf);fs.renameSync(name(i)+'.new',name(i));done++;}
   const k=(Date.now()-t0)/1000/done;say(`${id} ${b-a} pictures in ${((Date.now()-t)/1000).toFixed(0)} s; ${done}/${total}, about ${Math.round((total-done)*k/60)} min left`);}
  catch(e){say(`worker ${n} stumbled in ${id}: ${String(e).slice(0,300)}`);if(++fails>4)throw e;todo.push(s);try{await g.close();}catch(e){}g=null;}}
 if(g)await g.close();}
(async()=>{const all=[worker(0)];while(!todo)await Promise.race([new Promise(r=>setTimeout(r,300)),all[0]]);for(let i=1;i<Math.min(workers,todo.length);i++)all.push(worker(i));await Promise.all(all);say('all drawn');})().catch(e=>{console.error(e);process.exit(1);});
