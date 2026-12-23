#!/usr/bin/env python3
"""Episode 1 production: stills -> drafts -> finals -> finished film.

  python make.py refs   [ids..]        character, creature and submersible references
  python make.py stills [ids..]        first frame of every shot
  python make.py draft  [ids..]        cheap 480p version of every shot
  python make.py final  [ids..]        the chosen drafts, re-rendered at 1080p
  python make.py cut    [--draft]      edit, grade and mix to work/episode-1.mp4

--redo makes a new take (the old one is kept). --max-credits N stops a run before
it starts another task once N credits are committed (default 700, 1 credit = $0.01).
Authentication: the session proxy injects the key, or set RUNWAYML_API_SECRET.
"""
import argparse, base64, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
WORK = HERE / "work"
API = "https://api.dev.runwayml.com/v1"
SPEC = json.loads((HERE / "shots.json").read_text())
LEDGER = WORK / "ledger.jsonl"


def api(path, body=None):
    key = os.environ.get("RUNWAYML_API_SECRET", "placeholder-replaced-by-proxy")
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers={
        "Authorization": f"Bearer {key}", "X-Runway-Version": "2024-11-06",
        "Content-Type": "application/json", "User-Agent": "film-pipeline/1.0"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            # 429 was not accepted, so it is safe to resend. Never resend a POST after a
            # 5xx: the task may exist and would be charged twice.
            if e.code == 429 or (e.code >= 500 and body is None):
                time.sleep(5 * 2 ** attempt)
                continue
            raise RuntimeError(f"Runway {e.code} on {path}: {e.read().decode(errors='replace')[:1500]}")
        except urllib.error.URLError:
            if body is not None or attempt == 5:
                raise
            time.sleep(5 * 2 ** attempt)
    raise RuntimeError(f"Runway kept refusing {path}")


def log(**row):
    with LEDGER.open("a") as f:
        f.write(json.dumps(row) + "\n")


def ledger():
    return [json.loads(l) for l in LEDGER.read_text().splitlines()] if LEDGER.exists() else []


def data_uri(path):
    jpg = path.with_suffix(".upload.jpg")
    if not jpg.exists() or jpg.stat().st_mtime < path.stat().st_mtime:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-vf", "scale='min(1920,iw)':-2",
                        "-q:v", "3", jpg], check=True)
    return "data:image/jpeg;base64," + base64.b64encode(jpg.read_bytes()).decode()


def takes(kind, id):
    return sorted((WORK / kind).glob(f"{id}_t[0-9][0-9].*[gp4]"), key=lambda p: p.name) if (WORK / kind).exists() else []


def pick(kind, id):
    """The approved take: work/picks.json {"stills/3d": 2} overrides the newest."""
    t = [p for p in takes(kind, id) if ".upload" not in p.name]
    if not t:
        return None
    p = WORK / "picks.json"
    n = (json.loads(p.read_text()) if p.exists() else {}).get(f"{kind}/{id}")
    if n is None:
        return t[-1]
    chosen = [x for x in t if f"_t{n:02d}." in x.name]
    if not chosen:
        sys.exit(f"picks.json asks for take {n} of {kind}/{id}, which does not exist")
    return chosen[0]


def need(kind, id):
    p = pick(kind, id)
    if not p:
        sys.exit(f"{kind}/{id} has not been made yet")
    return p


def still_body(prompt, ratio, refs):
    model = SPEC["models"]["still"]
    body = dict(model=model, promptText=prompt, ratio=ratio)
    if refs:
        body["referenceImages"] = [dict(uri=data_uri(need("refs", r)), tag=r,
                                        subject=SPEC["references"][r]["subject"]) for r in refs]
        body["promptText"] += " Match these reference images exactly: " + ", ".join("@" + r for r in refs) + "."
    return "/text_to_image", body


def video_body(s, tier):
    model = SPEC["models"]["video"]
    if tier == "draft":
        return "/image_to_video", dict(
            model=model, promptImage=data_uri(need("stills", s["id"])), promptText=s["video_prompt"],
            duration=s["generate_seconds"], draft=True, ratio="auto_480p")
    # A final is the approved draft enhanced to 1080p with the same content. Drafts last 14 days.
    take = int(need("draft", s["id"]).stem.split("_t")[1])
    task = [r["task"] for r in ledger() if r["event"] == "submitted" and r["kind"] == "draft"
            and r["id"] == s["id"] and r["take"] == take][-1]
    return "/text_to_video", dict(model=model, draftTaskId=task)


def run(kind, jobs, ext, redo, cap):
    """jobs: [(id, function returning (path, body))]. Submits, waits, downloads."""
    (WORK / kind).mkdir(parents=True, exist_ok=True)
    rows = ledger()
    closed = {r["task"] for r in rows if r["event"] in ("done", "failed")}
    # Resume tasks that were paid for but not collected before an interruption.
    live = {r["task"]: (r["id"], r["take"]) for r in rows
            if r["event"] == "submitted" and r["kind"] == kind and r["task"] not in closed}
    busy = {i for i, _ in live.values()}
    queue = [(i, f) for i, f in jobs if i not in busy and (redo or not takes(kind, i))]
    spent, failed = 0, []
    while queue or live:
        while queue and len(live) < 3:
            if spent >= cap:
                print(f"Stopped at the {cap}-credit cap; not started: {', '.join(i for i, _ in queue)}")
                queue = []
                break
            id, make = queue.pop(0)
            path, body = make()
            r = api(path, body)
            credits = r.get("estimatedCost", {}).get("credits", 0)
            take = max([int(p.stem.split("_t")[1][:2]) for p in takes(kind, id)], default=0) + 1
            spent += credits
            log(event="submitted", kind=kind, id=id, take=take, task=r["id"], credits=credits, model=body["model"])
            live[r["id"]] = (id, take)
            print(f"{kind}/{id} take {take}: submitted, up to {credits} credits ({spent} this run)", flush=True)
        if live:
            time.sleep(6)
        for task, (id, take) in list(live.items()):
            r = api(f"/tasks/{task}")
            if r["status"] == "SUCCEEDED":
                dst = WORK / kind / f"{id}_t{take:02d}.{ext}"
                part = dst.with_suffix(".part")
                urllib.request.urlretrieve(r["output"][0], part)
                part.rename(dst)
                log(event="done", task=task)
                print(f"{kind}/{id}: {dst.relative_to(HERE)}", flush=True)
                del live[task]
            elif r["status"] in ("FAILED", "CANCELLED"):
                log(event="failed", task=task, why=r.get("failure"), code=r.get("failureCode"))
                print(f"{kind}/{id}: {r['status']} {r.get('failureCode')} {r.get('failure')}", flush=True)
                failed.append(id)
                del live[task]
    if failed:
        sys.exit("Failed: " + ", ".join(failed))


def has_audio(p):
    return bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                                "-of", "csv=p=0", p], capture_output=True, text=True, check=True).stdout.strip())


def cut(tier):
    W, H = SPEC["size"] if tier == "final" else (1280, 720)
    fps = SPEC["fps"]
    clips = [(s, need(tier, s["id"])) for s in SPEC["shots"]]
    bed = WORK / "soundtrack.wav"
    if not bed.exists():
        subprocess.run([sys.executable, HERE / "soundtrack.py"], check=True)
    args, fc, v, a = [], [], "", ""
    for n, (s, p) in enumerate(clips):
        d = s["end"] - s["start"]
        t0 = s.get("trim", 0)
        args += ["-i", p]
        fc.append(f"[{n}:v]trim=start={t0},setpts=PTS-STARTPTS,fps={fps},scale={W}:{H}:force_original_aspect_ratio=increase,"
                  f"crop={W}:{H},setsar=1,tpad=stop_mode=clone:stop_duration={d},trim=end_frame={d * fps},"
                  f"setpts=PTS-STARTPTS,format=yuv420p[v{n}]")
        src = f"[{n}:a]atrim=start={t0},asetpts=PTS-STARTPTS," if has_audio(p) else "anullsrc=r=48000:cl=stereo,"
        fc.append(f"{src}aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad,atrim=duration={d},"
                  f"afade=t=in:d=0.04,afade=t=out:st={d - 0.06}:d=0.06[a{n}]")
        v += f"[v{n}]"
        a += f"[a{n}]"
    k = len(clips)
    args += ["-i", bed]
    # One light grade over everything so separately generated shots sit together.
    fc += [f"{v}concat=n={k}:v=1:a=0,eq=contrast=1.05:saturation=0.90,"
           "colorbalance=rs=-0.03:bs=0.04:gs=0.01,vignette=PI/6,noise=c0s=3:c0f=t,"
           "fade=t=in:d=0.6,fade=t=out:st=59.75:d=0.2[v]",
           f"{a}concat=n={k}:v=0:a=1,volume=0.9[prod]",
           f"[prod][{k}:a]amix=inputs=2:duration=longest:normalize=0,"
           "loudnorm=I=-16:TP=-1.5:LRA=14,aresample=48000,atrim=duration=60[a]"]
    out = WORK / ("episode-1.mp4" if tier == "final" else "episode-1-draft.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "18", "-maxrate", "20M", "-bufsize", "40M",
                    "-preset", "medium" if tier == "final" else "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
                    "-t", "60", "-movflags", "+faststart", out], check=True)
    print(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("step", choices=["refs", "stills", "draft", "final", "cut"])
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--redo", action="store_true")
    ap.add_argument("--draft", action="store_true")
    ap.add_argument("--max-credits", type=float, default=700)
    o = ap.parse_args()
    WORK.mkdir(exist_ok=True)
    if o.step == "cut":
        return cut("draft" if o.draft else "final")
    known = list(SPEC["references"]) if o.step == "refs" else [s["id"] for s in SPEC["shots"]]
    bad = set(o.ids) - set(known)
    if bad:
        sys.exit(f"Unknown: {', '.join(sorted(bad))}. Choose from {', '.join(known)}")
    if o.step == "refs":
        jobs = [(i, lambda r=r: still_body(r["prompt"], r["ratio"], [])) for i, r in SPEC["references"].items()]
    elif o.step == "stills":
        jobs = [(s["id"], lambda s=s: still_body(s["still_prompt"], "2752:1536", s["refs"])) for s in SPEC["shots"]]
    else:
        jobs = [(s["id"], lambda s=s: video_body(s, o.step)) for s in SPEC["shots"]]
    if o.ids:
        jobs = [j for j in jobs if j[0] in o.ids]
    run(o.step, jobs, "mp4" if o.step in ("draft", "final") else "png", o.redo, o.max_credits)


if __name__ == "__main__":
    main()
