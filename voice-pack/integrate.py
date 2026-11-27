from pathlib import Path
import json,shutil
assets=Path('app/src/main/assets')
voice=Path('voice-output')
assert len(list((voice/'wav').rglob('*.wav')))==151
shutil.copytree(voice/'wav',assets/'voices',dirs_exist_ok=True)
shutil.copy2(voice/'sources.json',assets/'voice-sources.json')
shutil.copytree(voice/'models',assets/'voice-licenses',dirs_exist_ok=True)
p=assets/'index.html'
s=p.read_text()
def change(a,b):
    global s
    assert a in s,a
    s=s.replace(a,b,1)
change("function fallback(){","function bundled(t){if(!currentClip||!audioBank[currentClip])return false;const [p,k,i]=currentClip.split('/');if(lines[p]?.[k]?.[Number(i)]!==t)return false;playAudio('voices/'+currentClip+'.wav');$('tts').textContent='Beépített AI hang · offline';return true;}\nfunction fallback(){")
change("if(currentClip&&audioBank[currentClip])playAudio('data:audio/mpeg;base64,'+audioBank[currentClip]);","if(bundled($('quote').textContent))return;if(currentClip&&audioBank[currentClip])playAudio('data:audio/mpeg;base64,'+audioBank[currentClip]);")
change("localSpeak(t);return}if($('voice').value==='offline')","if(!bundled(t))localSpeak(t);return}if($('voice').value==='offline')")
s=s.replace("Mentett hang (offline)","Mentett / beépített AI hang (offline)")
p.write_text(s)
print('151 bundled clips verified in APK assets')
