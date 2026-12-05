#!/bin/bash
# Notificación sonora multiplataforma. Uso: notify-sound.sh done|confirm
EVENT="${1:-done}"
case "$(uname -s)" in
  Darwin)
    SOUND=/System/Library/Sounds/Glass.aiff
    [ "$EVENT" = "confirm" ] && SOUND=/System/Library/Sounds/Ping.aiff
    afplay "$SOUND" >/dev/null 2>&1 &
    ;;
  MINGW*|MSYS*|CYGWIN*)
    SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    cmd /c "$(cygpath -w "$SCRIPT_DIR/notify-sound.bat")" "$EVENT" >/dev/null 2>&1 || true
    ;;
  *)
    printf '\a'
    ;;
esac
exit 0
