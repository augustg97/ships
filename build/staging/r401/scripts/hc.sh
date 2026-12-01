# lossless APFS compression in place; each copy is compared byte for byte before the swap
for f in "$@"; do t="$f.r401c"
  if ditto --noclone --hfsCompression "$f" "$t" && cmp -s "$f" "$t"; then touch -r "$f" "$t"; mv -f "$t" "$f"; echo "ok $(du -m "$f" | cut -f1) $f $(df -m /System/Volumes/Data | tail -1 | awk '{print $4}')"; else rm -f "$t"; echo "left $f"; fi
done
