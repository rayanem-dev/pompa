#!/bin/sh
# Lancement de l'APK dans un émulateur : l'appli ne doit pas planter (aucune « FATAL EXCEPTION », aucun « Component class … does not exist »).
# Usage (dans l'émulateur déjà démarré) : sh android/tests/lancement.sh chemin/vers/app-release-signed.apk
set -u
APK="${1:?chemin de l'APK}"; PAQUET=com.jawladev.pompa
adb install -r "$APK" || { echo "installation impossible"; exit 1; }
adb logcat -c
adb shell am start -W -n "$PAQUET/.LauncherActivity" || { echo "lancement impossible"; exit 1; }
sleep 20
adb logcat -d > lancement.log
adb exec-out screencap -p > lancement.png 2>/dev/null || true
if grep -E "FATAL EXCEPTION|Component class .* does not exist|AndroidRuntime: Process: $PAQUET" lancement.log; then echo "L'APPLI A PLANTÉ AU LANCEMENT"; exit 1; fi
adb shell pm list packages | grep -q "$PAQUET" || { echo "paquet absent après installation"; exit 1; }
echo "Lancement sans plantage."
