"""Install indexed private train sounds and prepare Claude's two CIVIA inverter tracks."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave


def prepare(pack):
    index = pack / 'index.json'
    data = json.loads(index.read_text())
    files = data['files']
    for mode, source in [('pull', 'inicio'), ('brake', 'frenado')]:
        name = f'voice-{mode}.wav'
        if name in files:
            continue
        entry = files[f'r463_{source}caf.wav']
        # The owner's pack may already be compressed and bundled.
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / 'source.wav'
            if 'b' in entry:
                bundle, offset, length = entry['b']
                with (pack / bundle).open('rb') as f:
                    f.seek(offset)
                    raw = f.read(length)
            else:
                raw = (pack / entry['u']).read_bytes()
            subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-c:a', 'pcm_s16le', src],
                           input=raw, check=True)
            out = pack / name
            subprocess.run([sys.executable, Path(__file__).with_name('voice.py'), src, out, mode],
                           check=True)
            with wave.open(str(out)) as track:
                files[name] = dict(u=name, r=track.getframerate(), s=out.stat().st_size)
    index.write_text(json.dumps(data, ensure_ascii=False), encoding='utf8')


def prepare_446(pack):
    index = pack / 'index.json'
    data = json.loads(index.read_text())
    # Serie_446 uses percent for Variable2, but a fraction for Variable3.
    if 'Serie_446_Cab.sms' in data['sms']['cab']:
        data['units'].update(force=100, dyn=1)
        index.write_text(json.dumps(data, ensure_ascii=False), encoding='utf8')


if __name__ == '__main__':
    dest = Path(sys.argv[1]) / 'private'
    if len(sys.argv) > 2:
        source = Path(sys.argv[2])
        for train in ('civia465-sound', 's446-sound'):
            if train == 'civia465-sound' or (source / train).is_dir():
                shutil.copytree(source / train, dest / train, dirs_exist_ok=True)
    pack = dest / 'civia465-sound'
    if pack.is_dir():
        prepare(pack)
    if (dest / 's446-sound').is_dir():
        prepare_446(dest / 's446-sound')
