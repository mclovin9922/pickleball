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
BEAST = ("the creature: a 12-foot giant that was once human, more than twice a person's height, with a huge branching "
         "crown of black coral growing from its long noseless skull and hung with weed, enormous pearl-white eyes, an "
         "unhinged jaw of long curved glass fangs, translucent pale deep-sea skin, cold green light pulsing inside its "
         "ribcage and throat, arms so long they reach the ground, five-fingered hands with black hooked claws, torn fins "
         "hanging from its arms and back like a ragged cloak, and a corroded brass diving-helmet ring grown into its neck")
SUB = "the compact scuffed white submersible with a round front window and yellow top hatch and ladder rungs"
BOAT = "a small white research boat"

refs = {
    "crew_a": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of three ocean researchers, full body, plain grey background, soft even light. Left: woman, mid 30s, dark braided hair, sharp features, yellow waterproof jacket. Centre: heavy-set man, late 40s, short grey beard, navy waterproof jacket. Right: man, mid 20s, dark brown skin, curly black hair, red waterproof jacket. All wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "crew_b": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of two ocean researchers, full body, plain grey background, soft even light. Left: woman, early 30s, brown skin, short black hair, thin-framed glasses, green waterproof jacket. Right: man, mid 50s, white moustache, deeply weathered face, orange waterproof jacket. Both wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "beast": dict(subject="object", ratio="2752:1536", prompt="Photorealistic live-action film still, full body, night, heavy rain, black volcanic beach. " + BEAST[0].upper() + BEAST[1:] + ". Lit by its own green glow and a red flare, practical creature-effects realism, wet translucent skin, visible pores, anamorphic lens, no blood, no text."),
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

# ---- One continuous fight: beach, then boat, then waterline. Always left to right. ----
# Round 1: it attacks
shot("1a", 0, 3, "lantern", ["crew_a", "crew_b"],
     "Wide view from behind five researchers standing frozen on a grey beach among crates and amber lanterns, all facing a black jungle treeline on the left. Jackets from left to right: orange, green, red, navy, yellow. The treeline is completely dark.",
     "Slow push in past their shoulders. Nobody moves. High among the black trees, a cold green light pulses once behind the bars of a huge ribcage, like a slow heartbeat, then two enormous pale eyes open far above it. What looked like bare branches is its crown, and it tilts.",
     "Exactly five people; eyes far above head height; crown reads as branches at first.", ("The woman in yellow, very quietly,", "Nobody move."))
shot("1b", 3, 5, "dark", ["beast"],
     "Low view of a black jungle treeline with wet leaves lit by lanterns. A cold green glow pulses deep between the trunks, with a crown of black coral branches just visible above it.",
     "Explosive. The giant coral-crowned creature bursts out of the trees, snapping trunks, at full speed and charges straight over the camera, leaves and wet sand flying. The camera is knocked backward. Heavy motion blur.")
shot("1c", 5, 7, "lantern", ["beast", "crew_a"],
     f"Low handheld view of a canvas camp tent hung with glowing lanterns. {BEAST} is in mid-charge at its left side, one long arm raised.",
     "The creature tears straight through the tent from left to right. Canvas, poles and lanterns fly across frame as people in red, navy and yellow jackets dive out of its path.")
shot("1d", 7, 10, "lantern", ["crew_b", "beast"],
     f"Side view on the beach. {WES}, furious and unafraid, swings a long steel boathook with both hands from the right. {BEAST} towers over him on the left, claws spread.",
     "He roars and slams the boathook into the creature's shoulder with full bodyweight. It staggers sideways, sand spraying. He steps forward and swings again. Handheld, fast, brutal weight.",
     "The hit has real impact; no blood.", ("The man, shouting,", "Come on, then!"))
shot("1e", 10, 12, "lantern", ["beast"],
     f"Close view of {BEAST}, its five-fingered clawed hand clamped around the steel shaft of a boathook, stopped dead in mid-swing.",
     "The creature holds the boathook perfectly still, then bends the steel shaft in one hand until it snaps. Its head turns slowly toward the camera.")
shot("1f", 12, 14, "dark", ["crew_b"],
     f"Near silhouettes against one last lantern: {WES} holds half a broken steel pole, facing a tall thin shadow on the left.",
     "A long pale arm sweeps out of the dark and drags the man backward out of frame to the left in an instant. The lantern goes out. Silhouettes only, nothing graphic.",
     "No visible injury.")
# Round 2: they fight back with fire
shot("2a", 14, 16, "dark", ["crew_b"],
     f"Medium view, low angle: {PRIYA} on one knee in wet sand, aiming an orange flare gun with both hands toward the left, breathing hard.",
     "She steadies the flare gun and fires. A blinding red flash lights her face and the rain, and the recoil kicks her arms up.")
shot("2b", 16, 19, "dark", ["beast"],
     f"Low angle, lit entirely by harsh burning red flare light and drifting smoke: {BEAST} rears up to its full twelve feet, arms spread, head turned aside from the light.",
     "A burning red flare strikes its chest and showers sparks. It recoils, then its head snaps back to camera. Green light floods up its throat and seawater pours between glass fangs as its jaw drops unnaturally low, to its collarbone, and it screams. Fast push in.",
     "HERO SHOT. First clear look: face matches reference, brass ring visible, five fingers, no blood.")
shot("2c", 19, 21, "fire", ["crew_a"],
     f"Side view: {ELI} hurls a red fuel can with both hands toward the left. A burning flare lies on the sand near where it will land.",
     "The can bursts on the burning flare and a wall of fire rips across the beach from front to back. He throws up an arm against the heat and stumbles back.")
shot("2d", 21, 24, "fire", ["beast"],
     "A tall wall of roaring orange fire across a dark beach, seen from the front, heat haze and sparks. A huge thin shadow with a branching crown stands motionless behind the flames, green light pulsing in its chest.",
     f"A beat of stillness. Then {BEAST} leaps straight through the wall of fire toward the camera, trailing flame and steam, and lands on all fours with enormous weight. Slow motion as it breaks through, full speed on landing.")
shot("2e", 24, 26, "fire", ["crew_b"],
     f"{PRIYA}, firelit, has just thrown an orange flare gun to the right, arm still outstretched. A tall clawed shadow is falling across her from the left.",
     "The flare gun spins away to the right. The shadow swallows her completely and the frame goes dark. She is never touched on screen.",
     "Shadow only.", ("The woman, shouting,", "Ines!"))
# Round 3: the boat
shot("3a", 26, 28, "fire", ["crew_a"],
     "Low side-tracking view at ankle height: three pairs of work boots sprinting left to right through wet sand, hems of navy, red and yellow jackets at the top of frame, fire behind.",
     "Very fast low tracking shot racing alongside. A hand in a yellow sleeve snatches an orange flare gun off the sand without slowing.",
     "Movement is left to right.")
shot("3b", 28, 31, "fire", ["crew_a", "beast"],
     f"Long-lens view of {ELI}, {TOMAS} and {INES} sprinting toward camera along a wet beach. Behind them, huge and close, {BEAST} gallops on all fours, skin smoking. Fire behind it.",
     "The camera races backward ahead of them. The creature gallops with a heavy lurching stride, swiping at them, smashing crates aside, closing to arm's length.",
     "Real weight; it is gaining.")
shot("3c", 31, 34, "fire", ["crew_a", "beast", "crane_boat"],
     f"Side view of the deck of the research boat. {TOMAS} on the right hauls a lever on a small deck crane. A heavy steel crate hangs from its cable. On the left {BEAST} is leaping from the beach toward the deck, claws out.",
     "He yanks the lever. The steel crate swings across the deck and smashes into the creature in mid-air, hammering it sideways into the cabin wall. The whole boat rocks and glass bursts.",
     "The crate connects; the boat reacts to the weight.")
shot("3d", 34, 37, "fire", ["crew_a", "beast"],
     f"Tight handheld view on a tilting boat deck in rain. {INES} is on her back against the rail on the right, holding a steel cable hook. {BEAST} crouches over her, its face close to hers, seawater dripping. The corroded brass ring in its neck is inches from the hook.",
     "It snaps at her and she wrenches aside. She lunges up and slams the cable hook through the brass ring in its neck. It locks with a jolt and the creature freezes.",
     "Hook goes through the brass ring.")
shot("3e", 37, 39, "fire", ["crew_a", "beast"],
     f"Close view: black hooked claws catching the LEFT yellow jacket sleeve of {INES}. Her face behind, teeth gritted.",
     "Extreme slow motion. The claws rake across her left forearm and tear the yellow sleeve open as she twists free. No blood.",
     "LEFT forearm; no blood.")
shot("3f", 39, 42, "fire", ["crew_a", "beast", "crane_boat"],
     f"Wide view along the boat deck. {TOMAS} at the winch controls on the right. A steel cable runs taut from the crane to the brass ring in the neck of {BEAST}, which is lunging to the right at full stretch.",
     "The winch screams and the cable snaps tight. The creature is ripped off its feet and dragged backward across the deck to the left, claws gouging the planks, thrashing.",
     "Dragged to the left by the ring.", ("The bearded man, shouting,", "Jump!"))
shot("3g", 42, 45, "fire", ["crew_a"],
     f"Side view at the stern: {INES} in mid-leap off the right side of the boat, twisted back toward the left, aiming an orange flare gun behind her. {ELI} and {TOMAS} are already falling toward the water below.",
     "Slow motion. In mid-air she fires. A red flare streaks back to the left across the deck toward leaking fuel drums as she falls toward the sea.")
shot("3h", 45, 48, "fire", ["crane_boat", "beast"],
     f"Wide view from the water of the research boat at night, dark against a black island. {BEAST} is chained by its neck to the deck crane, straining. A red flare lands beside fuel drums.",
     "Locked wide shot. The boat explodes. A fireball swallows the deck and the creature, the shockwave races over the water toward the camera, and burning wreckage rains down.")
# The turn
shot("4a", 48, 50, "fire", ["crew_a"],
     "Underwater, looking up from below. Three people in red, navy and yellow jackets hang in clouds of bubbles under a ceiling of orange fire. Below them is total blackness.",
     "Sudden calm. They drift, stunned, then kick for the surface as burning debris hisses into the water around them.")
shot("4b", 50, 53, "fire", ["crew_a", "sub"],
     f"{INES}, {TOMAS} and {ELI} crouch soaked and gasping on top of {SUB}, looking left past the camera. Her LEFT sleeve is torn with three thin scratch marks. Firelight on their faces.",
     "Slow push in. They start to smile, thinking they have won. Then all three smiles die as they see something.",
     "Three marks, left forearm.", ("The young man, whispering,", "No. No way."))
shot("4c", 53, 57, "fire", ["beast"],
     f"Long lens across black water. {BEAST} strides upright out of a wall of burning wreckage onto the wet edge of the beach, a snapped steel cable trailing from the brass ring in its neck, skin smoking. A small wave slides toward its claws.",
     "It walks out of the fire toward the camera, unstoppable. Then a small wave touches its claws and it flinches, the green light in its chest flickers and dims, and it scrambles backward like a frightened animal, staring at the water.",
     "HERO SHOT. The change from unstoppable to terrified must be clear.")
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
