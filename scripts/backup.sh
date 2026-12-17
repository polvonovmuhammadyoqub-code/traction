#!/usr/bin/env bash
# Run from the Compose project root. Keep the key outside the repository.
set -euo pipefail
umask 077
key=${BACKUP_KEY_FILE:?Set BACKUP_KEY_FILE}
dir=${BACKUP_DIR:-backups}
[[ -f "$key" && -O "$key" && ! -L "$key" && $(stat -c %a "$key") == 600 ]] ||
  { echo 'Use a private, owner-only key file (chmod 600).' >&2; exit 1; }
grep -qxE '[0-9a-f]{64}' "$key" && [[ $(awk 'END {print NR}' "$key") == 1 ]] ||
  { echo 'Expected one line from openssl rand -hex 32.' >&2; exit 1; }

pg() { docker compose exec -T db "$@"; }
crypt() {
  gpg --batch --no-symkey-cache --pinentry-mode loopback --passphrase-file "$key" "$@"
}
verify() {
  crypt --decrypt -- "$1" | pg pg_restore --file=/dev/null
}
case "${1:-backup}" in
  backup)
    mkdir -p -- "$dir"
    partial=$(mktemp -- "$dir/nexora-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX.partial")
    final=${partial%.partial}.dump.gpg
    pg pg_dump -U nexora -d nexora -Fc --no-acl |
      crypt --symmetric --cipher-algo AES256 --output - > "$partial"
    verify "$partial"
    mv -n -- "$partial" "$final"
    [[ ! -e "$partial" ]]
    printf '%s\n' "$final"
    ;;
  verify) verify "${2:?Supply an archive}" ;;
  restore-copy)
    file=${2:?Supply an archive}
    verify "$file"
    copy="nexora_restore_$(openssl rand -hex 8)"
    pg createdb -U nexora -T template0 "$copy"
    crypt --decrypt -- "$file" |
      pg pg_restore -U nexora -d "$copy" --no-owner --no-acl --single-transaction
    printf '%s\n' "$copy"
    ;;
  *) echo "Use backup, verify or restore-copy" >&2; exit 2 ;;
esac
