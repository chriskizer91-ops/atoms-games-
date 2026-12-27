"""Pictures + song -> film.   python3 finish.py <out folder> <song folder> --name "Creature Catch" [--phone] [--part 0:20] [--crf 17]"""
import sys,os,json,subprocess,argparse
P=argparse.ArgumentParser();P.add_argument('dir');P.add_argument('song');P.add_argument('--name',default='film');P.add_argument('--phone',action='store_true');P.add_argument('--part');P.add_argument('--crf',default='17');A=P.parse_args()
d=A.dir+'/pictures';n1=json.load(open(A.dir+'/shots.json'))[-1][2];n0=0
if A.part:n0,n1=(round(float(x)*30) for x in A.part.split(':'))
gone=[i for i in range(n0,n1) if not os.path.exists(f'{d}/{i:05d}.jpg')]
if gone:sys.exit(f'{len(gone)} pictures are missing, the first is {gone[0]}')
o=f'{A.dir}/{A.name}.mp4';C=['-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart']
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-start_number',str(n0),'-i',d+'/%05d.jpg','-ss',str(n0/30),'-i',A.song+'/song.wav','-t',str((n1-n0)/30),'-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709','-c:v','libx264','-preset','medium','-tune','film','-crf',A.crf,'-maxrate','24M','-bufsize','48M','-g','60',*C,o],check=True);print(o,round(os.path.getsize(o)/1e6,1),'MB')
if A.phone:
    p=o.replace('.mp4',' (phone).mp4');subprocess.run(['ffmpeg','-v','error','-y','-i',o,'-vf','scale=1280:-2:flags=lanczos','-c:v','libx264','-preset','medium','-crf','23','-maxrate','4.5M','-bufsize','9M',*C,p],check=True);print(p,round(os.path.getsize(p)/1e6,1),'MB')
