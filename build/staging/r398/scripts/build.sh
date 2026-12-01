#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r398; T="/Users/augustgweon/Modeling Studio"
python3 scripts/r398_edit.py && cp battles.json tree/data/ && "$T/.venv/bin/python" "$T/tools/glsl.py" check --project $PWD/proj | tail -2 && "$T/.venv/bin/python" "$T/tools/glsl.py" bundle --project $PWD/proj --global | tail -2 | head -1
