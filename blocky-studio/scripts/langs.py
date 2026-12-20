"""Language settings shared by the studio's scripts: the one place to add a language or to calibrate one.

A video is told in one language ("en" or "id"). The choice is made at the start of the video and saved as
{"language": "id"} in projects/<name>/project.json; lab/config.json holds the studio's default language.
Every script finds the language itself with resolve(): an explicit value wins (the --language option, or the "language"
that align.py wrote into the words.json a script reads), then a project.json next to the files the script was given
(or projects/<name>/ for a file under out/), then lab/config.json, then "en".

"measured": True means the numbers come from the user's sample videos (English).
"measured": False means they are an estimate. Calibrate them after the first recording in that language:
voice_check.py prints the pace it measured; put that number in "wpm" and a range around it in "wpm_ok" here
(script_check.py takes --wpm for a single run).

Adding a language: copy the "id" entry, translate the patterns (they are matched against lower-case text), and write
references/language-<code>.md (see references/extending.md, "Adding a language").
"""
import json, os, re

STUDIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # the folder that holds lab/, projects/ and scripts/

LANGS = {
    "en": {
        "name": "English", "whisper": "en", "whisper_model": "small",
        "measured": True,
        "wpm": 188, "wpm_ok": (160, 215),            # words per minute including pauses (the target video's pace)
        # script_check.py: the shape of a world story, as patterns on lower-case text
        "and": "and",                                 # the word that starts the "And ..." sentences
        "opens_detect": r"in this world", "opens": r"in this world,", "opens_label": "In this world,",
        "you_see": r"you see,", "you_see_label": "You see,",
        "turn": r"(then|until|this|so the next|at (sunrise|noon|dawn|midnight|sunset)|one (day|night|morning))\b",
        "turn_not": ("then there",),
        "turn_hint": "start the big event with Then / Until / This <day> / At sunrise",
        "intro": r"\b(my name is|and me,|gave me|my \w+ is|i always|i'm|i am)",
        "coda": r"(and )?now\b|and every|he still|she still", "coda_label": "Now ...",
        "nickname": r"nobody called me .{1,20} again|everyone calls me|calls? me|called me",
        "tt_open": r"i ", "tt_label": "opens with 'I' + past tense",
        "accident": r"\b(accidentally|somehow|immediately|naturally|suddenly)\b",
        "ranges": {},                                 # no overrides: script_check.py's built-in ranges are the English ones
    },
    "id": {
        "name": "Indonesian (Bahasa Indonesia)", "whisper": "id", "whisper_model": "small",
        "measured": False,                            # ESTIMATE: Indonesian words are longer, so fewer fit in a minute. Calibrate.
        "wpm": 130, "wpm_ok": (100, 165),
        "and": "dan",
        "opens_detect": r"di dunia ini", "opens": r"di dunia ini\b", "opens_label": "Di dunia ini,",
        "you_see": r"(begini|jadi|gini|nah|kamu tahu|kau tahu)\b", "you_see_label": "Begini,",
        "turn": r"(lalu|kemudian|sampai|hingga|akhirnya|tiba-tiba|suatu (hari|malam|pagi|sore)|pada suatu|pada (hari|malam|pagi|sore)|(hari|malam|pagi|sore) itu|saat (fajar|siang|tengah malam|senja)|ketika (fajar|siang|tengah malam|senja))\b",
        "turn_not": ("lalu ada", "kemudian ada"),
        "turn_hint": "start the big event with Lalu / Sampai / Suatu malam / Pada hari itu / Saat fajar",
        "intro": r"\b(namaku|nama saya|dan aku\b|memberiku|memberi saya|aku selalu|aku adalah|aku ini|aku cuma|aku hanya|\w+ku adalah|\w+ku cuma)",
        "coda": r"(dan )?(sekarang|kini)\b|dan (setiap|tiap)|dia masih|ia masih|(dan )?sampai (sekarang|kini)", "coda_label": "Sekarang ...",
        "nickname": r"(tidak|tak|nggak|enggak) ada yang memanggilku .{1,20} lagi|semua (orang )?memanggilku|memanggilku|dipanggil|menjuluki",
        "tt_open": r"(aku|saya) ", "tt_label": "opens with 'Aku' + what happened",
        "accident": r"\b(tidak sengaja|entah bagaimana|langsung|tentu saja|tiba-tiba|kebetulan)\b",
        # no articles and no "is": sentences run a little shorter than English ones. Estimates, not measured.
        "ranges": {"world": {"median sentence": (4, 7), "longest sentence": (14, 25), "sentences of 4 words or fewer %": (22, 45)}},
    },
}


def _read_json(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def _project_file(hint):
    """the project.json that belongs to a file or folder, or None"""
    p = os.path.abspath(hint)
    d = p if os.path.isdir(p) else os.path.dirname(p)
    for _ in range(2):                  # the folder itself, then its parent (projects/<name>/audio -> projects/<name>)
        f = os.path.join(d, "project.json")
        if os.path.isfile(f):
            return f
        d = os.path.dirname(d)
    stem = re.sub(r"\.[A-Za-z0-9]+$", "", os.path.basename(p.rstrip("/\\")))      # out/<name>.mp4, out/<name>_qa -> projects/<name>
    stem = re.sub(r"(_qa|_board|_check|_storyboard|_sfx|_cast|_faces)$", "", stem)
    f = os.path.join(STUDIO, "projects", stem, "project.json")
    return f if os.path.isfile(f) else None


def resolve(explicit=None, *hints):
    """the language code for this run (see the top of this file for the order of the search)"""
    code = explicit
    if not code:
        for h in hints:
            if not h:
                continue
            f = _project_file(h)
            j = _read_json(f) if f else None
            if isinstance(j, dict) and j.get("language"):
                code = j["language"]
                break
    if not code:
        j = _read_json(os.path.join(STUDIO, "lab", "config.json"))
        code = (j or {}).get("language") or "en"
    code = str(code).strip().lower()
    if code not in LANGS:
        raise SystemExit(f"unknown language '{code}'. Known: {', '.join(LANGS)}")
    return code
