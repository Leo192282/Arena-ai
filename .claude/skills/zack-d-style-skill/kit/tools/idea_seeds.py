#!/usr/bin/env python3
"""Fresh topic seeds for the 10 video ideas (Zack D Style skill).

Run:   python3 <skill folder>/kit/tools/idea_seeds.py
Prints 10 random topic seeds (each from a different category) plus a title pattern for each.
The seeds are only starting points: Claude turns each into a Zack D style title and hook.

Why this exists: a chat has no memory of earlier chats, so every run draws from a large pool with a
fresh random draw, and (where the computer keeps files between runs, e.g. Claude Code) remembers the
seeds already shown in ~/.zack-d-style-history.json so they are not shown again until
the whole pool has been used.

Options:  --count N   (default 10)      --reset   (forget the history)      --no-save   (do not record)
"""
import json, os, random, sys

POOL = {
 "injuries and healing": [
  "stitches closing a deep cut", "a splinter working its way out", "a blister filling with fluid", "a scab forming",
  "a bruise changing colour", "a paper cut that stings so much", "a sprained ankle swelling up", "a broken bone knitting back together",
  "a bee sting under the skin", "a nosebleed starting and stopping", "a burn blistering", "a pulled muscle",
  "a black fingernail after a hammer hit", "a scar forming", "a cast keeping a bone still", "a tetanus shot",
  "a dislocated shoulder popping back", "a cut that stops bleeding by itself", "a wart growing", "an ingrown toenail",
  "a bandage peeling off hair", "a jammed finger", "a skinned knee healing", "glue closing a small wound"],
 "skin and hair": [
  "goosebumps", "a pimple forming", "a sunburn peeling", "wrinkly fingers in the bath", "a fingerprint forming",
  "hair turning grey", "a hair growing back after shaving", "dandruff flaking", "sweat pouring out of a pore", "a tan forming",
  "a tattoo staying forever", "an ingrown hair", "dry cracked lips", "a mole appearing", "a callus on the hand",
  "stretch marks", "nails growing", "an eyelash falling out", "a freckle showing up in the sun", "a blackhead",
  "a hair standing up when you are scared", "skin shedding as dust", "an itch that you scratch", "a razor cutting a hair"],
 "eyes, ears, nose and mouth": [
  "a sneeze", "a tear rolling down", "an eyelash in your eye", "ear wax building up", "a blocked ear on a plane",
  "a runny nose in the cold", "a cavity forming in a tooth", "a tooth getting pulled", "a filling in a tooth", "braces moving teeth",
  "a loose baby tooth", "a canker sore", "a tongue tasting sour", "a bad smell reaching your nose", "a stye on the eyelid",
  "blinking", "the blind spot in your eye", "a ringing sound in the ears", "a nosebleed from dry air", "a wisdom tooth coming in",
  "a dry mouth in the morning", "a mouth full of saliva before you eat", "a sound travelling into the ear", "pink eye"],
 "bones, joints and muscles": [
  "cracking your knuckles", "a stiff neck", "a muscle cramp", "a twitching eyelid", "a leg falling asleep",
  "a funny bone hit", "a back popping when you stretch", "a muscle growing after lifting", "an ankle rolling", "a knee clicking",
  "a hiccup in the chest", "a shiver in the cold", "a yawn", "a stitch in your side when running", "a slipped disc",
  "a finger bending backwards", "a shoulder lifting a heavy bag", "a muscle sore two days later", "a bone marrow making blood", "a tendon pulling a finger",
  "a spine bending forward", "a jaw clicking", "a wrist after typing all day", "a thumb gripping a pen"],
 "inside the body": [
  "a swallowed chewing gum", "food travelling to the stomach", "a stomach growling", "a heartbeat", "blood flowing through a vein",
  "a drop of blood leaving a finger prick", "a lung filling with air", "a kidney cleaning blood", "a liver breaking down a drink", "the gut digesting a meal",
  "a swallowed seed", "water reaching the bladder", "the brain getting an ice cream headache", "a vein showing blue", "a pulse in the wrist",
  "a vaccine reaching the arm muscle", "a pill dissolving in the stomach", "an appendix hurting", "the stomach acid burning", "cells fighting a cold",
  "a fever raising the temperature", "a swallowed coin", "the spine sending a signal", "a bone inside a hand"],
 "sleep and the brain": [
  "falling asleep", "a dream starting", "the feeling of falling when you doze off", "a nightmare waking you up", "waking up before the alarm",
  "a headache building", "a brain freeze", "a memory being stored", "forgetting a name", "a yawn spreading",
  "sleepwalking", "the sleep paralysis moment", "a nap making you groggy", "jet lag", "a dizzy spin after turning round",
  "a déjà vu moment", "a caffeine buzz", "staying awake all night", "a tongue-tied moment", "a sleepy head nodding",
  "an itch you cannot find", "a ringing phone in a dream", "a snore", "counting sheep"],
 "food and drink": [
  "a McFlurry spoon", "the bubbles in a fizzy drink", "a spicy pepper burning the tongue", "ice cream melting", "popcorn popping",
  "an onion making you cry", "a boiled egg cracking", "a bread slice toasting", "a tea bag steeping", "a sour sweet",
  "salt dissolving in water", "a pizza cheese stretching", "a sugar cube dissolving", "a coffee waking you up", "a banana turning brown",
  "a cut apple turning brown", "chewing gum losing flavour", "a straw sucking a drink", "milk going sour", "a noodle soaking up water",
  "a jelly wobbling", "honey flowing slowly", "a mint feeling cold", "a lemon making your mouth water"],
 "hygiene and everyday habits": [
  "soap lifting dirt", "washing hands", "a toothbrush cleaning teeth", "shampoo foaming", "a shower making fingers wrinkle",
  "deodorant stopping sweat", "a nail clipper cutting a nail", "a razor shaving a beard", "a towel drying skin", "mouthwash burning",
  "a hand sanitiser drying fast", "ear buds cleaning ears", "a lip balm sealing lips", "sun cream blocking a burn", "a plaster sticking to skin",
  "a face mask on the skin", "dental floss between teeth", "a comb pulling hair", "a flush in a toilet", "a bubble bath",
  "toothpaste foaming", "a cotton swab in the ear", "a wet hair drying", "a clean cut with scissors"],
 "sickness and medicine": [
  "a cold starting", "a cough clearing the throat", "a vaccine working", "a painkiller stopping pain", "a numbing injection at the dentist",
  "a blood test", "a fever breaking", "a sore throat", "an allergy to pollen", "a stomach bug", "a hay fever sneeze",
  "an inhaler opening the lungs", "a plaster cast on a bone", "an X-ray seeing bones", "a thermometer reading heat", "a bandage on a cut",
  "motion sickness", "a hangover headache", "heartburn", "a cough drop", "a sneeze spreading germs", "a drip in the arm",
  "an antibiotic killing bacteria", "a blood pressure cuff squeezing"],
 "everyday objects": [
  "a zip closing", "a lock opening with a key", "a pen writing", "a lightbulb turning on", "a toaster heating",
  "a pencil eraser rubbing out", "a sticky note sticking", "a magnet holding a note", "a hinge on a door", "a bottle cap twisting off",
  "a can opener cutting a tin", "a scissor cutting paper", "a staple joining paper", "a balloon popping", "a rubber band snapping",
  "a spring bouncing back", "a battery powering a torch", "a velcro strip gripping", "a safety pin closing", "a tap dripping",
  "a clock ticking", "a spinning top staying up", "a zipper on a jacket", "a coin falling in water"],
 "how big, how long, how many": [
  "how long your blood vessels are", "how much skin you shed", "how many hairs on your head", "how many times your heart beats in a day", "how long your intestines are",
  "how many bones in a hand", "how much blood in your body", "how many breaths in a day", "how many cells in a drop of blood", "how fast a sneeze travels",
  "how strong a bone is", "how much saliva you make", "how many muscles in a smile", "how many times you blink", "how long your hair grows in a year",
  "how many steps in a lifetime", "how much a brain weighs", "how many teeth you grow", "how thick your skin is", "how long a fingernail takes to grow",
  "how many taste buds on a tongue", "how far a cough spreads", "how much water in a body", "how many bacteria on a hand"],
 "could X survive or stop Y": [
  "could ancient armor stop a bullet", "could a pillow stop a punch", "could a phone book stop a knife", "could a thick coat stop a bee sting", "could a helmet survive a drop",
  "could you survive a day without sleep", "could a glass survive a fall", "could a plate stop a hammer", "could a hand stop a closing door", "could a bone survive a car door",
  "could a wallet stop a bullet", "could an egg survive a drop", "could a bandage stop heavy bleeding", "could a seatbelt stop a crash", "could a rubber glove stop a shock",
  "could you survive a week without water", "could a coat survive a fire", "could a shield stop an arrow", "could a thick book stop a bullet", "could a door stop a kick",
  "could a skull survive a hit", "could gloves stop a blade", "could a fall from a chair break a bone", "could a pan stop a punch"],
 "what happens to you if...": [
  "what happens if you hold your breath", "what happens if you never cut your nails", "what happens if you skip a shower for a month", "what happens if you swallow a magnet",
  "what happens if you stare at the sun", "what happens if you stop blinking", "what happens if you eat too much sugar", "what happens if you never brush your teeth",
  "what happens if you drink seawater", "what happens if you sit all day", "what happens if you hold a sneeze", "what happens if you cry too long",
  "what happens if you spin in circles", "what happens if you stay in the bath too long", "what happens if you never sleep", "what happens if you only eat one food",
  "what happens when you get electrocuted a little", "what happens if you hold in a cough", "what happens if you stand up too fast", "what happens if you lift too heavy",
  "what happens if you chew ice", "what happens if you smell something awful", "what happens if you take a cold plunge", "what happens if you never drink water"],
 "weird everyday mysteries": [
  "why your voice sounds different on a recording", "why you cannot tickle yourself", "why a yawn is catchy", "why your stomach growls",
  "why we get goosebumps from a song", "why your ears pop in a lift", "why you feel cold after a hot shower", "why you see stars when you stand up",
  "why a bruise turns yellow", "why your fingers go numb", "why you sneeze in bright light", "why your nose runs when you eat spicy food",
  "why you get butterflies in your stomach", "why you cry when you laugh", "why a paper cut hurts so much", "why hot food burns your tongue",
  "why you feel dizzy after a spin", "why your eyes water when you cut an onion", "why you wake up with a stiff neck", "why your hands shake when you are nervous",
  "why you get a lump in your throat", "why you hiccup", "why your teeth feel weird on chalk", "why you flinch at a loud sound"],
 "hands, feet and grip": [
  "how a hand grips a mug", "a fingertip feeling a pin", "a thumb pressing a button", "a foot stepping on something sharp", "a hand holding a hot pan",
  "a foot cramp at night", "a ticklish foot", "a hand shaking with the cold", "a fingertip reading a surface", "a handshake that squeezes too hard",
  "a hand catching a ball", "a hand turning a key", "a finger pressed in a door", "a foot arch holding your weight", "a toe stubbed on a table",
  "a hand tying a knot", "a heel blister", "a hand holding a pen", "fingers freezing in the snow", "a hand writing for hours",
  "a thumb gripping a phone", "a palm sweating", "a foot walking on hot sand", "a hand washing in cold water"],
 "household and safety": [
  "a smoke alarm sensing smoke", "a fuse blowing", "a fire blanket putting out a fire", "a seatbelt locking", "a child lock on a bottle",
  "a bike helmet absorbing a hit", "a carbon monoxide alarm", "a lock that cannot be picked", "an airbag opening", "a fire extinguisher spraying",
  "a safety glass cracking", "a non-stick pan coating", "a stove staying hot after it is off", "a kettle switching itself off", "a plug and a socket",
  "a ladder staying up", "a knife staying sharp", "a hot water bottle keeping warm", "a smoke detector beeping", "a torch light on dark",
  "a glass bottle breaking", "a tap running hot", "a thermostat keeping a room warm", "a mirror fogging up"],
 "american kitchen and daily habits": [
  "burning the roof of your mouth on hot pizza", "drinking an iced slushie too fast", "putting aluminum foil in a microwave", "opening a shaken soda can",
  "holding a cast iron pan handle by mistake", "biting into a freezing popsicle", "chewing on ice cubes every day", "sleeping with a fan blowing on your face all night",
  "chugging an energy drink on an empty stomach", "eating super spicy hot wings", "rubbing your eyes after cutting jalapenos", "swallowing a piece of chewing gum",
  "drinking boiling hot coffee too fast", "eating a spoonful of cinnamon", "leaving a metal spoon in hot soup", "squeezing a lime in bright sunlight",
  "eating sour candy until your tongue peels", "popping a bag of microwave popcorn", "pouring water on a grease fire", "touching dry ice with bare fingers",
  "sleeping on a freezing cold leather couch", "eating raw cookie dough", "drinking cold water right after mint gum", "cracking an egg on the edge of a bowl"],
 "gym, posture and body hacks": [
  "lifting a heavy weight with a curved back", "cracking your own neck", "looking down at your phone for hours", "doing 100 pushups every day",
  "holding a plank for two minutes", "wearing tight shoes all day", "carrying a heavy backpack on one shoulder", "sleeping on your stomach every night",
  "drinking cold water right after a workout", "skipping warm-up before lifting", "sitting with a wallet in your back pocket", "running barefoot on hard ground",
  "clenching your jaw when stressed", "sleeping with two thick pillows", "doing squats with your knees caving in", "holding your breath while lifting heavy",
  "stretching a cold muscle too hard", "drinking a protein shake after a workout", "taking a cold shower after the gym", "wearing a tight belt while lifting",
  "popping a blister after a long run", "sleeping with your arm under your head", "standing locked-kneed for an hour", "hanging from a pull-up bar for a minute"],
 "phone, tech and modern habits": [
  "staring at a phone screen in the dark", "wearing earphones for six hours straight", "charging a phone under a pillow", "typing with your thumbs all day",
  "blue light hitting your eyes at midnight", "sleeping with headphones on", "scrolling on the toilet for twenty minutes", "holding a hot phone battery",
  "listening to full-volume music on earbuds", "resting a hot laptop on your lap", "blinking less while gaming", "falling asleep with a smartwatch on",
  "using a cracked phone screen with bare fingers", "touching a phone screen right after eating", "switching from bright sun to a dark room", "waking up to a loud phone alarm",
  "holding a phone between your ear and shoulder", "watching bright flashes in a dark room", "using a phone right before bed", "plugging in a wet charging cable",
  "wearing tight over-ear headphones all day", "tapping a glass screen thousands of times", "checking your phone the second you wake up", "sitting in front of an AC vent all day"],
}

PATTERNS = ["How X Works", "How X ...", "Why X ...", "The Reason X ...", "What Happens When ...",
            "How Long / Big / Many ...?", "Could X ...?"]
HISTORY = os.path.join(os.path.expanduser("~"), ".zack-d-style-history.json")


def load():
    try:
        with open(HISTORY, "r", encoding="utf-8") as f:
            return set(json.load(f).get("used", []))
    except Exception:
        return set()


def save(used):
    try:
        with open(HISTORY, "w", encoding="utf-8") as f:
            json.dump({"used": sorted(used)}, f)
        return True
    except Exception:
        return False


def main():
    args = sys.argv[1:]
    count = 10
    if "--count" in args:
        count = int(args[args.index("--count") + 1])
    if "--reset" in args:
        save(set())
        print("History cleared.")
    rng = random.SystemRandom()
    used = load()
    total = sum(len(v) for v in POOL.values())
    fresh = {c: [s for s in v if s not in used] for c, v in POOL.items()}
    if sum(len(v) for v in fresh.values()) < count * 2 or sum(1 for v in fresh.values() if v) < count:
        used = set()
        fresh = {c: list(v) for c, v in POOL.items()}
    cats = [c for c, v in fresh.items() if v]
    rng.shuffle(cats)
    picked = []
    cats = cats[:count] if len(cats) >= count else (cats * count)[:count]
    pat_count = {}
    for c in cats:
        s = rng.choice(fresh[c])
        fresh[c].remove(s)
        p = rng.choice([p for p in PATTERNS if pat_count.get(p, 0) < 3])
        pat_count[p] = pat_count.get(p, 0) + 1
        picked.append((c, s, p))
        used.add(s)
    print(f"{count} fresh topic seeds (pool of {total}, {len(used)} used so far on this computer):\n")
    for i, (c, s, p) in enumerate(picked, 1):
        print(f"{i}. [{c}] {s}   -> title pattern: {p}")
    print("\nTurn each seed into one original Zack D style title + hook. Change the pattern if it does not fit the"
          " topic (keep the mix, max three of one pattern). Do not reuse real creator titles.")
    saved = save(used) if "--no-save" not in args else False
    print("History saved." if saved else "History not saved (fine: the draw was random anyway).")


if __name__ == "__main__":
    main()
