#!/usr/bin/env bash
# Грає у застосунок в емуляторі (GitHub Actions, mobile.yml): android.sh <apk> <перевірка>…
set -euo pipefail
mkdir -p maestro-out
adb logcat > maestro-out/logcat.txt & # пишеться одразу: якщо емулятор зникне, видно, що було перед цим
# менший екран тих самих пропорцій: графіка тут програмна, і повний був надто повільний
adb shell wm size 720x1600
adb shell wm density 280
# «Pixel Launcher isn't responding» закривало гру: робочий стіл тут не потрібен, а hide_error_dialogs вікно, що вже є, не прибирає
adb shell settings put global hide_error_dialogs 1
adb shell pm disable-user --user 0 com.google.android.apps.nexuslauncher || true # в образі без Google його немає
adb shell am wait-for-broadcast-idle > /dev/null || true
adb install -r "$1"
shift
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null || true
# щойно ввімкнена система зайнята сервісами Google (навантаження 18 на 4 ядра), і Android убивав гру як завислу: чекаємо спокою до 4 хвилин
for _ in $(seq 48); do
  load=$(adb shell cat /proc/loadavg | cut -d. -f1)
  [ "$load" -lt 3 ] && break
  sleep 5
done
echo "навантаження перед грою: $(adb shell cat /proc/loadavg)"
failed=0
for flow in "$@"; do
  maestro test --test-output-dir "maestro-out/$flow" "mobile/.maestro/$flow.yaml" || failed=1
done
exit $failed
