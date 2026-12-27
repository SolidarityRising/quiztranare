#!/bin/bash
# id path
id=$1; src=$(readlink -f ~/w/dl/mut/*/ftp)/$2; L=~/w/v/lib/python3.13/site-packages/lilypond-binaries/bin
o=~/w/mid/$id; rm -rf $o; mkdir -p $o; cp -r $src/. $o/; cd $o
find . -name '*.ly' -o -name '*.ily' | xargs $L/convert-ly -e >/dev/null 2>&1
d=$(dirname "$(find . -name '*.ly' | head -1)"); cd "$d"
for f in *.ly; do timeout 70 $L/lilypond -dno-print-pages -s "$f" >/dev/null 2>>err.txt; done
echo "$id: $(find ~/w/mid/$id -name '*.mid*' | xargs -r ls -S -s | head -4 | awk '{print $2":"$1}' | xargs -rn1 basename | tr '\n' ' ')"
