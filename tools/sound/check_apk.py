"""Check the signed Android asset tree, not the staging directory."""
import json
import sys
import zipfile


def check(apk, train):
    base = f'assets/www/private/{train}-sound/'
    index = json.loads(apk.read(base + 'index.json'))
    for view in ('cab', 'passenger', 'outside'):
        if not index['sms'][view]:
            raise ValueError(f'{train}: missing {view} script')
        for script in index['sms'][view]:
            apk.getinfo(base + script)
    files = index['files']
    if train == 's446' and 'Serie_446_Cab.sms' in index['sms']['cab']:
        if index['units']['force'] != 100 or index['units']['dyn'] != 1:
            raise ValueError('Incorrect 446 traction or braking scale')
    if train == 'civia465':
        for name in ('voice-pull.wav', 'voice-brake.wav'):
            if name not in files:
                raise ValueError(f'CIVIA inverter missing {name}')
    bundles = {}
    for key, entry in files.items():
        if 'b' in entry:
            name, pos, size = entry['b']
            if name not in bundles:
                bundles[name] = apk.read(base + name)
            raw = bundles[name][pos:pos+size]
            if len(raw) != size:
                raise ValueError(f'{train}: truncated {key}')
        else:
            raw = apk.read(base + entry['u'])
        if raw[:4] not in (b'RIFF', b'fLaC', b'OggS'):
            raise ValueError(f'{train}: invalid audio for {key}')
    print(train, len(files), 'indexed sounds verified')


if __name__ == '__main__':
    with zipfile.ZipFile(sys.argv[1]) as apk:
        for train in sys.argv[2:]:
            check(apk, train)
