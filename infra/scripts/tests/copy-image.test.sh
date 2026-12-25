#!/usr/bin/env bash
set -uo pipefail
. "$(dirname "$0")/check.sh"
copy="$here/../copy-image.sh"
digest="sha256:$(printf '2%.0s' $(seq 64))"
image="ghcr.io/me/afisha-api@$digest"
export FAKE_COPIED=$digest

check 'the image is copied as it is, without a new list around it' 0 \
  "imagetools create --prefer-index=false --tag registry.example/afisha-api:sha-1234567 $image" "$copy" "$image" sha-1234567
check 'a tag is not enough' 2 'expected: <image>@sha256' "$copy" ghcr.io/me/afisha-api:main sha-1234567
FAKE_THERE=$digest check 'a second start of the job is fine' 0 'already there' "$copy" "$image" sha-1234567
FAKE_THERE=sha256:other check 'a tag of another image is never moved' 1 'taken by another image' "$copy" "$image" sha-1234567
FAKE_COPIED=sha256:other check 'another digest after the copy is a failure' 1 'another image has arrived' "$copy" "$image" sha-1234567
exit "$failed"
