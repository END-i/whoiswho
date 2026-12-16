#!/usr/bin/env bash
# Грає у застосунок в емуляторі (GitHub Actions, mobile.yml): android.sh <apk>
set -euo pipefail
mkdir -p maestro-out
adb logcat > maestro-out/logcat.txt & # пишеться одразу: якщо емулятор зникне, видно, що було перед цим
# менший екран тих самих пропорцій: графіка тут програмна, і повний був надто повільний
adb shell wm size 720x1600
adb shell wm density 280
adb shell settings put global hide_error_dialogs 1 # «Pixel Launcher isn't responding» закривало гру
adb shell am wait-for-broadcast-idle > /dev/null || true
adb install -r "$1"
failed=0
for flow in camera game keyboard; do
  maestro test --test-output-dir "maestro-out/$flow" "mobile/.maestro/$flow.yaml" || failed=1
done
exit $failed
