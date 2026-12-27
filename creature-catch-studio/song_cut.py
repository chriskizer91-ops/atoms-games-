"""Cuts a song on its bar lines and lets Lantern listen to the result.
   python3 song_cut.py song.mp3 out/film "0:67.797,91.797:115.797,151.797:159.797,173.797:179.76"
   python3 song_cut.py song.mp3 out/film            the whole song
Writes out/film/song.wav, song.json (beats, bars, hits in the time of the FILM) and 'what I heard.png'.
Pieces are joined 12 ms before the beat with a 10 ms blend, so that the first drum of a piece is whole."""
import sys,os,json,subprocess
import numpy as np
SR=48000;HERE=os.path.dirname(os.path.abspath(__file__))
def lantern():
    for d in (os.environ.get('LANTERN'),HERE+'/../../lantern-engine',HERE+'/../../chriskizer91-ops/lantern-engine'):
        if d and os.path.exists(d+'/lantern.py'):return os.path.abspath(d)
    sys.exit('lantern-engine is missing: put it beside this repository or set LANTERN')
def main():
    f,o=sys.argv[1:3];os.makedirs(o,exist_ok=True);x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    parts=[tuple(map(float,p.split(':'))) for p in sys.argv[3].split(',')] if len(sys.argv)>3 else [(0,len(x)/SR)];n=int(.010*SR);early=.012;out=None
    for i,(a,b) in enumerate(parts):
        a0=max(0,round((a-(early if i else 0))*SR));b0=min(len(x),round((b-(early if i<len(parts)-1 else 0))*SR)+(n if i<len(parts)-1 else 0));y=x[a0:b0].copy()
        if out is None:out=y;continue
        w=np.linspace(0,1,n,dtype=np.float32)[:,None];out[-n:]=out[-n:]*np.cos(w*np.pi/2)+y[:n]*np.sin(w*np.pi/2);out=np.concatenate([out,y[n:]])
    k=int(.5*SR);out[-k:]*=np.linspace(1,0,k)[:,None]**.5;wav=o+'/song.wav';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',wav],input=np.clip(out,-1,1).astype(np.float32).tobytes(),check=True)
    L=lantern();subprocess.run([sys.executable,L+'/lantern.py','listen',os.path.abspath(wav),'--out',os.path.abspath(o)],check=True)
    M=json.load(open(o+'/song.json'));print('film',round(M['seconds'],2),'s; bars',[round(b,2) for b in M['bars']][:6],'...; steady to',round(1000*float(np.std(np.diff(M['beats']))),1),'ms')
main()
