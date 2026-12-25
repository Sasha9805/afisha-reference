# for the tests of the scripts: a made-up `aws` and `terraform`, nobody is asked, nothing is started
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$here/fake:$PATH" FAKE_CALLS
FAKE_CALLS=$(mktemp)
trap 'rm -f "$FAKE_CALLS"' EXIT
failed=0

# check <name> <exit code> <text: in the answer or among the calls of aws> <command...>
check() {
  local name=$1 expected=$2 text=$3 answer code
  shift 3
  : > "$FAKE_CALLS"
  answer=$("$@" 2>&1)
  code=$?
  if [ "$code" = "$expected" ] && grep -qF -- "$text" <<< "$answer$(cat "$FAKE_CALLS")"; then
    echo "  ok    $name"
  else
    echo "  FAIL  $name: exit $code, expected $expected and <$text>"
    printf '%s\n' "$answer"
    failed=1
  fi
}
