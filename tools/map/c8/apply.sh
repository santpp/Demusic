#!/bin/bash
# apply.sh <data dir>: shifts the ground and tracks onto the official model, then lets the far mountains sink under the moved tiles
set -e; D=$(realpath $1); H=$(dirname $(realpath $0)); G=$H/../c8/geo
python3 -W ignore $H/relief.py $D $G; cd $G; T=$(mktemp -d); sed "s#/home/user/Demusic/public/data/#$D/#;s#open('sierra_low.json' if LOW else 'sierra.json','w')#open('$D/'+('sierra_low.json' if LOW else 'sierra.json'),'w')#;s#getsize('sierra_low.json' if LOW else 'sierra.json')#getsize('$D/sierra.json')#" sierra8.py > $T/s.py; cp dtm.py $T/; PYTHONPATH=$T python3 $T/s.py; PYTHONPATH=$T python3 $T/s.py low; rm -r $T
