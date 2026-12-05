#!/bin/bash
# Hook: PostToolUse (Write|Edit) — valida el frontmatter de archivos .spec.md (no los tests *.spec.ts).
# No bloquea: en PostToolUse, exit 2 solo hace llegar las advertencias (stderr) a Claude para que corrija.

FILE_PATH=$(python3 -c "import sys,json; d=json.load(sys.stdin); print((d.get('tool_input') or {}).get('file_path',''))" 2>/dev/null)

echo "$FILE_PATH" | grep -qE '\.spec\.md$' || exit 0
[ -f "$FILE_PATH" ] || exit 0

for field in id status feature created updated author version; do
  if ! grep -qE "^${field}:" "$FILE_PATH"; then
    WARN=1; echo "⚠️  AVISO: '$FILE_PATH' no tiene '${field}:' en el frontmatter." >&2
  fi
done

STATUS=$(grep -E '^status:' "$FILE_PATH" | head -1 | awk '{print $2}')
case "$STATUS" in
  DRAFT|APPROVED|IN_PROGRESS|IMPLEMENTED|DEPRECATED) ;;
  *) WARN=1; echo "⚠️  AVISO: status '$STATUS' inválido en '$FILE_PATH' (DRAFT|APPROVED|IN_PROGRESS|IMPLEMENTED|DEPRECATED)." >&2 ;;
esac

if ! grep -q "Decisiones sobre requisitos en conflicto" "$FILE_PATH"; then
  WARN=1; echo "⚠️  AVISO: '$FILE_PATH' no tiene la sección 'Decisiones sobre requisitos en conflicto' (obligatoria en este proyecto)." >&2
fi

[ -n "$WARN" ] && exit 2
exit 0
