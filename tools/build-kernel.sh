#!/bin/sh
set -eu
mkdir -p build
rustc --edition=2021 --crate-type=cdylib --target wasm32-unknown-unknown -C target-feature=+simd128 -C opt-level=3 -C panic=abort -C strip=symbols engine/combat.rs -o build/combat.wasm
python3 - <<'PY'
import base64,pathlib
p=pathlib.Path('dist/v51/kernel.js')
s=p.read_text()
p.write_text(s.split("const binary='")[0]+"const binary='"+base64.b64encode(pathlib.Path("build/combat.wasm").read_bytes()).decode()+"';"+s.split("';",1)[1])
PY
