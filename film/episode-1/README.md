# Episode 1: The Shore

A 60-second photorealistic short: one continuous fight, from the first lunge to the waterline.
Characters, creature and world come from the "Deep-sea series bible" doc; the plot of this episode replaces its version.

| File | What it does |
| --- | --- |
| `build_shots.py` | The 23 shots: prompts, references, exact times. Edit here, then run it to rewrite `shots.json` |
| `make.py` | Generates references, first frames and video through Runway, then edits the film |
| `soundtrack.py` | Synthesises the sound bed (needs numpy and scipy) |

Everything generated goes in `work/`, which is not committed.

## Order of work

```
python make.py refs                 # look at them; --redo any that are wrong
python make.py stills               # check against "check" in shots.json
python make.py draft && python make.py cut --draft
python make.py final 2b 4c          # the two hero shots first
python make.py final --max-credits 2500 && python make.py cut
```

Choose an older take with `work/picks.json`, for example `{"stills/2b": 1}`.
Each run stops once `--max-credits` (default 700) is committed.

## How it is made

- Each shot is generated separately, because the video model uses the start image as the literal first frame.
- Finals are the approved Kling 4.5 drafts enhanced to 1080p, so the motion you approve is the motion you get.
  Drafts can be enhanced for 14 days.
- `python make.py cut` uses any audio that comes with the clips. If the model returns silent clips, the
  dialogue lines need to be added separately.

## Cost

One full pass at December 2026 rates ($0.01 per credit): 29 images at 20 credits, drafts at 6.6 credits
per second and finals at 24.6 credits per second. `python build_shots.py` prints the total.

## Current designs

Made with the Runway connector (Nano Banana 3, 2K). Task ids, for use as references:

| Design | Task id |
| --- | --- |
| Creature (pack leader) | `cac87570-ddcf-491f-a8bd-e5fe88a2161b` |
| The pack | `32e41191-a08a-4503-beed-7010aa6b8f7c` |
| Shot 1e test, the arm | `8701e33d-81d5-488f-8031-6d71e9acbf85` |
| Shot 2e test, feeding | `f6e7c3d8-6cca-4b6d-8c6d-0ed1619d5780` |
| Ines, Tomas, Eli | `a821f116-9bcd-46b5-86cd-18d7a45cfdbe` |
| Priya, Wes | `1b96841e-adf4-4d74-b61c-1eeafcaf6430` |
| Submersible | `6e100e91-cbdb-49ce-acde-93061910a045` |
| Boat | `5821216f-3fe4-45f5-95f4-44316630cc0a` |

Continuity: the pack never touches the sea. Keep them on dry sand until shot 4c.
