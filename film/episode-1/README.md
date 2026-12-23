# Episode 1: The Shore

A 60-second photorealistic short, built from the "Deep-sea series bible" doc.

| File | What it does |
| --- | --- |
| `build_shots.py` | The 24 shots: prompts, references, exact times. Edit here, then run it to rewrite `shots.json` |
| `make.py` | Generates references, first frames and video through Runway, then edits the film |
| `soundtrack.py` | Synthesises the sound bed (needs numpy and scipy) |

Everything generated goes in `work/`, which is not committed.

## Order of work

```
python make.py refs                 # look at them; --redo any that are wrong
python make.py stills               # check against "check" in shots.json
python make.py draft && python make.py cut --draft
python make.py final 3d 6c          # the two hero shots first
python make.py final --max-credits 2500 && python make.py cut
```

Choose an older take with `work/picks.json`, for example `{"stills/3d": 1}`.
Each run stops once `--max-credits` (default 700) is committed.

## Differences from the bible

- Each shot is generated separately rather than as six 10-second clips. The video model uses the
  start image as the literal first frame, and several of the bible's start images show a later moment.
- Finals are the approved Kling 4.5 drafts enhanced to 1080p, so the motion you approve is the motion you get.
  Drafts can be enhanced for 14 days.
- `python make.py cut` uses any audio that comes with the clips. If the model returns silent clips, the five
  dialogue lines need to be added separately.

## Cost

One full pass at December 2026 rates ($0.01 per credit): 28 images at 20 credits, drafts at 6.6 credits
per second and finals at 24.6 credits per second. `python build_shots.py` prints the total.
