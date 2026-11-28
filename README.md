# Bijoy ⇄ Unicode — বিজয় ↔ ইউনিকোড বাংলা কনভার্টার

A single-page, fully offline **Bijoy (SutonnyMJ) ↔ Unicode Bangla converter**.
Type in one pane, the conversion appears live in the other. No server, no
build step, no tracking — it runs entirely in the browser, so it works as-is
on GitHub Pages.

**Live demo:** `https://nafiz-xd.github.io/bangla-font-converter/`

## Features

- **Real conversion both ways** — Bijoy → Unicode and Unicode → Bijoy, with a
  real mapping engine (~370 conjuncts/letters), not a toy char swap.
- **Live preview** as you type, with a live **round-trip check** badge
  (input → output → back should equal the input).
- **Copy button** for the converted text.
- **Character + word counts** for input and output.
- **Quick-phrase chips** (আমি বাংলায় গান গাই, আমার সোনার বাংলা, ভালোবাসি…)
  that fill the input — direction-aware, so they demo correctly either way.
- **Direction-mismatch hint** — if you paste Unicode text while in Bijoy →
  Unicode mode (or vice versa), it offers to flip the direction for you.
- Bilingual EN + Bengali UI, typewriter/letterpress design, responsive.

## How the conversion works

**Bijoy → Unicode** (ported from BanglaKit `converter`'s
`mapping.toml` + `normalize.rs` + `transliterate.rs`, whose mapping is
derived from Avro):

1. Longest-match substitution (trigram → bigram → single-char).
2. Soft-hyphen la-phala resolution, reph-subjoined reorder, i-kar/e-kar
   swap (pre-kars move after their cluster), subjoiner reorder, anusvara
   reorder, e-kar recombine (`ে+া → ো`, `ে+ৗ → ৌ`), reph reorder
   (the `©` marker becomes `র্` before its cluster), isolated-mark base,
   NFC normalisation.

**Unicode → Bijoy** (Avro's approach, with a hand-written reorder that
avoids two latent bugs in upstream `rearrange_unicode_text` — an index
error on reph+consonant at end-of-string and an infinite loop on
reph+consonant+non-pre-kar):

1. Pre-compose nukta variants (`ড় ঢ় য়`), split `ো → ে+া`, `ৌ → ে+ৗ`.
2. Move each reph (`র্`) to just after its cluster, as the Bijoy `©`.
3. Move each pre-kar (`ি ে ৈ`) before its whole consonant cluster.
4. Longest-match replacement with the Avro Bijoy table, plus BanglaKit
   **bondhon** conjuncts for clusters Avro lacks.

## Tests

`node` test harness (in the dev notes, not shipped): **542 checks, 0 failures** —

- the converter repo's transliterate fixtures + `golden.tsv` pairs
  (Bijoy → Unicode),
- all 350 bondhon fixtures (Unicode → Bijoy, round-trip),
- 32 real sentences both ways (including `ক্ষ`, `জ্ঞ`, `আমার সোনার বাংলা,
  আমি তোমায় ভালোবাসি`),
- **every one of the 368 Unicode→Bijoy table entries round-trips**
  (U → B → U, ZWNJ-tolerant).

## Honest limitations

- **Rare conjuncts:** a few bondhon spellings were pruned because they do
  not decode back through the Bijoy→Unicode table (`ন্ত্র্য, গ্র্য, ত্র্য,
  দ্র্য, প্র্য, ত্ম্য, ঙ্ম, চ্ব, ণ্ঢ`) — the generic consonant+phala path
  handles them instead, so words still convert correctly, just with
  different Bijoy bytes than bondhon would emit.
- **Variant glyphs:** old Bijoy files use several spellings for the same
  letter (`ু` = `y/z/æ`, `্ল` = `¬/0xAD/ø`, `স্প` = `¯c/¯ú`…). The
  decoder accepts all known variants; the encoder picks one canonical
  (Avro's) spelling.
- **`ঢ়`:** bondhon encodes it as `~p` (which decodes back with a spurious
  `ূ`); this app uses Avro's single `p`, which round-trips.
- **Bijoy output only looks like Bangla in a Bijoy font** (e.g. SutonnyMJ).
  On this page it shows as Latin letters — that is correct; paste it into
  Word/Photoshop and set the font to SutonnyMJ.
- A lone `ং/ঃ/ঁ` gets an NBSP base so it renders without a dotted circle
  (per the Unicode Standard's guidance on marks in isolation).
- ZWNJ in explicit-hasanta forms (`স্প্‌ল`) is dropped on the way back —
  a rendering hint, not a letter.

## Credits

Mapping tables derived from open-source work, with thanks:

- [Avro (hitblast/avro.py)](https://github.com/hitblast/avro.py) — Bijoy
  table and conversion approach (MIT OR Apache-2.0)
- [BanglaKit bondhon](https://github.com/banglakit/bondhon) — conjunct
  table and fixtures (MIT)
- [BanglaKit converter](https://github.com/banglakit/converter) —
  Bijoy→Unicode mapping + normalisation passes (MIT/Apache-2.0)

## Files

- `index.html` — the whole UI (loads `converter.js`)
- `converter.js` — the conversion engine + mapping tables

Built by [Nafiz Bin Azad (@nafiz-xd)](https://github.com/nafiz-xd).
