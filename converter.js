/* ============================================================================
   Bijoy <-> Unicode Bengali converter
   ----------------------------------------------------------------------------
   Bijoy -> Unicode: longest-match substitution + reorder passes, ported from
   BanglaKit "converter" (crates/banglakit-core: mapping.toml + normalize.rs +
   transliterate.rs), whose mapping is derived from hitblast/avro.py
   (MIT OR Apache-2.0). The pipeline: substitution, soft-hyphen la-phala,
   reph-subjoined reorder, ikar swap, subjoiner reorder, anusvara reorder,
   e-kar recombine, reph reorder, isolated-mark base, NFC.

   Unicode -> Bijoy: pre-compose nukta forms, split o/au-kar, move reph
   after its cluster, move pre-kars before their cluster, then longest-match
   replacement with the Avro Bijoy table plus BanglaKit bondhon (MIT)
   conjuncts for clusters Avro lacks. Entries that do not round-trip
   through bijoyToUnicode are pruned (see PRUNED_U2B_KEYS below).

   Everything runs locally in the browser. No network, no font needed for
   conversion itself (Bijoy output only *looks* like Bangla in a Bijoy font
   such as SutonnyMJ).
   ========================================================================== */
'use strict';

/* ---- tables (generated from the open-source mappings above) ---- */
// Bijoy <-> Unicode mapping tables.
// B2U: derived from BanglaKit converter mapping.toml (itself derived from
//   hitblast/avro.py, MIT OR Apache-2.0). U2B: Avro bijoy mappings +
//   BanglaKit bondhon conjuncts (MIT) for clusters Avro lacks.
// REPH_MARK (U+FDD0) is the internal reph sentinel, never shown to users.
const REPH_MARK = "\uFDD0";

const B2U_TRIGRAMS = {
  "Mªy": "গ্রু",
  "`ª“": "দ্রু",
  "š—¡": "ন্ত্ব",
  "”Q¡": "চ্ছ্ব",
};

const B2U_BIGRAMS = {
  "Av": "আ",
  "K¡": "ক্ব",
  "K¬": "ক্ল",
  "M¥": "গ্ম",
  "Mœ": "গ্ন",
  "R¡": "জ্ব",
  "U¡": "ট্ব",
  "U¥": "ট্ম",
  "Y^": "ণ্ব",
  "Z¡": "ত্ব",
  "Z¥": "ত্ম",
  "Zœ": "ত্ন",
  "_¡": "থ্ব",
  "a¥": "ধ্ম",
  "aŸ": "ধ্ব",
  "b¥": "ন্ম",
  "bœ": "ন্ন",
  "cœ": "প্ন",
  "d¬": "ফ্ল",
  "eŸ": "ব্ব",
  "gœ": "ম্ন",
  "i¨": "র‍্য",
  "iƒ": "রূ",
  "i“": "রু",
  "j¥": "ল্ম",
  "j¦": "ল্ব",
  "jø": "ল্ল",
  "k¥": "শ্ম",
  "k¦": "শ্ব",
  "kø": "শ্ল",
  "kœ": "শ্ন",
  "mœ": "স্ন",
  "n¬": "হ্ল",
  "nè": "হ্ণ",
  "¤^": "ম্ব",
  "¤¢": "ম্ভ",
  "¤£": "ম্ভ্র",
  "¤§": "ম্ম",
  "¤ú": "ম্প",
  "ª¨": "্র্য",
  "®§": "ষ্ম",
  "®ú": "ষ্প",
  "®Œ": "ষ্ক্র",
  "®‹": "ষ্ক",
  "¯^": "স্ব",
  "¯§": "স্ম",
  "¯¿": "স্ত্র",
  "¯ú": "স্প",
  "¯Œ": "স্ক্র",
  "¯—": "স্ত",
  "¯‘": "স্তু",
  "¯’": "স্থ",
  "¯‹": "স্ক",
  "¾¡": "জ্জ্ব",
  "Ë¡": "ত্ত্ব",
  "š^": "ন্ব",
  "š¿": "ন্ত্র",
  "šú": "ন্প",
  "š—": "ন্ত",
  "š‘": "ন্তু",
  "š’": "ন্থ",
  "˜M": "দ্গ",
  "˜N": "দ্ঘ",
  "˜ú": "দ্প",
  "”P": "চ্চ",
  "”Q": "চ্ছ",
  "”T": "চ্ঞ",
  "•L": "ঙ্খ",
  "•N": "ঙ্ঘ",
  "•¶": "ঙ্ক্ষ",
  "•ú": "ঙ্প",
  "›U": "ন্ট",
  "›`": "ন্দ",
  "›Ø": "ন্দ্ব",
  "™¢": "দ্ভ",
  "™ú": "দ্প",
};

const B2U_SINGLE = {
  "$": "৳",
  "&": "্",
  "0": "০",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",
  "5": "৫",
  "6": "৬",
  "7": "৭",
  "8": "৮",
  "9": "৯",
  "A": "অ",
  "B": "ই",
  "C": "ঈ",
  "D": "উ",
  "E": "ঊ",
  "F": "ঋ",
  "G": "এ",
  "H": "ঐ",
  "I": "ও",
  "J": "ঔ",
  "K": "ক",
  "L": "খ",
  "M": "গ",
  "N": "ঘ",
  "O": "ঙ",
  "P": "চ",
  "Q": "ছ",
  "R": "জ",
  "S": "ঝ",
  "T": "ঞ",
  "U": "ট",
  "V": "ঠ",
  "W": "ড",
  "X": "ঢ",
  "Y": "ণ",
  "Z": "ত",
  "\\": "॥",
  "^": "্ব",
  "_": "থ",
  "`": "দ",
  "a": "ধ",
  "b": "ন",
  "c": "প",
  "d": "ফ",
  "e": "ব",
  "f": "ভ",
  "g": "ম",
  "h": "য",
  "i": "র",
  "j": "ল",
  "k": "শ",
  "l": "ষ",
  "m": "স",
  "n": "হ",
  "o": "ড়",
  "p": "ঢ়",
  "q": "য়",
  "r": "ৎ",
  "s": "ং",
  "t": "ঃ",
  "u": "ঁ",
  "v": "া",
  "w": "ি",
  "x": "ী",
  "y": "ু",
  "z": "ু",
  "|": "।",
  "~": "ূ",
  "¡": "্ব",
  "¢": "্ভ",
  "£": "্ভ্র",
  "¤": "ম",
  "¥": "্ম",
  "¦": "্ব",
  "§": "্ম",
  "¨": "্য",
  "©": "﷐",
  "ª": "্র",
  "«": "্র",
  "¬": "্ল",
  "®": "ষ",
  "¯": "স",
  "°": "ক্ক",
  "±": "ক্ট",
  "²": "ক্ষ্ম",
  "³": "ক্ত",
  "´": "ক্ম",
  "µ": "ক্র",
  "¶": "ক্ষ",
  "·": "ক্স",
  "¸": "গু",
  "¹": "গ্ন",
  "º": "গ্দ",
  "»": "গ্ধ",
  "¼": "ঙ্ক",
  "½": "ঙ্গ",
  "¾": "জ্জ",
  "¿": "্ত্র",
  "À": "জ্ঝ",
  "Á": "জ্ঞ",
  "Â": "ঞ্চ",
  "Ã": "ঞ্ছ",
  "Ä": "ঞ্জ",
  "Å": "ঞ্ঝ",
  "Æ": "ট্ট",
  "Ç": "ড্ড",
  "È": "ণ্ট",
  "É": "ণ্ঠ",
  "Ê": "ণ্ড",
  "Ë": "ত্ত",
  "Ì": "ত্থ",
  "Í": "্ত",
  "Î": "ত্র",
  "Ï": "দ্দ",
  "Ð": "ণ্ড",
  "Ñ": "-",
  "Ò": "“",
  "Ó": "”",
  "Ô": "‘",
  "Õ": "’",
  "Ö": "্র",
  "×": "দ্ধ",
  "Ø": "দ্ব",
  "Ù": "দ্ম",
  "Ú": "ন্ঠ",
  "Û": "ন্ড",
  "Ü": "ন্ধ",
  "Ý": "ন্স",
  "Þ": "প্ট",
  "ß": "প্ত",
  "à": "প্প",
  "á": "প্স",
  "â": "ব্জ",
  "ã": "ব্দ",
  "ä": "ব্ধ",
  "å": "ভ্র",
  "æ": "ু",
  "ç": "ম্ফ",
  "è": "্ন",
  "é": "ল্ক",
  "ê": "ল্গ",
  "ë": "ল্ট",
  "ì": "ল্ড",
  "í": "ল্প",
  "î": "ল্ফ",
  "ï": "শু",
  "ð": "শ্চ",
  "ñ": "শ্ছ",
  "ò": "ষ্ণ",
  "ó": "ষ্ট",
  "ô": "ষ্ঠ",
  "õ": "ষ্ফ",
  "ö": "স্খ",
  "÷": "স্ট",
  "ø": "্ল",
  "ù": "স্ফ",
  "ú": "প",
  "û": "হু",
  "ü": "হৃ",
  "ý": "হ্ন",
  "þ": "হ্ম",
  "ÿ": "ক্ষ",
  "Œ": "্ক্র",
  "œ": "্ন",
  "Š": "ৗ",
  "š": "ন",
  "Ÿ": "্ব",
  "ƒ": "ূ",
  "ˆ": "ৈ",
  "˜": "দ",
  "Ạ": "৹",
  "ở": "ঽ",
  "ữ": "ঌ",
  "Ự": "ৡ",
  "ự": "ৰ",
  "Ỳ": "ৱ",
  "ỳ": "৲",
  "ỵ": "৴",
  "Ỷ": "৵",
  "ỷ": "৶",
  "Ỹ": "৷",
  "ỹ": "৸",
  "–": "ু",
  "—": "ড়",
  "‘": "্তু",
  "’": "্থ",
  "‚": "ূ",
  "”": "চ্",
  "„": "ৃ",
  "†": "ে",
  "‡": "ে",
  "•": "ঙ",
  "…": "ৃ",
  "‰": "ৈ",
  "‹": "্ক",
  "›": "ন্",
  "™": "দ",
  "−": "ণ্ঢ",
};

const U2B_MAP = {
  "ক্ষ্ম্য": "²¨",
  "ঙ্‌ক্ত": "O&³",
  "স্প্‌ল": "¯ú&j",
  "ক্ট্র": "±ª",
  "ক্ত্র": "³«",
  "ক্ষ্ণ": "¶è",
  "ক্ষ্ব": "¶¡",
  "ক্ষ্ম": "²",
  "ক্ষ্য": "¶¨",
  "গ্ধ্য": "»¨",
  "গ্ধ্র": "»ª",
  "গ্ন্য": "Mœ¨",
  "ঙ্ক্য": "¼¨",
  "ঙ্ক্ষ": "•¶",
  "ঙ্গ্য": "½¨",
  "ঙ্ঘ্য": "•N¨",
  "ঙ্ঘ্র": "•Nª",
  "চ্ছ্ব": "”Q¡",
  "চ্ছ্র": "”Qª",
  "জ্জ্ব": "¾¡",
  "ণ্ঠ্য": "É¨",
  "ণ্ড্য": "Ê¨",
  "ণ্ড্র": "Êª",
  "ত্ত্ব": "Ë¡",
  "ত্ত্য": "Ë¨",
  "ত্ত্র": "Ë«",
  "দ্দ্ব": "Ï¡",
  "দ্ভ্র": "™£",
  "ন্ট্র": "›Uª",
  "ন্ড্র": "Ûª",
  "ন্ত্ব": "š—¡",
  "ন্ত্য": "š—¨",
  "ন্ত্র": "š¿",
  "ন্থ্র": "š’ª",
  "ন্দ্ব": "›Ø",
  "ন্দ্য": "›`¨",
  "ন্দ্র": "›`ª",
  "ন্ধ্য": "Ü¨",
  "ন্ধ্র": "Üª",
  "ম্প্র": "¤úÖ",
  "ম্ব্র": "¤^ª",
  "ম্ভ্র": "¤£",
  "র্ক্য": "K¨©",
  "র্গ্য": "M¨©",
  "র্গ্র": "MÖ©",
  "র্ঘ্য": "N¨©",
  "র্চ্য": "P¨©",
  "র্জ্য": "R¨©",
  "র্ঢ্য": "X¨©",
  "র্ণ্য": "Y¨©",
  "র্ত্য": "Z¨©",
  "র্ত্র": "Î©",
  "র্থ্য": "_¨©",
  "র্দ্ব": "Ø©",
  "র্দ্র": "`ª©",
  "র্ধ্ব": "aŸ©",
  "র্ব্য": "e¨©",
  "র্ম্য": "g¨©",
  "র্শ্ব": "k¦©",
  "র্শ্য": "k¨©",
  "র্ষ্য": "l¨©",
  "র্হ্য": "n¨©",
  "ল্ক্য": "é¨",
  "ষ্ক্র": "®Œ",
  "ষ্ট্য": "ó¨",
  "ষ্ট্র": "óª",
  "ষ্ঠ্য": "ô¨",
  "ষ্প্র": "®úÖ",
  "স্ক্র": "¯Œ",
  "স্ট্র": "÷ª",
  "স্ত্ব": "¯—¡",
  "স্ত্য": "¯—¨",
  "স্ত্র": "¯¿",
  "স্থ্য": "¯’¨",
  "স্প্র": "¯úÖ",
  "গ্রু": "Mªy",
  "গ্‌ণ": "M&Y",
  "ড়্গ": "o&M",
  "দ্রু": "`ª“",
  "ন্তু": "š‘",
  "র‌্য": "i¨",
  "ল্‌ফ": "j&d",
  "ল্‌ভ": "j&f",
  "স্তু": "¯‘",
  "্র্য": "ª¨",
  "ক্ক": "°",
  "ক্ট": "±",
  "ক্ত": "³",
  "ক্ব": "K¡",
  "ক্ম": "´",
  "ক্য": "K¨",
  "ক্র": "µ",
  "ক্ল": "K¬",
  "ক্ষ": "¶",
  "ক্স": "·",
  "খ্য": "L¨",
  "খ্র": "Lª",
  "গ্ধ": "»",
  "গ্ন": "Mœ",
  "গ্ব": "M¦",
  "গ্ম": "M¥",
  "গ্য": "M¨",
  "গ্র": "MÖ",
  "গ্ল": "M­",
  "ঘ্ন": "Nœ",
  "ঘ্য": "N¨",
  "ঘ্র": "Nª",
  "ঙ্ক": "¼",
  "ঙ্খ": "•L",
  "ঙ্গ": "½",
  "ঙ্ঘ": "•N",
  "চ্চ": "”P",
  "চ্ছ": "”Q",
  "চ্ঞ": "”T",
  "চ্য": "P¨",
  "জ্জ": "¾",
  "জ্ঝ": "À",
  "জ্ঞ": "Á",
  "জ্ব": "R¡",
  "জ্য": "R¨",
  "জ্র": "Rª",
  "ঞ্চ": "Â",
  "ঞ্ছ": "Ã",
  "ঞ্জ": "Ä",
  "ঞ্ঝ": "Å",
  "ট্ট": "Æ",
  "ট্ব": "U¡",
  "ট্ম": "U¥",
  "ট্য": "U¨",
  "ট্র": "Uª",
  "ড্ড": "Ç",
  "ড্ব": "W¡",
  "ড্য": "W¨",
  "ড্র": "Wª",
  "ঢ্য": "X¨",
  "ঢ্র": "Xª",
  "ণ্ট": "È",
  "ণ্ঠ": "É",
  "ণ্ড": "Ê",
  "ণ্ণ": "Yè",
  "ণ্ব": "Y^",
  "ণ্ম": "Y¥",
  "ণ্য": "Y¨",
  "ত্ত": "Ë",
  "ত্থ": "Ì",
  "ত্ন": "Zœ",
  "ত্ব": "Z¡",
  "ত্ম": "Z¥",
  "ত্য": "Z¨",
  "ত্র": "Î",
  "থ্ব": "_¡",
  "থ্য": "_¨",
  "থ্র": "_ª",
  "দ্গ": "˜M",
  "দ্ঘ": "˜N",
  "দ্দ": "Ï",
  "দ্ধ": "×",
  "দ্ব": "Ø",
  "দ্ভ": "™¢",
  "দ্ম": "Ù",
  "দ্য": "`¨",
  "দ্র": "`ª",
  "ধ্ন": "aœ",
  "ধ্ব": "aŸ",
  "ধ্ম": "a¥",
  "ধ্য": "a¨",
  "ধ্র": "aª",
  "ন্ট": "›U",
  "ন্ঠ": "Ú",
  "ন্ড": "Û",
  "ন্ত": "š—",
  "ন্থ": "š’",
  "ন্দ": "›`",
  "ন্ধ": "Ü",
  "ন্ন": "bœ",
  "ন্ব": "š^",
  "ন্ম": "b¥",
  "ন্য": "b¨",
  "ন্স": "Ý",
  "প্ট": "Þ",
  "প্ত": "ß",
  "প্ন": "cœ",
  "প্প": "à",
  "প্য": "c¨",
  "প্র": "cÖ",
  "প্ল": "c­",
  "প্স": "á",
  "ফ্র": "d«",
  "ফ্ল": "d¬",
  "ব্জ": "â",
  "ব্দ": "ã",
  "ব্ধ": "ä",
  "ব্ব": "eŸ",
  "ব্য": "e¨",
  "ব্র": "eª",
  "ব্ল": "e­",
  "ভ্ব": "f¡",
  "ভ্য": "f¨",
  "ভ্র": "å",
  "ম্ন": "gœ",
  "ম্প": "¤ú",
  "ম্ফ": "ç",
  "ম্ব": "¤^",
  "ম্ভ": "¤¢",
  "ম্ম": "¤§",
  "ম্য": "g¨",
  "ম্র": "gª",
  "ম্ল": "¤­",
  "য্য": "h¨",
  "র্ক": "K©",
  "র্খ": "L©",
  "র্গ": "M©",
  "র্ঘ": "N©",
  "র্চ": "P©",
  "র্ছ": "Q©",
  "র্জ": "R©",
  "র্ঝ": "S©",
  "র্ট": "U©",
  "র্ড": "W©",
  "র্ণ": "Y©",
  "র্ত": "Z©",
  "র্থ": "_©",
  "র্দ": "`©",
  "র্ধ": "a©",
  "র্ন": "b©",
  "র্প": "c©",
  "র্ফ": "d©",
  "র্ভ": "f©",
  "র্ম": "g©",
  "র্য": "h©",
  "র্ল": "j©",
  "র্শ": "k©",
  "র্ষ": "l©",
  "র্স": "m©",
  "র্হ": "n©",
  "ল্ক": "é",
  "ল্গ": "ê",
  "ল্ট": "ë",
  "ল্ড": "ì",
  "ল্প": "í",
  "ল্ফ": "î",
  "ল্ব": "j¦",
  "ল্ম": "j¥",
  "ল্য": "j¨",
  "ল্ল": "jø",
  "শ্চ": "ð",
  "শ্ছ": "ñ",
  "শ্ন": "kœ",
  "শ্ব": "k¦",
  "শ্ম": "k¥",
  "শ্য": "k¨",
  "শ্র": "kª",
  "শ্ল": "kø",
  "ষ্ক": "®‹",
  "ষ্ট": "ó",
  "ষ্ঠ": "ô",
  "ষ্ণ": "ò",
  "ষ্প": "®ú",
  "ষ্ফ": "õ",
  "ষ্ব": "®^",
  "ষ্ম": "®§",
  "ষ্য": "l¨",
  "স্ক": "¯‹",
  "স্খ": "ö",
  "স্ট": "÷",
  "স্ত": "¯—",
  "স্থ": "¯’",
  "স্ন": "mœ",
  "স্প": "¯ú",
  "স্ফ": "ù",
  "স্ব": "¯^",
  "স্ম": "¯§",
  "স্য": "m¨",
  "স্র": "mª",
  "স্ল": "¯­",
  "হ্ণ": "nè",
  "হ্ন": "ý",
  "হ্ব": "nŸ",
  "হ্ম": "þ",
  "হ্য": "n¨",
  "হ্র": "nª",
  "হ্ল": "n¬",
  "গু": "¸",
  "রু": "i“",
  "রূ": "iƒ",
  "র্": "©",
  "শু": "ï",
  "হু": "û",
  "হৃ": "ü",
  "্য": "¨",
  "্র": "«",
  "ৎল": "rj",
  "ৎস": "rm",
  "।": "|",
  "ঁ": "u",
  "ং": "s",
  "ঃ": "t",
  "অ": "A",
  "আ": "Av",
  "ই": "B",
  "ঈ": "C",
  "উ": "D",
  "ঊ": "E",
  "ঋ": "F",
  "এ": "G",
  "ঐ": "H",
  "ও": "I",
  "ঔ": "J",
  "ক": "K",
  "খ": "L",
  "গ": "M",
  "ঘ": "N",
  "ঙ": "O",
  "চ": "P",
  "ছ": "Q",
  "জ": "R",
  "ঝ": "S",
  "ঞ": "T",
  "ট": "U",
  "ঠ": "V",
  "ড": "W",
  "ঢ": "X",
  "ণ": "Y",
  "ত": "Z",
  "থ": "_",
  "দ": "`",
  "ধ": "a",
  "ন": "b",
  "প": "c",
  "ফ": "d",
  "ব": "e",
  "ভ": "f",
  "ম": "g",
  "য": "h",
  "র": "i",
  "ল": "j",
  "শ": "k",
  "ষ": "l",
  "স": "m",
  "হ": "n",
  "া": "v",
  "ি": "w",
  "ী": "x",
  "ু": "y",
  "ূ": "~",
  "ৃ": "…",
  "ে": "‡",
  "ৈ": "‰",
  "্": "&",
  "ৎ": "r",
  "ৗ": "Š",
  "ড়": "o",
  "ঢ়": "p",
  "য়": "q",
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
  "‘": "Ô",
  "’": "Õ",
  "“": "Ò",
  "”": "Ó",
};

// counts: B2U=280 U2B=368

/* Corrections to the upstream B2U table, found by round-trip testing:
   - bare 'è' means ্‌ন in the upstream table, but in the ক্ষ্ণ / ণ্ণ
     conjuncts it is ্‌ণ (bondhon's reading, and the only one that makes
     those words come back). 'nœ' is bondhon's spelling of হ্ণ (the
     upstream table only knows 'nè'); হ্ন is the single glyph 'ý', so
     accepting 'nœ' as হ্ণ cannot collide with anything. */
B2U_BIGRAMS['¶è'] = 'ক্ষ্ণ';
B2U_BIGRAMS['Yè'] = 'ণ্ণ';
B2U_BIGRAMS['nœ'] = 'হ্ণ';

/* ---- shared helpers ---- */
const HASANTA = '\u09CD';            // ্
const REPH_RA = '\u09B0';            // র
const ZWNJ = '\u200C';
const ZWJ = '\u200D';

const BENGALI_CONSONANT = /[\u0995-\u09B9\u09DC\u09DD\u09DF\u09CE]/;
function isConsonant(ch) { return !!ch && BENGALI_CONSONANT.test(ch); }
const PRE_KAR = new Set(['\u09BF', '\u09C7', '\u09C8']);           // ি ে ৈ
const KAR = new Set(['\u09BE', '\u09BF', '\u09C0', '\u09C1', '\u09C2', '\u09C3',
  '\u09C7', '\u09C8', '\u09CB', '\u09CC', '\u09D7']);              // all vowel signs
const ANUSVARA_CLASS = new Set(['\u0982', '\u0983', '\u0981']);    // ং ঃ ঁ

function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/* ============================================================================
   BIJOY -> UNICODE
   ========================================================================== */
function b2uSubstitute(input) {
  let out = '';
  for (let i = 0; i < input.length;) {
    const tri = input.slice(i, i + 3);
    if (tri.length === 3 && Object.prototype.hasOwnProperty.call(B2U_TRIGRAMS, tri)) {
      out += B2U_TRIGRAMS[tri]; i += 3; continue;
    }
    const bi = input.slice(i, i + 2);
    if (bi.length === 2 && Object.prototype.hasOwnProperty.call(B2U_BIGRAMS, bi)) {
      out += B2U_BIGRAMS[bi]; i += 2; continue;
    }
    const ch = input[i];
    if (Object.prototype.hasOwnProperty.call(B2U_SINGLE, ch)) out += B2U_SINGLE[ch];
    else out += ch;
    i += 1;
  }
  return out;
}

function softHyphenLa(input) {
  if (!input.includes('\u00AD')) return input;
  const out = [];
  for (const c of input) {
    if (c !== '\u00AD') { out.push(c); continue; }
    const n = out.length;
    if (n >= 1 && isConsonant(out[n - 1])) out.push(HASANTA, '\u09B2');
    else if (n >= 2 && out[n - 1] === HASANTA && isConsonant(out[n - 2])) out.push('\u09B2');
    else out.push(c);
  }
  return out.join('');
}

function rephSubjoinedReorder(input) {
  const chars = [...input];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (chars[i] === REPH_MARK) {
      let j = i + 1;
      while (j + 1 < chars.length && chars[j] === HASANTA && isConsonant(chars[j + 1])) j += 2;
      if (j > i + 1) { out.push(...chars.slice(i + 1, j), REPH_MARK); i = j; continue; }
    }
    out.push(chars[i]); i += 1;
  }
  return out.join('');
}

function ikarSwap(input) {
  const chars = [...input];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    const c = chars[i];
    if (PRE_KAR.has(c) && i + 1 < chars.length && isConsonant(chars[i + 1])) {
      let j = i + 2;
      while (j + 1 < chars.length && chars[j] === HASANTA && isConsonant(chars[j + 1])) j += 2;
      out.push(...chars.slice(i + 1, j), c);
      i = j; continue;
    }
    out.push(c); i += 1;
  }
  return out.join('');
}

function subjoinerReorder(input) {
  const chars = [...input];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (KAR.has(chars[i]) && i + 2 < chars.length
        && chars[i + 1] === HASANTA && isConsonant(chars[i + 2])) {
      const kar = chars[i];
      let j = i + 1;
      while (j + 1 < chars.length && chars[j] === HASANTA && isConsonant(chars[j + 1])) {
        out.push(chars[j], chars[j + 1]); j += 2;
      }
      out.push(kar); i = j; continue;
    }
    out.push(chars[i]); i += 1;
  }
  return out.join('');
}

function anusvaraReorder(input) {
  const chars = [...input];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (ANUSVARA_CLASS.has(chars[i]) && i + 1 < chars.length && KAR.has(chars[i + 1])) {
      out.push(chars[i + 1], chars[i]); i += 2; continue;
    }
    out.push(chars[i]); i += 1;
  }
  return out.join('');
}

function ekarRecombine(input) {
  const chars = [...input];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (chars[i] === '\u09C7' && i + 1 < chars.length) {
      if (chars[i + 1] === '\u09BE') { out.push('\u09CB'); i += 2; continue; } // ে+া → ো
      if (chars[i + 1] === '\u09D7') { out.push('\u09CC'); i += 2; continue; } // ে+ৗ → ৌ
    }
    out.push(chars[i]); i += 1;
  }
  return out.join('');
}

function rephReorder(input) {
  const chars = [...input];
  const out = [];
  for (const c of chars) {
    if (c !== REPH_MARK) { out.push(c); continue; }
    const n = out.length;
    let base = null;
    if (n >= 2 && (KAR.has(out[n - 1]) || out[n - 1] === HASANTA) && isConsonant(out[n - 2])) base = n - 2;
    else if (n >= 1 && isConsonant(out[n - 1])) base = n - 1;
    if (base === null) { out.push(REPH_RA, HASANTA); continue; }
    let k = base;
    while (k >= 2 && out[k - 1] === HASANTA && isConsonant(out[k - 2])) k -= 2;
    out.splice(k, 0, REPH_RA, HASANTA);
  }
  return out.join('');
}

function isolatedMarkBase(input) {
  const chars = [...input];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === ' ' && i + 1 < chars.length && ANUSVARA_CLASS.has(chars[i + 1])) { out += '\u00A0'; continue; }
    if (ANUSVARA_CLASS.has(c) && (i === 0 || chars[i - 1] === '\n' || chars[i - 1] === '\t')) out += '\u00A0';
    out += c;
  }
  return out;
}

function bijoyToUnicode(input) {
  let s = input.replace(/\u00A0/g, ' ').replace(/\r\n?/g, '\n');
  s = b2uSubstitute(s);
  s = softHyphenLa(s);
  s = rephSubjoinedReorder(s);
  s = ikarSwap(s);
  s = subjoinerReorder(s);
  s = anusvaraReorder(s);
  s = ekarRecombine(s);
  s = rephReorder(s);
  s = isolatedMarkBase(s);
  return s.normalize('NFC');
}

/* ============================================================================
   UNICODE -> BIJOY
   ========================================================================== */
// U2B longest-match regex (keys already sorted longest-first in the table).
const U2B_KEYS_SORTED = Object.keys(U2B_MAP).sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
const U2B_RE = new RegExp(U2B_KEYS_SORTED.map(escapeRegExp).join('|'), 'g');

/* Move every reph (র + ্ at a cluster start) to just after its cluster,
   marked with the Bijoy reph glyph ©. A র preceded by a hasanta is a
   ra-phala inside a conjunct, not a reph, and is left alone. */
function moveRephAfterCluster(text) {
  const chars = [...text];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (chars[i] === REPH_RA && chars[i + 1] === HASANTA
        && (i === 0 || chars[i - 1] !== HASANTA)
        && i + 2 < chars.length && isConsonant(chars[i + 2])) {
      // cluster after the reph: consonant (+ hasanta + consonant)*
      let j = i + 2;
      while (j + 1 < chars.length && chars[j + 1] === HASANTA && isConsonant(chars[j + 2])) j += 2;
      out.push(...chars.slice(i + 2, j + 1), '©');
      i = j + 1;
      continue;
    }
    out.push(chars[i]);
    i += 1;
  }
  return out.join('');
}

/* Move every pre-kar (ি ে ৈ) before the whole consonant cluster it belongs
   to. A trailing © (reph moved by moveRephAfterCluster) stays after the
   cluster. A reph (র্) sitting before the cluster is NOT crossed: the
   pre-kar belongs to the cluster, and lands between the reph and the
   cluster body, which the reph pass already turned into cluster+©. */
function movePreKarBeforeCluster(text) {
  const chars = [...text];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    if (PRE_KAR.has(chars[i])) {
      // find the cluster start scanning left in `out`
      let k = out.length - 1;
      if (k >= 0 && out[k] === '©') k -= 1;           // reph marker stays put
      // walk back over consonant (+ hasanta + consonant)* ; cluster must
      // end in a consonant
      if (k >= 0 && isConsonant(out[k])) {
        let start = k;
        while (start - 2 >= 0 && out[start - 1] === HASANTA && isConsonant(out[start - 2])) {
          // do not cross a reph: a র at the cluster start whose left
          // neighbour is not a hasanta is a reph, not a conjunct member
          if (out[start - 2] === REPH_RA && (start - 3 < 0 || out[start - 3] !== HASANTA)) break;
          start -= 2;
        }
        out.splice(start, 0, chars[i]);
        i += 1;
        continue;
      }
      // no consonant cluster before it (e.g. after a space): keep in place
      out.push(chars[i]);
      i += 1;
      continue;
    }
    out.push(chars[i]);
    i += 1;
  }
  return out.join('');
}

function unicodeToBijoy(input) {
  let s = input;
  // normalise nukta variants to the precomposed codepoints the table uses
  s = s.replace(/\u09A1\u09BC/g, '\u09DC')   // ড়
       .replace(/\u09A2\u09BC/g, '\u09DD')   // ঢ়
       .replace(/\u09AF\u09BC/g, '\u09DF')   // য়
       .replace(/\u09AC\u09BC/g, '\u09B0');  // ব় -> র
  // split o-kar / au-kar so the ে half can move before the cluster
  s = s.replace(/\u09CC/g, '\u09C7\u09D7').replace(/\u09CB/g, '\u09C7\u09BE');
  s = moveRephAfterCluster(s);
  s = movePreKarBeforeCluster(s);
  s = s.replace(U2B_RE, (m) => U2B_MAP[m]);
  return s;
}

/* Round-trip check used by the test page: U -> B -> U should equal the
   NFC-normalised original (ZWNJ/ZWJ differences are tolerated: they are
   rendering hints, not letters). */
function roundTrip(unicodeText) {
  const back = bijoyToUnicode(unicodeToBijoy(unicodeText));
  const norm = (t) => t.normalize('NFC').replace(/[\u200C\u200D]/g, '');
  return { bijoy: unicodeToBijoy(unicodeText), back, ok: norm(back) === norm(unicodeText) };
}

/* Keys pruned from U2B_MAP because they do not round-trip through
   bijoyToUnicode (the generic consonant+phala path handles them instead).
   Filled in by the test run; see README for the list. */
/*__PRUNED__*/

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { bijoyToUnicode, unicodeToBijoy, roundTrip };
}