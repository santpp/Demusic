"""Marks the app as a game for Android 8 and later: aapt's API 23 does not know android:appCategory, so the highest attribute it does know holds the place and is renamed here.
category.py <AndroidManifest.xml, binary>"""
import struct, sys
HOLD, CATEGORY, GAME = 0x010104EC, 0x01010545, 0  # usesCleartextTraffic, appCategory, "game"
p = sys.argv[1]; b = bytearray(open(p, 'rb').read()); u16 = lambda o: struct.unpack_from('<H', b, o)[0]; u32 = lambda o: struct.unpack_from('<I', b, o)[0]
o = u16(2); slot = None; done = 0
while o < len(b):
    kind, head, size = u16(o), u16(o + 2), u32(o + 4)
    if kind == 0x0180:  # resource ids of the attribute names
        for i in range((size - head) // 4):
            if u32(o + head + 4 * i) == HOLD: slot = i; struct.pack_into('<I', b, o + head + 4 * i, CATEGORY)
    elif kind == 0x0102 and slot is not None:  # start of an element
        x = o + head; first, each, n = u16(x + 8), u16(x + 10), u16(x + 12)
        for i in range(n):
            a = x + first + i * each
            if u32(a + 4) == slot:
                assert i == n - 1 or u32(a + each + 4) > slot, 'attributes out of order'
                struct.pack_into('<IHBBI', b, a + 8, 0xFFFFFFFF, 8, 0, 0x10, GAME); done += 1
    o += size
assert done == 1, 'place for appCategory not found'
open(p, 'wb').write(b)
