// Pictures to look at before the film is drawn.
//   node stills.js <film> <song folder> <out.jpg> [--shots a,b] [--at 12.5,13.0] [--n 3 pictures per shot] [--size 960x432] [--cols 3] [--full: also every picture by itself, full size]
const {open}=require('./studio/open'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A.splice(i,2)[1];},flag=k=>{const i=A.indexOf('--'+k);return i>=0&&!!A.splice(i,1);};
const full=flag('full'),only=opt('shots',''),at=opt('at',''),n=+opt('n',3),[W,H]=opt('size','960x432').split('x').map(Number),cols=+opt('cols',3),[film,song,out]=A;if(!out){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(0,2).join('\n'));process.exit(1);}
/* several people may be trying things at once: only three sets are open at the same time */
const SL=path.join(require('os').tmpdir(),'ccs-slots');fs.mkdirSync(SL,{recursive:true});async function slot(){for(;;){for(let i=0;i<3;i++){const f=path.join(SL,String(i));try{fs.writeFileSync(f,String(process.pid),{flag:'wx'});process.on('exit',()=>{try{fs.unlinkSync(f);}catch(e){}});for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>process.exit(1));return;}catch(e){let pid=0;try{pid=+fs.readFileSync(f,'utf8');process.kill(pid,0);}catch(x){if(x.code==='ESRCH')try{fs.unlinkSync(f);}catch(y){}}}}await new Promise(r=>setTimeout(r,700));}}
process.env.LP_NUM_THREADS??='2';
(async()=>{await slot();const g=await open({W,H,log:s=>console.log('  !',s)}),t0=Date.now(),pics=[],tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'stills-'));
 await g.ev(`S.SONG=${fs.readFileSync(path.join(song,'song.json'),'utf8')};1`);let L=await g.ev(`S.film(${JSON.stringify(film)})`);
 const times=at?at.split(',').map(Number):null;for(const [id,a,b] of L){if(only&&!only.split(',').some(x=>x===id||x.endsWith('*')&&id.startsWith(x.slice(0,-1))))continue;let T=times?times.filter(t=>t>=a&&t<b):Array.from({length:n},(_,i)=>a+(b-a)*(i+.5)/n);if(!T.length)continue;
  const t=Date.now();try{await g.ev(`S.begin(S.SHOTS.find(s=>s.id===${JSON.stringify(id)}))`);for(const q of T.sort((x,y)=>x-y)){const k=Math.round(q*30)/30;await g.ev(`S.frame(${k});1`);const f=path.join(tmp,`${String(pics.length).padStart(3,'0')}.jpg`);fs.writeFileSync(f,await g.grab());pics.push([f,`${id}  ${k.toFixed(2)}`]);}console.log(id,((Date.now()-t)/1000).toFixed(1)+' s');}catch(e){console.log('FAILED',id,String(e.message||e).slice(0,600));}}
 await g.close();if(!pics.length){console.log('nothing to show');process.exit(1);}fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(tmp+'/list.json',JSON.stringify(pics));
 execFileSync('python3',['-c',`import sys,json
from PIL import Image,ImageDraw,ImageFont
L=json.load(open(sys.argv[1]));c=min(${cols},len(L));w=${Math.round(1920/cols)} if len(L)>1 else ${W};w=min(w,${W});h=round(w*${H}/${W});F=ImageFont.load_default(16)
m=Image.new('RGB',(c*w,-(-len(L)//c)*h))
for i,(f,t) in enumerate(L):
    p=Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS);d=ImageDraw.Draw(p);d.text((9,h-25),t,font=F,fill='white',stroke_width=2,stroke_fill='black');m.paste(p,(i%c*w,i//c*h))
m.save(sys.argv[2],quality=90)`,tmp+'/list.json',out]);if(full)for(const [f,t] of pics)fs.copyFileSync(f,out.replace(/\.jpg$/,'')+'_'+t.replace(/\s+/g,'_')+'.jpg');fs.rmSync(tmp,{recursive:true});console.log(`see ${out}: ${pics.length} pictures, ${((Date.now()-t0)/1000).toFixed(0)} s`);})().catch(e=>{console.error(e);process.exit(1);});
