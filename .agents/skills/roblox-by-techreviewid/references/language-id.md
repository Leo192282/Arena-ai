# Telling the story in Indonesian (`id`)

Read this before stages 1, 2 and 3 when the video's language is Indonesian. The style analysis in
`references/title-script-style.md` was measured on **English** samples. Everything about *structure* carries over: the
12 parts, plants and pay-offs, the reframe, the callback joke, the deadpan kid narrator. What changes is the wording, a
few numbers and how the script is checked.

Contents: 1 What the tools do · 2 Numbers · 3 Titles · 4 The 12 parts in Indonesian · 5 Narrator voice and spelling ·
6 Checking · 7 Recording and alignment · 8 Captions

## 1. What the tools do in Indonesian
The language is read from `projects/<name>/project.json` (`{"language": "id"}`), so the commands do not change. `--language id`
on any script overrides it for one run.

| Tool | In Indonesian |
|---|---|
| `align.py` | tells Whisper the speech is Indonesian; default model `small`. If it reports that more than 5 % of the words were not heard and the narration is clear, run again with `--model medium` |
| `script_check.py` | looks for `Di dunia ini,` · `Begini,` · `Lalu / Sampai / Suatu malam …` · `Sekarang …`; the word range follows the pace in section 2 |
| `voice_check.py` | judges the pace against the Indonesian target, which is an **estimate** (section 2) |
| `qa_score.py score` | compares the narration with the Indonesian pace instead of the English target video's |
| captions, sets, camera, sound | unchanged |

## 2. Numbers (estimates: not measured on Indonesian samples)
The duration is what stays the same: a world story is about 2 minutes (118 to 139 s of speech), a time-travel comedy about 75 s.
The number of words that fits in that time is lower in Indonesian, because its words are longer (mem-, ber-, -kan, -nya).

| | English (measured) | Indonesian (estimate) |
|---|---|---|
| Pace including pauses | 188 words/min | about 130 words/min (accepted 100 to 165) |
| World story | 370 to 435 words | about 256 to 301 words |
| Time-travel comedy | 225 to 246 words | about 156 to 171 words |
| Sentences | 49 to 68 | the same: one sentence is one shot |
| Median sentence | 5 to 7 words | 4 to 7 (no articles, no "is") |
| Pauses | median 0.36 s | the same |

The 130 figure assumes the same syllables per second as the English target. **Calibrate it after the first Indonesian
recording**: `voice_check.py` prints the pace it measured. Put that number in `wpm` (and about ±20 % in `wpm_ok`) for `id` in
`scripts/langs.py`; for a single run pass `--wpm N` to `script_check.py`. Tell the user that the first Indonesian video is
the one that sets these numbers.

## 3. Titles
Same shapes as the English ones, with the same rules: 3 to 6 words, every word capitalised, **one emoji at the end**, a plain
fact or a warning, never "aku", never a question, never a hint of the twist. Indonesian words are longer, so up to about 40
characters is fine. The examples below show the **format only**; never offer them as titles.

| Shape | Pattern | Format example |
|---|---|---|
| The law as a fact | subject + verb + object | `Lonceng Berbunyi Sendiri 🔔` |
| A warning | `Jangan` + verb + thing, or `X dan Y Tak Boleh Bertemu` | `Jangan Bangunkan Bayangan 🌑` |
| A place and a time | time word + place | `Pasar Tengah Malam 🕯️` |
| Time-travel comedy | `AKU` + what happened + where, ALL CAPS, ends with `...` | `AKU TERBANGUN DI ...` |

Section 8 of the style page (worlds, names, powers already taken) applies to Indonesian titles too, **including a
translation of a sample's world**.

## 4. The 12 parts in Indonesian
| # | Part | English house phrase | Indonesian |
|---|---|---|---|
| 1 | Premise | In this world, … | Di dunia ini, … |
| 2 | How it works | You see, … | Begini, … (or Jadi, … / Nah, …) |
| 3 | Rule | And there's only one rule. | Dan cuma ada satu aturan. |
| 4 | Odd detail | But here's the weird part. | Tapi ini bagian anehnya. |
| 5 | Narrator | My name is … / And me, … | Namaku … / Dan aku, … |
| 6 | Cost | He calls me X. Now everyone calls me X. | Dia memanggilku X. Sekarang semua orang memanggilku X. |
| 7 | Keepsake | Grandma always says one thing. | Nenek selalu bilang satu hal. |
| 8 | Turn | Then came … / Until … / Then one night … | Lalu datanglah … / Sampai … / Lalu suatu malam … |
| 9 | Everyone fails | A did X. It failed. | A mencoba X. Gagal. |
| 10 | Reframe | That's when I understood. | Saat itulah aku mengerti. |
| 11 | The act | Crack! · Up, up, up. | Krak! · Brak! · Dor! · Byur! · Naik, naik, naik. |
| 12 | Coda | Now … / Nobody called me X again. | Sekarang … / Tidak ada yang memanggilku X lagi. |

## 5. Narrator voice and spelling
- **Register.** A kid telling a friend: `aku` / `kamu`, plain everyday Indonesian, no heavy slang (it dates fast), no stiff
  `saya … tidak` unless stiffness is the joke. Pick one register for the whole script. Particles (`sih`, `deh`, `kok`) at most
  once or twice, on the deadpan lines.
- **No tenses.** The English shift (present for the world, past for the event, present for the coda) is carried by time
  words: `setiap`, `biasanya`, `sekarang` for the world; `lalu`, `waktu itu`, `malam itu`, `tadi` for the event; `Sekarang` for the
  coda. Do not put `sudah` or `telah` on every verb.
- **Short words.** Base verbs and short affixes. A long `mem-…-kan` chain is a sign to split the sentence.
- **Write the script as it will be spoken.** The aligner matches the script's words to what it hears, and the captions show what is
  written. If the narrator says `nggak`, write `nggak`. Write numbers as words, as spoken: `seratus` and `seribu` are one word,
  `tiga ratus` is two, and a digit string would not match. Reduplication (`anak-anak`) is one word.
- **Names** of one or two syllables (Bima, Tomi, Ana, Pipit, Dito, Sari). Not the names on the style page's list.
  List every name in `story.json` under `"names"` so the captions capitalise it.
- Everything else (family as the emotional anchor, nobody punished, round big numbers, every plant paid off, a callback joke last)
  is the same as in the style page.

## 6. Checking
`script_check.py` checks the numbers and the 12-part structure in Indonesian. **It cannot check for copying**: its fingerprints are
of the English samples, so a translated copy of a sample would pass. So, by hand:
1. compare the world, the power or trait, the disaster, the reframe and the names with section 8 of the style page and with
   the premises in `lab/scores.csv`;
2. say in your report to the user that this check was done by reading, not by the tool.

## 7. Recording and alignment
- Whisper hears clear Indonesian well, but not as well as English: expect a few words to be reported as not heard. They get
  interpolated times; check the captions on those words in the storyboard. Names from another language (Halloween) and
  numbers are the usual ones.
- Voice description for a text-to-speech service: `references/voice.md`, last section.
- `tighten_pauses.py` works as it does for English.

## 8. Captions
Unchanged: lowercase, no punctuation except apostrophes and hyphens, capitals only for the names in `"names"`. `aku` stays
lowercase. `soundWords` may be Indonesian (`BRAK`) or English (`WHOOSH`).
