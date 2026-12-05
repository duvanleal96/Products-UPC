#!/bin/bash
# Hook: PreToolUse (Edit|Write) — protege archivos sensibles y la fuente oficial del reto.
# exit 2 + stderr bloquea la operación y comunica la razón a Claude.

FILE_PATH=$(python3 -c "import sys,json; d=json.load(sys.stdin); print((d.get('tool_input') or {}).get('file_path',''))" 2>/dev/null)
[ -z "$FILE_PATH" ] && exit 0

# Plantillas de variables sí se pueden editar
if echo "$FILE_PATH" | grep -qE '\.env\.example$'; then
  exit 0
fi

PROTECTED_PATTERNS=(
  '(^|/)\.env(\.[^/]*)?$'      # .env, .env.local, .env.production...
  'secrets/'
  '/\.git/'
  'node_modules/'
  'settings\.local\.json$'
  '(^|/)data/productos\.csv$'  # fuente oficial del negocio: nunca "arreglar" datos a mano
  'paquete_candidato/'         # material original del reto
)

for pattern in "${PROTECTED_PATTERNS[@]}"; do
  if echo "$FILE_PATH" | grep -qE "$pattern"; then
    echo "BLOCKED: '$FILE_PATH' está protegido ($pattern)." >&2
    echo "No modificar directamente. Consulta al usuario si es necesario." >&2
    exit 2
  fi
done

exit 0
