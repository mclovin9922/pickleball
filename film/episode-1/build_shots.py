"""Writes shots.json: Episode 1 as 24 separate shots, timed to the series bible.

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
BEAST = ("the creature: a starved 9-foot humanoid with wet translucent grey-white skin, long hairless skull, "
         "huge milky eyes, black hooked claws on five-fingered hands, a corroded brass diving-helmet ring "
         "embedded in its neck")
SUB = "the compact scuffed white submersible with a round front window and yellow top hatch and ladder rungs"
BOAT = "a small white research boat"

refs = {
    "crew_a": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of three ocean researchers, full body, plain grey background, soft even light. Left: woman, mid 30s, dark braided hair, sharp features, yellow waterproof jacket. Centre: heavy-set man, late 40s, short grey beard, navy waterproof jacket. Right: man, mid 20s, dark brown skin, curly black hair, red waterproof jacket. All wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "crew_b": dict(subject="human", ratio="2752:1536", prompt="Photorealistic lineup of two ocean researchers, full body, plain grey background, soft even light. Left: woman, early 30s, brown skin, short black hair, thin-framed glasses, green waterproof jacket. Right: man, mid 50s, white moustache, deeply weathered face, orange waterproof jacket. Both wear dark work trousers and boots, damp and weathered. Realistic skin texture, natural expressions, 50mm lens, no logos, no text."),
    "beast": dict(subject="object", ratio="2752:1536", prompt="Photorealistic full-body creature reference, plain dark grey background, soft overhead studio light. Emaciated 9-foot humanoid predator crouched on all fours, forelimbs far longer than hind legs, protruding ribs and spine. Wet, translucent grey-white skin like a drowned body, blue veins beneath, patches of salt crust and barnacles on the shoulders and back. Torn fin membranes along the spine, ragged gill slits between the ribs. Long hairless skull, jaw unhinged down to the collarbone, rows of transparent needle teeth, seawater dripping from the mouth. Huge milky eyes with green reflective shine. Five-fingered, human-like hands with torn webbing and black hooked claws. A corroded green-brass diving helmet ring embedded in the neck, skin grown over its edges. Practical creature-effects realism, visible pores, wet highlights, 50mm lens, sharp focus."),
    "sub": dict(subject="object", ratio="2752:1536", prompt="Photorealistic deep-sea research submersible floating at the surface, three-quarter view. Compact, scuffed white hull, large round acrylic front window, yellow top hatch with ladder rungs, two folded robotic arms, four floodlights. A cylindrical steel habitat pod and tubular braces strapped beneath. Realistic wear, rust streaks, no logos, no text."),
}

shots = []
def shot(id, start, end, light, refs_, still, motion, check="", say=None):
    s = dict(id=id, start=start, end=end, generate_seconds=max(3, end - start + 1), refs=refs_,
             still_prompt=still + " " + LOOK.format(light=L[light]),
             video_prompt=motion + (f' {say[0]} says: "{say[1]}"' if say else " No dialogue.") + " " + MOVE)
    if check: s["check"] = check
    if say: s["dialogue"] = dict(who=say[0], line=say[1])
    shots.append(s)

# 1 Arrival
shot("1a", 0, 4, "dusk", ["sub"],
     f"High aerial of a remote black volcanic island. Dense dark jungle on the left, narrow grey beach in the centre with a tiny cluster of amber lanterns, sea on the right. {BOAT} is moored near shore; well beyond it, about 40 metres farther out, floats {SUB}, tiny, over water that changes in a hard line from green to black. Heavy cloud.",
     "Slow aerial push toward the island, drifting right from the lantern-lit beach past the moored boat to the white submersible floating over black water. Waves roll gently.",
     "Submersible clearly farther out than the boat; water changes from green to black.")
shot("1b", 4, 7, "dusk", ["crew_a", "crew_b"],
     f"Waist-height handheld view on a grey beach beside a canvas tent and equipment crates. {WES} stands with arms spread wide, miming the size of a huge fish. {ELI} beside him is laughing. {PRIYA} shakes her head, smiling. Exactly three people.",
     "Handheld camera moves between them. The older man in orange finishes miming a huge fish, the young man in red laughs, the woman in green shakes her head and smiles. Canvas flaps in the wind.",
     "Exactly three people, correct jackets.")
shot("1c", 7, 10, "dusk", ["crew_a"],
     f"{INES} stands apart at the water's edge in medium shot, facing right toward the sea, with a faint smile. Far behind her, out of focus on the left, are amber lanterns and {TOMAS} checking a mooring rope.",
     "Slow push in toward the woman in yellow as she stares at the black water and her smile fades. An older man's voice is heard off screen behind her. She does not speak.",
     "Her lips stay closed.", ("The off-screen older man", "Tomorrow, we make history."))
# 2 The quiet
shot("2a", 10, 12, "lantern", ["sub"],
     f"Camera exactly at the waterline beside {SUB}. A steel cylindrical pod with a dark round window is strapped beneath the hull, half visible under the surface.",
     "Locked camera at the waterline. Small black waves slap the hull and wash over the lens. The pod's round window stays black.")
shot("2b", 12, 15, "lantern", ["crew_b"],
     f"Inside a canvas tent lit by one lantern, {PRIYA} crouches at a battered field radio, one hand on the dial, looking down at it.",
     "Close on her hand turning the radio dial, tilting up to her face. She frowns, goes completely still, and slowly lifts her head to listen.")
shot("2c", 15, 20, "dark", ["crew_b"],
     f"Over-the-shoulder view from behind {PRIYA}, holding a flashlight toward a dense black jungle treeline. The beam lights wet leaves and drifting rain. Deep darkness between the trees. No creature visible.",
     "Very slow push in past her shoulder. Her flashlight beam sweeps across the black treeline, passes a dark gap, stops, and slowly returns. In the gap two huge eyes reflect bright green, nine feet above the ground, unblinking. They tilt slightly. No body and no face can be seen.",
     "Eyes only, far higher than a person's.", ("The woman, whispering,", "Wes?"))
# 3 The attack
shot("3a", 20, 22, "dark", ["beast"],
     "First-person view of a flashlight beam on a black jungle treeline. Two bright green eye reflections, low to the ground now, between wet leaves.",
     "The green eyes rush forward. A huge pale shape bursts out of the leaves straight at the camera, which whips backward and loses its balance. Heavy motion blur; the creature is never clearly seen.")
shot("3b", 22, 24, "lantern", [],
     "Low handheld view across wet sand of a canvas camp tent with three glowing amber lanterns hanging from it. Black jungle behind on the left.",
     "Violent low handheld shot. Something huge tears through the tent from left to right and it collapses. Lanterns fall and go out one by one until it is almost dark.")
shot("3c", 24, 26, "dark", ["crew_a", "crew_b"],
     f"Side view, near silhouettes against one last lantern: {WES} has both hands on the shoulder of {INES}, pushing her clear. Darkness on the left.",
     "The man in orange shoves the woman in yellow out of frame to the right. A long pale arm reaches from the darkness on the left, closes around him and pulls him backward out of sight. Silhouettes only, nothing graphic.",
     "No visible injury.", ("The man", "Run!"))
shot("3d", 26, 30, "dark", ["beast"],
     "Ground-level view on wet grey sand. A dropped flashlight in the foreground, blurred by its spin, throws a hard beam across torn canvas, a broken lantern and one set of pale five-fingered claws. The rest is black.",
     f"Ground level. The flashlight spins on the sand, its beam sweeping over canvas and pale claws, then stops on the face of {BEAST}. Seawater pours between transparent needle teeth. Fast push in as its jaw drops unnaturally low, to its collarbone, and it screams at the camera.",
     "HERO SHOT. Face matches the beast reference; five fingers; no blood.")
# 4 The run
shot("4a", 30, 32, "dark", ["crew_a"],
     "Low side-tracking view at ankle height: three pairs of work boots sprinting left to right through wet sand, hems of navy, red and yellow jackets at the top of frame.",
     "Very fast low tracking shot racing alongside the boots, left to right. Wet sand sprays at the lens.",
     "Movement is left to right.")
shot("4b", 32, 35, "dark", ["crew_a", "beast"],
     f"Long-lens view of three terrified people sprinting toward camera along a wet beach: {ELI}, {TOMAS} and {INES}. Behind them, compressed by the lens, {BEAST} gallops on all fours. Jungle on the left, sea on the right.",
     "The camera moves backward ahead of them as they sprint toward it. Behind them the creature gallops with a heavy lurching stride, throwing sand and closing quickly.",
     "The creature has real weight and is gaining.")
shot("4c", 35, 38, "dark", ["crew_a", "beast"],
     f"Side view of the deck of {BOAT}. On the far right {INES} is leaping off the edge toward the sea. Behind her on the left, a long pale arm with black hooked claws reaches for her left forearm.",
     "Extreme slow motion. The woman in yellow leaps off the deck to the right as black claws catch and tear her left jacket sleeve. She falls clear toward the water. No blood.",
     "LEFT forearm; sleeve tears; no blood.")
shot("4d", 38, 40, "dark", ["beast"],
     f"Wide view from the water of {BOAT}, dark against a black island. {BEAST} is in mid-leap onto the deck, about to hit the cabin. One lamp glows in the cabin window.",
     "Locked wide shot. The creature smashes through the boat's cabin. The hull splits, wood and glass burst outward, and spilled fuel ignites in a bloom of orange flame.")
# 5 The swim
shot("5a", 40, 42, "fire", ["crew_a"],
     "Underwater, looking up from below. Three people in red, navy and yellow jackets have just plunged in, surrounded by bubbles. The rippling surface above is beginning to glow orange.",
     "Underwater looking up. Orange firelight blooms across the surface as the three kick upward through clouds of bubbles.")
shot("5b", 42, 44, "fire", ["crew_a", "sub"],
     f"Camera half submerged. Above water, {ELI}, {TOMAS} and {INES} swim to the right toward {SUB}. A burning research boat is behind them on the left. Below the waterline their legs hang over total blackness. Water drops on the lens.",
     "Half-submerged camera, waves slapping the lens. The three struggle through the water to the right toward the submersible while the boat burns behind them.")
shot("5c", 44, 46, "fire", [],
     "Directly overhead, looking straight down through dark clear water. Three tiny swimmers in red, navy and yellow move right, just reaching a hard edge where pale seabed drops into absolute black.",
     "Locked overhead shot. The three tiny swimmers cross the hard line from pale seabed to pure black. Orange firelight flickers from the left.")
shot("5d", 46, 48, "fire", ["crew_a"],
     f"Water-level close view: {ELI} struggles to keep his face above the waves, choking. {TOMAS} has turned back and is reaching for his collar.",
     "Handheld at water level. The bearded man grabs the young man's collar and hauls him along to the right.",
     "", ("The bearded man, gasping,", "I've got you. Kick!"))
shot("5e", 48, 50, "fire", [],
     "Underwater from far below, looking up at three small swimmer silhouettes against a faint orange surface. Everything beneath them is black. Nothing else is visible.",
     "Almost still. Far below the swimmers, a vast shape slightly darker than the water slides slowly across the frame, barely perceptible. The swimmers do not notice.",
     "If you can tell what the shape is, it is too visible.")
# 6 The waterline
shot("6a", 50, 52, "fire", ["crew_a", "sub"],
     f"Close handheld on the side of {SUB}. {INES}, soaked, her LEFT jacket sleeve torn with three thin scratch marks on the forearm, grips the yellow ladder rungs and reaches back down for {ELI} in the water.",
     "Handheld. She hauls herself up the rungs and drags the coughing young man in red up after her. Water streams off everything.",
     "Three marks, left forearm.")
shot("6b", 52, 54, "fire", ["crew_a"],
     f"{INES}, {TOMAS} and {ELI} crouch soaked and shivering on a white hull, all turned to look left past the camera, braced and terrified. Firelight on their wet faces.",
     "Slow push in on their faces as terror slowly becomes confusion. Firelight flickers.",
     "", ("The young man", "Why did it stop?"))
shot("6c", 54, 57, "fire", ["beast"],
     f"Long lens across black water toward a narrow beach. {BEAST} stands upright and hunched at the very edge of the sea, lit orange by fire, leaning back. A small wave slides toward its claws. Black jungle and smoke behind.",
     "Very slow push in. The small wave slides up and touches its claws. It flinches, trembles, and pulls its foot back like a frightened animal, body leaning away from the water.",
     "HERO SHOT. Frightened, not angry.")
shot("6d", 57, 58, "fire", ["beast"],
     f"Extreme close-up of the upper face of {BEAST}. Its milky eyes are wide with fear, looking down and past the camera. Firelight glints on wet skin. Its mouth is closed.",
     "The creature slowly backs away, eyes fixed in terror on something below and beyond the camera. Very little movement.")
shot("6e", 58, 60, "dark", ["sub"],
     f"High overhead view straight down: {SUB} alone and tiny in the middle of flat black water, three small figures on top. Faint orange firelight at the left edge of frame.",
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
