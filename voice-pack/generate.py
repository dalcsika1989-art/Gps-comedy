import base64,json,re,subprocess,tempfile,wave,zipfile
from pathlib import Path
from piper import PiperVoice

archive=next(Path('.').glob('GPS-Comedy-Android-4.2-Kilo*.zip'))
with zipfile.ZipFile(archive) as z:
    html=z.read('app/src/main/assets/index.html').decode('utf-8')
bank=json.loads(re.search(r'const lines=(\{.*?\});\s*const audioBank=',html,re.S).group(1))
profiles={'anyos':('berta',0.95,0.98),'rap':('imre',1.13,1.06),'oktato':('imre',0.96,0.92)}
out=Path('voice-output');out.mkdir(exist_ok=True)
entries=[];models={}
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    for p,(name,tempo,pitch) in profiles.items():
        if name not in models:
            models[name]=PiperVoice.load(str(Path('models')/f'hu_HU-{name}-medium.onnx'))
        voice=models[name]
        for kind,items in bank[p].items():
            for i,text in enumerate(items):
                raw=tmp/'raw.wav';wav=tmp/'final.wav'
                with wave.open(str(raw),'wb') as f:
                    voice.synthesize_wav(text,f)
                with wave.open(str(raw),'rb') as f: rate=f.getframerate()
                subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(raw),'-af',f'asetrate={int(rate*pitch)},aresample=22050,atempo={tempo/pitch:.6f},apad=pad_dur=0.12','-ar','22050','-ac','1','-c:a','pcm_s16le',str(wav)],check=True)
                with wave.open(str(wav),'rb') as f:
                    assert f.getnframes()>5000
                data=wav.read_bytes()
                assert data[:4]==b'RIFF' and data[8:12]==b'WAVE' and len(data)<4*1024*1024
                entries.append({'clip':f'{p}/{kind}/{i}','voice':p,'text':text,'audio':base64.b64encode(data).decode('ascii')})
                sample=out/'wav'/p/kind/f'{i:02d}.wav';sample.parent.mkdir(parents=True,exist_ok=True);sample.write_bytes(data)
                print(f'{len(entries)}/90 {p}/{kind}/{i}',flush=True)
assert len(entries)==90 and len({x['clip'] for x in entries})==90
assert all(sum(x['voice']==p for x in entries)==30 for p in profiles)
with (out/'GPS-Comedy-Piper-90.gpsvoices').open('w',encoding='utf-8') as f:
    f.write('GPS-COMEDY-VOICEPACK-1\n')
    for x in entries:f.write(json.dumps(x,ensure_ascii=False)+'\n')
(out/'README.txt').write_text('GPS Comedy 5.2 kompatibilis hangcsomag. 90 WAV, 30 karakterenkent. Anyos: Berta; rapper es oktato: Imre, eltero tempo es hangmagassag. Allitsd le a GPS-t, Hangok / beallitasok, Hangcsomag betoltese, valaszd a .gpsvoices fajlt. Piper magyar hangmodellek: https://huggingface.co/rhasspy/piper-voices . A hangmodellek kartyaadatait lasd a models mappaban. A hangok gepileg generalva, kiejtesuk nem ellenorzott hallas alapjan.',encoding='utf-8')
print('Verified: 90 unique WAV files and matching voicepack rows')
