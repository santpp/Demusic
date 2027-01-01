"""Build only the 442 audio pack from the owner's ZIP. Usage: ut442.py archive.zip dist"""
import json
from pathlib import Path
import re
import struct
import sys
import zipfile

archive = zipfile.ZipFile(sys.argv[1])
dest = Path(sys.argv[2]) / 'private/s442-sound'
dest.mkdir(exist_ok=True, parents=True)
names = {Path(p).name.lower(): p for p in archive.namelist() if '/sound/' in p.lower()}
files = {}
aliases = {
    'acela_sand.wav': 'sand.wav', 'x_hhp_sand.wav': 'x_sand.wav',
    'acela_flightsf.wav': 'flightsf.wav', 'acela_vigilance.wav': 'sifa.wav',
    'acela_econtrol1.wav': 'econtrol1.wav', 'acela_pantot.wav': 'pantoschalter.wav',
    'acela_ebrake.wav': 'inserzione freno.wav',
}

def sample(match):
    key = re.split(r'[/\\]', match[1])[-1].lower()
    key = aliases.get(key, key)
    if key in names and key not in files:
        data = archive.read(names[key])
        rate = struct.unpack_from('<I', data, data.index(b'fmt ') + 12)[0]
        path = f'{len(files)}.wav'
        (dest / path).write_bytes(data)
        info = files[key] = dict(u=path, r=rate, s=len(data))
        pos = data.find(b'cue ')
        if pos >= 0 and struct.unpack_from('<I', data, pos + 8)[0] >= 2:
            a, b = [struct.unpack_from('<I', data, pos+i)[0]/rate for i in (32,56)]
            if a < b:
                info['c'] = [a,b]
    return f'File ( "{key}"'

for view, suffix in [('cab','cab'), ('outside','eng')]:
    raw = archive.read(names['rhb_abe_44_ii'+suffix+'.sms'])
    script = raw.decode('utf16' if raw.startswith(b'\xff\xfe') else 'cp1252')
    # MSTS uses alternative detail groups. Do not mix the low-detail copy in.
    groups = re.split(r'(?i)ScalabiltyGroup\s*\(\s*0\b', script)
    script = groups[0] + (')' if len(groups)>1 else '')
    script = re.sub(r'(?i)File\s*\(\s*"([^"]+\.wav)"', sample, script)
    # A stray closing parenthesis after the converter hides the last 12 cab streams.
    if view == 'cab' and script.count(')') == script.count('(') + 1:
        script = re.sub(r'\)\s*(?=Stream\s*\(\s*Skip\s*\(Stream10\b)', '\n', script, count=1)
    assert script.count('(') == script.count(')'), view
    # The source toggles both doors on Z. The sim has separate open/close events.
    def door(m):
        return 'Discrete_Trigger ( ' + ('105' if 'apertura' in m[1] else '106') + m[1]
    script = re.sub(r'(?i)Discrete_Trigger\s*\(\s*48(\s+PlayOneShot\s*\([^)]*?porte\.wav")', door, script)
    script = script.replace('ReleaseLoopReleasewithJump','ReleaseLoopReleaseWithJump')
    (dest / (view+'.sms')).write_bytes(script.encode('cp1252'))

for key in ['motori0', '442-bocina', 'motori_dynm1', 'apertura porte', 'chiusura porte', 'x_motori0']:
    assert key+'.wav' in files, key
idx = dict(files=files, sms=dict(cab=['cab.sms'], outside=['outside.sms'], passenger=['outside.sms']),
           units=dict(force=100, dyn=1),
           credit='Carlo Santucci (RhB ABe 4/4 II), Fabio Carnevale (frenos), Ralf Kölsche (puertas). UT 442 de KakashiAngel sobre el modelo de Sjoerd Lafeber. Uso no comercial')
(dest/'index.json').write_text(json.dumps(idx),encoding='utf8')
print(len(files), 'WAV', sum(i['s'] for i in files.values()), 'bytes')
