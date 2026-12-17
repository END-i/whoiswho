#!/usr/bin/env bash
# Грає у застосунок у симуляторі iPhone (GitHub Actions, mobile.yml): ios.sh <app>
set -euo pipefail
export MAESTRO_DRIVER_STARTUP_TIMEOUT=600000 # симулятор на GitHub піднімає драйвер тестів і довше за 3 хвилини
mkdir -p maestro-out
id=$(xcrun simctl list devices available -j | jq -r '[.devices[][] | select(.name | startswith("iPhone"))][0].udid')
xcrun simctl boot "$id"
xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" "$1"
play() { maestro --device "$id" test --test-output-dir maestro-out mobile/.maestro/game.yaml mobile/.maestro/keyboard.yaml 2>&1 | tee maestro-out/run.log; }
# повтор лише тоді, коли не запустився сам драйвер, тобто гра ще не починалась; падіння гри не повторюється
play || { grep -q IOSDriverTimeoutException maestro-out/run.log && play; }
