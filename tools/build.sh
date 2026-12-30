#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in ask-ai/*.php tests/*.php; do php -l "$file"; done
for file in ask-ai/*.js; do node --check "$file"; done
node tests/widget.cjs
mkdir -p build/ask-ai
docs=(LICENSE README.md README.ru.md)
cp "${docs[@]}" build/ask-ai/
files=(ask-ai.php language.php prompts.php admin.php settings.php uninstall.php updater.php admin.js palette.js admin.css widget.js widget.css THIRD-PARTY.txt)
for file in "${files[@]}"; do cp "ask-ai/$file" build/ask-ai/; done
cd build
rm -f ask-ai.zip
zip -q -X ask-ai.zip "${docs[@]/#/ask-ai/}" "${files[@]/#/ask-ai/}"
unzip -t ask-ai.zip
for doc in "${docs[@]}"; do
    unzip -p ask-ai.zip "ask-ai/$doc" | cmp - "../$doc"
done
sha256sum ask-ai.zip
