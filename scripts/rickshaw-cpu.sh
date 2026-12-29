#!/usr/bin/env bash
set -eu
mkdir -p evidence
height=$((1500-WIDTH))
if [[ "$WIDTH" == 390 || "$WIDTH" == 844 ]]; then
  export MOBILE=1
  height=$((1234-WIDTH))
fi
lscpu >evidence/cpu.txt
versions="v4"
if [[ "$GITHUB_REF_NAME" == dev/rickshaw-cpu-lab ]]; then versions="v32 v33"; fi
status=0
for version in $versions; do
  case "$version" in
    v32) sha=cf832be8c8f68b6cb97d6624c4d459315187ecd6 ;;
    v33) sha=c71b1d15a9088dc2750fbbb68a4b33433d303663 ;;
    v4) sha=$(git rev-parse HEAD) ;;
  esac
  echo "$version $sha" >>evidence/builds.txt
  git archive "$sha" src public marine-drive.html | tar -x
  node --input-type=module -e "import {build} from 'vite'; await build({configFile:false,build:{rollupOptions:{input:'marine-drive.html'}}})"
  unset RASTER_THREADS VIDEO CAPTURE
  export TIMINGS="evidence/$version-timings.json"
  case "$MODE" in
    video) export VIDEO="evidence/$version.webm" ;;
    normal2) export RASTER_THREADS=2 ;;
    capture) export RASTER_THREADS=2 CAPTURE="frames-$version" ;;
  esac
  runner=()
  if [[ "$MODE" == bounded ]]; then
    runner=(sudo systemd-run --scope --quiet -p MemoryMax=512M -p MemorySwapMax=0 -p CPUQuota=200% -- sudo -u "$USER" env "PATH=$PATH" "MOBILE=$MOBILE" "TIMINGS=$TIMINGS")
  fi
  if "${runner[@]}" python scripts/bench-rickshaw.py "$WIDTH" "$height" >"evidence/$version.json"; then
    cat "evidence/$version.json"
  else
    cat "evidence/$version.json"
    echo "Failed $version"
    status=1
  fi
done
if [[ "$MODE" == capture ]]; then
  for version in $versions; do
    python scripts/rickshaw_capture.py "frames-$version" "evidence/$version.mp4" || status=1
  done
fi
exit "$status"
