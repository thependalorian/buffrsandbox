#!/usr/bin/env bash
# Secret scan over the git history and the worktree (tracked + untracked, not ignored).
# Prints the counts and the file:pattern pairs, never the matched value.
# Usage: bash scripts/secret-scan.sh   Exit 1 if any committed or worktree match is found.
set -uo pipefail
cd "$(cd "$(dirname "$0")/.." && pwd)"
PATTERNS=(
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'
  'AKIA[0-9A-Z]{16}'
  'ghp_[A-Za-z0-9]{30,}'
  'xox[baprs]-[A-Za-z0-9-]{10,}'
  'sk-[A-Za-z0-9]{32,}'
  'npg_[A-Za-z0-9]{10,}'
  'eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}'
  'postgres(ql)?://[^:/@ ]+:[^@ ]{4,}@[a-z0-9.-]+'
  '(password|passwd|secret|api[_-]?key|token)["'"'"']? *[:=] *["'"'"'][A-Za-z0-9/+_-]{16,}["'"'"']'
)
ALLOW='wrong-password|localhost|127\.0\.0\.1|buffr:buffr@|\$\{|example|changeme|placeholder|process\.env'
re="$(IFS='|'; echo "${PATTERNS[*]}")"
fail=0
echo "== worktree (tracked and untracked, ignore rules applied) =="
n=0
while IFS= read -r f; do
  [ -f "$f" ] || continue
  case "$f" in *.pdf|*.png|*.jpg|*.jpeg|*.ico|*.docx|package-lock.json|db/audits/schema-inventory.json) continue;; esac
  hits="$(grep -aEoH -e "$re" "$f" 2>/dev/null | grep -Ev "$ALLOW" | wc -l | tr -d ' ')"
  if [ "$hits" != "0" ]; then echo "  $f: $hits"; n=$((n+hits)); fi
done < <(git ls-files --cached --others --exclude-standard)
echo "worktree matches: $n"; [ "$n" -gt 0 ] && fail=1
echo "== history (all commits, added lines) =="
h="$(git log --all -p --no-color 2>/dev/null | grep -aE '^\+' | grep -aEo -e "$re" | grep -Ev "$ALLOW" | wc -l | tr -d ' ')"
echo "history matches: $h"; [ "$h" -gt 0 ] && fail=1
echo "== local env files (ignored by git, not scanned for values) =="
for f in .env .env.local; do
  [ -f "$f" ] && { git check-ignore -q "$f" && echo "  $f present, gitignored" || { echo "  $f present, NOT ignored"; fail=1; }; }
done
echo "tracked env files: $(git ls-files | grep -Ec '(^|/)\.env($|\.local$)')"
node scripts/entropy-scan.test.mjs && node scripts/entropy-scan.mjs || fail=1
exit $fail
