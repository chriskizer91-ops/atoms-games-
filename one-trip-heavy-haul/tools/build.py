"""Rebuild index.html from the original file, the edits in this folder and the modules in ../src."""
import sys,os
if len(sys.argv)<2: sys.exit('usage: build.py original.html [output.html]')
T=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.normpath(T+'../src')+'/'
s=open(sys.argv[1],encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a); assert n==count,('anchor found %d times'%n,a[:110]); s=s.replace(a,b)
for f in ['edits_look.py','edits_cargo.py','edits_sim.py','edits_game.py']: exec(open(T+f,encoding='utf-8').read())
mods=''.join(open(R+f,encoding='utf-8').read()+'\n' for f in ['look.js','traffic-models.js','sim.js','game.js'])
rep('document.fonts.ready.then(boot);',mods+BOOT)
out=sys.argv[2] if len(sys.argv)>2 else os.path.normpath(T+'../index.html')
open(out,'w',encoding='utf-8').write(s); print('wrote',out,round(len(s)/1e6,2),'MB')
