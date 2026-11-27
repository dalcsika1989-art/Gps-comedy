import base64,json,re,subprocess,tempfile,wave,zipfile
from pathlib import Path
from piper import PiperVoice
import imageio_ffmpeg
FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()

archive=next(Path('.').glob('GPS-Comedy-Android-4.2-Kilo*.zip'))
with zipfile.ZipFile(archive) as z:
    html=z.read('app/src/main/assets/index.html').decode('utf-8')
bank=json.loads(re.search(r'const lines=(\{.*?\});\s*const audioBank=',html,re.S).group(1))
profiles={'more':('imre',1.10,1.09),'jarvis':('imre',0.92,0.86),'anyos':('berta',0.95,0.98),'rap':('imre',1.13,1.06),'oktato':('imre',0.96,0.92)}
out=Path('voice-output');out.mkdir(exist_ok=True)
entries=[];models={}
import urllib.request
heygen={
 'more':('https://resource2.heygen.ai/text_to_speech/b10fe73dd69946acb1c3fc79d58168c7/80b17a1be1594e578b92c0ddf4a37fc8/id=a6ca17ce10dd446892dd6a43bc70b54d.wav',86.4109977,[(.282,2.616),(2.818,4.709),(4.991,7.346),(7.527,11.6),(11.809,13.922),(14.143,16.599),(16.84,19.557),(19.819,22.039),(22.288,24.139),(24.421,26.615),(26.796,29.996),(30.298,32.981),(33.248,35.704),(35.985,37.978),(38.199,40.936),(41.138,43.762),(44.052,46.507),(46.91,49.204),(49.405,51.317),(51.418,54.826),(55.135,57.288),(57.509,59.623),(59.764,62.682),(62.863,65.082),(65.329,67.945),(68.147,70.602),(70.803,73.178),(73.339,75.961),(76.249,78.825),(79.106,82.206),(82.447,86.211)]),
 'jarvis':('https://resource2.heygen.ai/text_to_speech/b10fe73dd69946acb1c3fc79d58168c7/a3a4aa242aaf431ea8ec2c4b3bb332fa/id=768af9879b8b4eefa522358c7c856db9.wav',117.41576,[(.272,6.241),(6.445,10.031),(10.167,14.759),(14.963,18.027),(18.232,21.999),(22.271,27.922),(28.376,31.962),(32.416,35.82),(36.471,38.695),(39.149,43.052),(43.416,47.364),(47.822,51.454),(51.817,53.451),(53.905,56.265),(56.719,60.078),(60.624,64.301),(64.618,67.16),(67.523,71.563),(72.155,75.332),(75.741,78.373),(78.873,82.685),(83.273,85.815),(86.178,89.219),(89.537,92.487),(93.123,96.255),(96.68,100.811),(101.174,105.304),(105.622,109.026),(109.767,112.173),(112.763,117.216)])}
report={}

with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    for p,(name,tempo,pitch) in profiles.items():
        if name not in models:
            models[name]=PiperVoice.load(str(Path('models')/f'hu_HU-{name}-medium.onnx'))
        voice=models[name]
        source=None
        if p in heygen:
            url,expected,times=heygen[p]
            try:
                source=tmp/f'{p}.wav'
                with urllib.request.urlopen(url,timeout=25) as response:
                    data=response.read(64*1024*1024+1)
                assert len(data)<=64*1024*1024
                source.write_bytes(data)
                with wave.open(str(source),'rb') as f:
                    assert abs(f.getnframes()/f.getframerate()-expected)<1
                assert len(times)==sum(map(len,bank[p].values()))
                print(f'{p}: verified HeyGen source duration',flush=True)
            except Exception as e:
                print(f'{p}: HeyGen download unavailable; using Piper fallback: {e}',flush=True)
                source=None
        report[p]='HeyGen' if source else 'Piper '+name
        idx=0
        for kind,items in bank[p].items():
            for i,text in enumerate(items):
                raw=tmp/'raw.wav';wav=tmp/'final.wav'
                if source:
                    a,b=times[idx]
                    prev=times[idx-1][1] if idx else 0
                    nxt=times[idx+1][0] if idx+1<len(times) else expected
                    a=max(0,a-min(.09,max(0,a-prev)/2))
                    b=min(expected,b+min(.16,max(0,nxt-b)/2))
                    subprocess.run([FFMPEG,'-nostdin','-v','error','-y','-ss',str(a),'-i',str(source),'-t',str(b-a),'-ar','22050','-ac','1','-c:a','pcm_s16le',str(wav)],check=True)
                else:
                    with wave.open(str(raw),'wb') as f:
                        voice.synthesize_wav(text,f)
                    with wave.open(str(raw),'rb') as f: rate=f.getframerate()
                    subprocess.run([FFMPEG,'-nostdin','-v','error','-y','-i',str(raw),'-af',f'asetrate={int(rate*pitch)},aresample=22050,atempo={tempo/pitch:.6f},apad=pad_dur=0.12','-ar','22050','-ac','1','-c:a','pcm_s16le',str(wav)],check=True)
                idx+=1
                with wave.open(str(wav),'rb') as f:
                    assert f.getnframes()>5000
                data=wav.read_bytes()
                assert data[:4]==b'RIFF' and data[8:12]==b'WAVE' and len(data)<4*1024*1024
                entries.append({'clip':f'{p}/{kind}/{i}','voice':p,'text':text,'audio':base64.b64encode(data).decode('ascii')})
                sample=out/'wav'/p/kind/f'{i}.wav';sample.parent.mkdir(parents=True,exist_ok=True);sample.write_bytes(data)
                print(f'{len(entries)}/151 {p}/{kind}/{i}',flush=True)
assert len(entries)==151 and len({x['clip'] for x in entries})==151
assert all(sum(x['voice']==p for x in entries)==(31 if p=='more' else 30) for p in profiles)
with (out/'GPS-Comedy-151.gpsvoices').open('w',encoding='utf-8') as f:
    f.write('GPS-COMEDY-VOICEPACK-1\n')
    for x in entries:f.write(json.dumps(x,ensure_ascii=False)+'\n')
(out/'README.txt').write_text('GPS Comedy 5.2 kompatibilis hangcsomag. 151 WAV, 30-31 karakterenkent. Anyos: Berta; rapper es oktato: Imre, eltero tempo es hangmagassag. Allitsd le a GPS-t, Hangok / beallitasok, Hangcsomag betoltese, valaszd a .gpsvoices fajlt. Piper magyar hangmodellek: https://huggingface.co/rhasspy/piper-voices . A hangmodellek kartyaadatait lasd a models mappaban. A hangok gepileg generalva, kiejtesuk nem ellenorzott hallas alapjan.',encoding='utf-8')
print('Verified: 151 unique WAV files and matching voicepack rows')

(out/'sources.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('VOICE_SOURCES',json.dumps(report),flush=True)
