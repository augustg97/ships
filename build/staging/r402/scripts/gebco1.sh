# first tile: via a RAM disk, since 0.24 GB is too little for a copy beside it. The zip holds the same bytes (CRC checked).
cd ~/Ships/data/gebco; n=gebco_2026_n90.0_s0.0_w0.0_e90.0_geotiff.tif
c=$(/usr/bin/python3 -c "
import zlib,sys
c=0
f=open('$n','rb')
while 1:
    b=f.read(1<<22)
    if not b: break
    c=zlib.crc32(b,c)
print('%08x'%c)")
echo crc $c; [ "$c" = 1158e298 ] || exit 1
cp $n /Volumes/shipram/t.tif && cmp $n /Volumes/shipram/t.tif || exit 2
touch -r $n /Volumes/shipram/t.tif
mv $n $n.old && : > $n.old && rm $n.old
ditto --noclone --hfsCompression /Volumes/shipram/t.tif $n && cmp $n /Volumes/shipram/t.tif && echo "ok $(du -m $n)" || { echo BAD; exit 3; }
rm /Volumes/shipram/t.tif; hdiutil detach /Volumes/shipram
df -m /System/Volumes/Data | tail -1
for f in *.tif; do [ $(du -m "$f" | cut -f1) -gt 800 ] && zsh ~/Ships/build/staging/r401/scripts/hc.sh "$f"; done
echo ALLDONE
