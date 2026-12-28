"""Check a JSONL run log from bench-rickshaw.py for the four CPU race cases."""
import json
import sys

required = {(w, recorded) for w in (540, 960) for recorded in (False, True)}
failed = []
with open(sys.argv[1], encoding="utf-8") as log:
    for line in log:
        run = json.loads(line)
        case = run["width"], run["recorded"]
        required.discard(case)
        if (run["rolling_min"] < 25 or len(run["switches"]) != 6
                or min(run["switches"]) < 25 or not 25 <= run["average"] <= 30.0):
            failed.append(case)
if failed or required:
    sys.exit(f"failed {failed}, missing {sorted(required)}")
print("Both orientations passed with and without recording.")
