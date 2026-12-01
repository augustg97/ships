cd ~/Ships/build/staging/r401
for f in head/shaders/*; do cp -c $f tree/shaders/$(basename $f); done
python3 scripts/r401_edit.py tree || exit 1
python3 - <<'P'
import json,re,subprocess
P
cd ~/Ships
"$HOME/Modeling Studio/.venv/bin/python" "$HOME/Modeling Studio/tools/glsl.py" check --project ~/Ships/build/staging/r401/proj | tail -3
"$HOME/Modeling Studio/.venv/bin/python" "$HOME/Modeling Studio/tools/glsl.py" bundle --project ~/Ships/build/staging/r401/proj --global | tail -2
