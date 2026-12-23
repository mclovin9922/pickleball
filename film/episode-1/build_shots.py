"""Writes shots.json: Episode 1 as one 60-second fight.

Every shot has its own first frame. The video model treats the start image as
the literal first frame, so each still shows how the shot BEGINS.
"""
import json, pathlib

LOOK = ("Photorealistic live-action film still, {light}, light rain, anamorphic lens, natural "
        "skin and fabric texture, shallow depth of field, fine film grain, 16:9, no text, no logos.")
MOVE = ("Photorealistic live-action film, realistic weight and physics, natural motion, light rain, "
        "film grain, single continuous shot, no cuts, no text, no music.")
L = {
    "dusk": "cold teal stormy dusk with small warm amber lantern accents",
    "lantern": "near night, warm amber lantern light against cold teal shadow",
    "dark": "night, near darkness, a single weak light source",
    "fire": "night, flickering orange light from a burning boat against black",
}
INES = "Ines (woman, mid 30s, dark braided hair, yellow waterproof jacket)"
TOMAS = "Tomas (heavy-set man, late 40s, short grey beard, navy waterproof jacket)"
ELI = "Eli (man, mid 20s, dark brown skin, curly black hair, red waterproof jacket)"
PRIYA = "Priya (woman, early 30s, brown skin, short black hair, thin glasses, green waterproof jacket)"
WES = "Wes (man, mid 50s, white moustache, weathered face, orange waterproof jacket)"
BEAST = ("a creature that was once a deep-sea diver: starved, drowned grey-white skin with veins, every rib and spine bone "
         "showing, torn fin membranes along its back, barnacles, hairless skull, huge milky eyes that flash green, gaping "
         "jaws of needle teeth streaming seawater, very long forelimbs, five-fingered hands with black claws")
ALPHA = BEAST + ", with a corroded green brass diving-helmet collar grown into its neck"
PACK = ("a pack of these creatures, each the same species but a different size, each with a different corroded piece of "
        "diving gear grown into its flesh: harness, air hose, lead weight belt, cracked half-helmet")
SUB = "the compact scuffed white submersible with a round front window and yellow top hatch and ladder rungs"
BOAT = "a small white research boat"

refs = {
    "crew_a": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of three ocean researchers, full body, plain grey background, soft even light. Left: woman, mid 30s, dark braided hair, sharp features, yellow waterproof jacket. Centre: heavy-set man, late 40s, short grey beard, navy waterproof jacket. Right: man, mid 20s, dark brown skin, curly black hair, red waterproof jacket. All wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "crew_b": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of two ocean researchers, full body, plain grey background, soft even light. Left: woman, early 30s, brown skin, short black hair, thin-framed glasses, green waterproof jacket. Right: man, mid 50s, white moustache, deeply weathered face, orange waterproof jacket. Both wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "beast": dict(subject="object", ratio="2752:1536", prompt="Photorealistic full-body creature reference, on all fours, side view, plain dark grey background, soft overhead studio light. " + ALPHA[0].upper() + ALPHA[1:] + ". Practical creature-effects realism, visible pores, wet highlights, 50mm lens, sharp focus, no text."),
    "sub": dict(subject="object", ratio="2752:1536", prompt="Photorealistic deep-sea research submersible floating at the surface, three-quarter view. Compact, scuffed white hull, large round acrylic front window, yellow top hatch with ladder rungs, two folded robotic arms, four floodlights. A cylindrical steel habitat pod and tubular braces strapped beneath. Realistic wear, rust streaks, no logos, no text."),
    "crane_boat": dict(subject="object", ratio="2752:1536", prompt="Photorealistic small ocean research boat, side view, plain grey background, soft even light. Weathered white hull, small cabin at the left, open working deck at the right with a compact steel deck crane, winch and cable, a few fuel drums lashed to the rail, amber work lamp. Rust streaks, peeling paint, no logos, no text."),
}

shots = []
def shot(id, start, end, light, refs_, still, motion, check="", say=None):
    s = dict(id=id, start=start, end=end, generate_seconds=max(3, end - start + 1), refs=refs_,
             still_prompt=still + " " + LOOK.format(light=L[light]),
             video_prompt=motion + (f' {say[0]} says: "{say[1]}"' if say else " No dialogue.") + " " + MOVE)
    if check: s["check"] = check
    if say: s["dialogue"] = dict(who=say[0], line=say[1])
    shots.append(s)

# ---- One continuous fight against a pack: beach, then boat, then waterline. Always left to right. ----
# Round 1: ambush
shot("1a", 0, 3, "lantern", ["crew_a", "crew_b"],
     "Wide view from behind five researchers standing frozen on a grey beach among crates and amber lanterns, all facing a black jungle treeline on the left. Jackets from left to right: orange, green, red, navy, yellow. The treeline is completely dark.",
     "Slow push in past their shoulders. Nobody moves. One pair of eyes opens in the dark and flashes green. Then another. Then a dozen, low to the ground and high in the branches.",
     "Exactly five people; the eyes appear one pair at a time.", ("The woman in yellow, very quietly,", "Nobody move."))
shot("1b", 3, 5, "dark", ["beast"],
     f"Low long-lens view of a black jungle treeline. {ALPHA}, bursts out at the front of {PACK}, all sprinting on all fours toward camera.",
     "Explosive. The whole pack pours out of the trees, climbing over each other, and floods past and over the camera. Sand and leaves fly. Heavy motion blur.",
     "At least five creatures, all matching.")
shot("1c", 5, 7, "lantern", ["beast", "crew_a"],
     "Low handheld view of a canvas camp tent hung with glowing lanterns. Three starved grey-white creatures are hitting it at once from the left; people in red, navy and yellow jackets are turning to run.",
     "The creatures rip straight through the tent. Canvas, poles and lanterns fly across frame as the people dive out of the way. One creature skids, turns and comes back.")
shot("1d", 7, 10, "lantern", ["crew_b", "beast"],
     f"Side view on the beach. {WES}, furious and unafraid, swings a long steel boathook with both hands from the right at {BEAST}, leaping at him from the left.",
     "He roars and smashes the leaping creature out of the air. It rolls through the sand. He spins and hits a second one in the jaw, teeth scattering. Handheld, fast, brutal weight. Behind him a third is circling.",
     "Hits have real impact.", ("The man, shouting,", "Come on, then!"))
shot("1e", 10, 12, "lantern", ["crew_b", "beast"],
     f"Side view: {WES} with his right arm outstretched, the jaws of {ALPHA}, clamped on his orange sleeve at the shoulder. Lantern light behind, mostly silhouette.",
     "The creature wrenches its head and tears the arm away at the shoulder in one violent pull. Dark blood sprays in the rain. He staggers back, staring at the empty sleeve.",
     "GORE 1: quick, mostly silhouette, horror-film practical effect.")
shot("1f", 12, 14, "dark", ["crew_b", "beast"],
     f"Near silhouettes against one last lantern: {WES} on his knees as four crouched creatures close in around him.",
     "All four leap at once and he disappears beneath them. The lantern goes out.",
     "The swarm hides everything.")
# Round 2: they fight back with fire
shot("2a", 14, 16, "dark", ["crew_b"],
     f"Medium view, low angle: {PRIYA} on one knee in wet sand, aiming an orange flare gun with both hands toward the left, breathing hard.",
     "She steadies the flare gun and fires. A blinding red flash lights her face and the rain, and the recoil kicks her arms up.")
shot("2b", 16, 19, "dark", ["beast"],
     f"Low angle, lit entirely by burning red flare light and drifting smoke: {ALPHA}, crouches facing camera with more of the pack behind it, heads turned from the light. Blood on its jaw.",
     "The red flare strikes one of the pack, which thrashes away burning. The leader does not flinch. It crawls forward, rises, and its jaw drops unnaturally low as it screams at the camera. The whole pack screams with it. Fast push in.",
     "HERO SHOT. Face and brass collar match the reference; the pack is visible behind.")
shot("2c", 19, 21, "fire", ["crew_a"],
     f"Side view: {ELI} hurls a red fuel can with both hands toward the left. A burning flare lies on the sand near where it will land.",
     "The can bursts on the burning flare and a wall of fire rips across the beach. He throws up an arm against the heat and stumbles back.")
shot("2d", 21, 24, "fire", ["beast"],
     "A tall wall of roaring orange fire across a dark beach, seen from the front. A row of thin crouched shadows paces behind the flames.",
     "The shadows pace, stop, and all turn at once. Then they leap through the wall of fire one after another toward the camera, trailing flame and steam, landing on all fours at a run. Slow motion as the first breaks through, then full speed.")
shot("2e", 24, 26, "fire", ["crew_b", "beast"],
     f"Low ground-level view: a researcher in a green waterproof jacket lies fallen on black sand, face turned away and hidden by the hood, an orange flare gun just leaving her hand to the right. {ALPHA}, crouches over her, jaws open above the hood. Broken glasses and a burning red flare on the sand, two more creatures crawling in behind.",
     "The flare gun spins away to the right. The creature's head drops fast behind the hood, out of view, and its shoulders jerk as it feeds. Her hand claws at the sand, then goes still. It lifts its head, jaw dark, and its milky eye rolls to the camera.",
     "GORE 2: the bite itself is never visible; the hood and skull hide it. Runway's filter blocked a more direct version.", ("The woman, screaming,", "Ines! Run!"))
# Round 3: the boat
shot("3a", 26, 28, "fire", ["crew_a"],
     "Low side-tracking view at ankle height: three pairs of work boots sprinting left to right through wet sand, hems of navy, red and yellow jackets at the top of frame, fire behind.",
     "Very fast low tracking shot racing alongside. A hand in a yellow sleeve snatches an orange flare gun off the sand without slowing. Clawed hands pound into frame just behind.",
     "Movement is left to right.")
shot("3b", 28, 31, "fire", ["crew_a", "beast"],
     f"Long-lens view of {ELI}, {TOMAS} and {INES} sprinting toward camera along a beach. Behind them, close, {PACK} gallops on all fours, some smoking. Fire behind.",
     "The camera races backward ahead of them. The pack fans out to both sides like wolves, cutting off the beach. One lunges and its claws tear the back of the red jacket.",
     "The pack hunts together; they are gaining.")
shot("3c", 31, 34, "fire", ["crew_a", "beast", "crane_boat"],
     f"Side view of the deck of the research boat. {TOMAS} on the right hauls a lever on a small deck crane, a heavy steel crate hanging from its cable. On the left three starved grey-white creatures are leaping from the beach onto the deck.",
     "He yanks the lever. The steel crate swings across the deck and smashes two creatures in mid-air through the cabin window. The third lands and keeps coming. The whole boat rocks.",
     "The crate connects; the boat reacts to the weight.")
shot("3d", 34, 37, "fire", ["crew_a", "beast"],
     f"Tight handheld view on a tilting boat deck in rain. {INES} is on her back against the rail on the right, holding a steel cable hook. {ALPHA}, crouches over her, face close to hers, bloody seawater dripping from its teeth.",
     "It snaps at her face and she wrenches aside. She lunges up and slams the cable hook through the brass collar in its neck. It locks with a jolt and the creature freezes.",
     "Hook goes through the brass collar.")
shot("3e", 37, 39, "fire", ["crew_a", "beast"],
     f"Close view: black claws catching the LEFT yellow jacket sleeve of {INES}. Her face behind, teeth gritted.",
     "Extreme slow motion. The claws rake across her left forearm, tearing the yellow sleeve and leaving three bloody scratches as she twists free.",
     "LEFT forearm; three scratches.")
shot("3f", 39, 42, "fire", ["crew_a", "beast", "crane_boat"],
     f"Wide view along the boat deck. {TOMAS} at the winch controls on the right. A steel cable runs taut from the crane to the brass collar of {ALPHA}, lunging to the right at full stretch. More creatures climb over the rail on the left.",
     "The winch screams and the cable snaps tight. The leader is ripped off its feet and dragged backward across the deck to the left, bowling over the others climbing aboard.",
     "Dragged to the left by the collar.", ("The bearded man, shouting,", "Jump!"))
shot("3g", 42, 45, "fire", ["crew_a"],
     f"Side view at the stern: {INES} in mid-leap off the right side of the boat, twisted back toward the left, aiming an orange flare gun behind her. {ELI} and {TOMAS} are already falling toward the water below.",
     "Slow motion. In mid-air she fires. A red flare streaks back to the left across a deck swarming with pale shapes, toward leaking fuel drums, as she falls toward the sea.")
shot("3h", 45, 48, "fire", ["crane_boat", "beast"],
     "Wide view from the water of the research boat at night, dark against a black island, its deck crawling with pale starved creatures. One is chained by the neck to the deck crane. A red flare lands beside fuel drums.",
     "Locked wide shot. The boat explodes. A fireball swallows the deck and everything on it, the shockwave races over the water toward the camera, and burning wreckage rains down.")
# The turn
shot("4a", 48, 50, "fire", ["crew_a"],
     "Underwater, looking up from below. Three people in red, navy and yellow jackets hang in clouds of bubbles under a ceiling of orange fire. Below them is total blackness.",
     "Sudden calm. They drift, stunned, then kick for the surface as burning debris hisses into the water around them.")
shot("4b", 50, 53, "fire", ["crew_a", "sub"],
     f"{INES}, {TOMAS} and {ELI} crouch soaked and gasping on top of {SUB}, looking left past the camera. Her LEFT sleeve is torn with three scratches. Firelight on their faces.",
     "Slow push in. They start to smile, thinking they have won. Then all three smiles die as they see something.",
     "Three marks, left forearm.", ("The young man, whispering,", "There's more of them."))
shot("4c", 53, 57, "fire", ["beast"],
     f"Long lens across black water toward a firelit beach. {ALPHA}, burned and trailing a snapped steel cable, stands at the water's edge. Behind it dozens more of the pack line the whole beach. A small wave slides toward their claws.",
     "The pack surges toward the camera, unstoppable. Then the small wave touches the leader's claws and it shrieks and recoils. The whole line scrambles backward from the water at once, trembling, staring at the sea.",
     "HERO SHOT. The whole pack is terrified of one small wave.")
shot("4d", 57, 60, "dark", ["sub"],
     f"High overhead view straight down: {SUB} alone and tiny in the middle of flat black water, three small figures on top. Orange firelight at the left edge of frame.",
     "Completely still overhead camera. The tiny submersible rises gently, as if something enormous has passed beneath it, and smooth rings spread outward over the black water.")

out = pathlib.Path(__file__).with_name("shots.json")
out.write_text(json.dumps(dict(
    title="Episode 1: The Shore", seconds=60, fps=24, size=[1920, 1080],
    models=dict(still="gemini_image3_pro", video="kling_4_5"),
    references=refs, shots=shots), indent=1, ensure_ascii=False) + "\n")
assert shots[0]["start"] == 0 and shots[-1]["end"] == 60
assert all(a["end"] == b["start"] for a, b in zip(shots, shots[1:]))
print(len(shots), "shots,", sum(s["generate_seconds"] for s in shots), "seconds to generate")
stills = 20 * (len(refs) + len(shots))
draft = sum(-(-66 * s["generate_seconds"] // 10) for s in shots)
final = sum(-(-246 * s["generate_seconds"] // 10) for s in shots)
print(f"one pass: images {stills} + drafts {draft} + finals {final} = {stills + draft + final} credits")
