"""Check the standard CPU suite, optionally requiring both raster configurations."""
import argparse
import json

parser = argparse.ArgumentParser()
parser.add_argument("log")
parser.add_argument("--eight", action="store_true",
                    help="Require all eight combinations, including two raster threads")
args = parser.parse_args()
configs = ("default", "2") if args.eight else ("any",)
required = {(w, recorded, cfg) for w in (540, 960) for recorded in (False, True)
            for cfg in configs}
failed = []
with open(args.log, encoding="utf-8") as log:
    for line in log:
        run = json.loads(line)
        cfg = str(run.get("raster_threads") or "default") if args.eight else "any"
        case = run["width"], run["recorded"], cfg
        required.discard(case)
        if (run.get("error") or run["rolling_min"] < 25 or len(run["switches"]) != 6
                or min(run["switches"]) < 25 or not 25 <= run["average"] <= 30.0):
            failed.append(case)
if failed or required:
    raise SystemExit(f"failed {failed}, missing {sorted(required)}")
print("Both orientations passed with and without recording.")
