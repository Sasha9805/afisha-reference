#!/usr/bin/env bash
# watch.sh: ask /health ten times a second until Ctrl+C; how long did nobody answer?
url=http://127.0.0.1:${PUBLISH_PORT:-3000}/health
asked=0 failed=0 longest=0 silent_since='' commit=''

finish() {
  if [ -n "$silent_since" ]; then
    longest=$((${EPOCHREALTIME/[.,]/} - silent_since))
    echo 'still silent'
  fi
  echo "asked $asked times, no answer $failed times, the longest silence $((longest / 1000)) ms"
  exit
}
trap finish INT TERM

while true; do
  asked=$((asked + 1))
  now=${EPOCHREALTIME/[.,]/} # microseconds
  if answer=$(curl -fs --max-time 1 "$url"); then
    if [ -n "$silent_since" ]; then
      silence=$((now - silent_since))
      if [ "$silence" -gt "$longest" ]; then longest=$silence; fi
      silent_since=''
    fi
    new=$(sed 's/.*"commit":"\([^"]*\)".*/\1/' <<< "$answer")
    if [ "$new" != "$commit" ]; then echo "$(date +%T.%3N) answers ${new:0:7}"; fi
    commit=$new
  else
    failed=$((failed + 1))
    if [ -z "$silent_since" ]; then
      silent_since=$now
      echo "$(date +%T.%3N) silence"
    fi
  fi
  sleep 0.1
done
