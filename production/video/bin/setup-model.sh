#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
model_dir="${CONCEPTLAB_KOKORO_MODEL:-voice/models/kokoro}"
repo="https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231"
mkdir -p "$model_dir/onnx"
for file in config.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx; do
  dest="$model_dir/$file"
  if [[ ! -s "$dest" ]]; then
    curl --fail --silent --show-error --location --retry 2 "$repo/$file" -o "$dest.tmp"
    mv "$dest.tmp" "$dest"
  fi
done
printf 'Kokoro model ready in %s\n' "$model_dir"
