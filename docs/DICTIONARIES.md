<!-- SYNC NOTE: Keep this file in sync with `properties` and `quirks` metadata in `src/dictionaries.js`. -->
# Dictionary Editorial Properties & Technical Quirks

## Editorial Properties

| Dictionary | Pronunciation System | Grammar / Noun Labels | Proper Nouns & Scope |
| :--- | :--- | :--- | :--- |
| **American Heritage (AHD)** | Ad-hoc diacritical respelling (`dôg, dŏg`) | Transitive/intransitive verbs; no explicit count/mass tags | Includes biographical & geographical entries inline |
| **Britannica** | IPA (`/ˈdɑːg/`) | Explicit `count` / `noncount` noun labels | Learner-oriented core vocabulary |
| **Cambridge** | IPA (`/dɒɡ/` UK, `/dɑːɡ/` US) | Explicit `[ C ]` / `[ U ]` count/mass tags | Separate learner/American editions exist; target `/dictionary/english/` |
| **Chambers** | Respelling + stress marks | Traditional POS labels; compact etymologies | Rich literary/Scots/British coverage |
| **Collins** | IPA + audio | Explicit `[count]` / `[uncount]` in COBUILD entries | Main `/dictionary/english/` vs. Scrabble/thesaurus sub-paths |
| **Longman** | IPA (`/dɒɡ $ dɑːɡ/`) | Explicit `[countable]` / `[uncountable]` + frequency (`S1 W1`) | Main `/dictionary/` path |
| **Merriam-Webster (M-W)** | Ad-hoc diacritical respelling (`ˈdȯg`) | Transitive/intransitive verbs; separate Biographical/Geographical sections | Avoid `/thesaurus/` and `/simple/` paths |
| **OED** | IPA (British & US) | Historical senses + dates; count/mass in modern entries | Subscription-gated; entries end in `_n`, `_v`, `_adj` |
| **Oxford Learner's** | IPA (`/dɒɡ/`, `/dɔːɡ/`) | Explicit `[countable]` / `[uncountable]` + CEFR levels (`A1`) | Appends `_1`, `_2` homograph suffixes |

## Technical URL & DOM Quirks

| Dictionary | Space Encoding | Known Quirks | Open Hypotheses |
| :--- | :--- | :--- | :--- |
| **American Heritage (AHD)** | `+` | `%20` works, site canonicalizes to `+`. | Check open compounds (`mix up`) & inflected forms (`dogs`). |
| **Britannica** | `-` | Misses 302-redirect to `/dictionary/eb/spelling/WORD` (404). En-dash (`–`) in some slugs. | Check Cloudflare behavior in headless vs `--visible`. |
| **Cambridge** | `-` | Unknown words 302-redirect back to `/dictionary/english/` instead of 404. | Check whether inflected forms (`dogs`) redirect to lemma (`dog`). |
| **Chambers** | `+` (raw) | Encoding `+` as `%2B` breaks lookup. `p.message` child count signals hit vs. miss. | Verify inflected forms (`dogs`) and hyphenated compounds. |
| **Collins** | `-` | `%20` fails (strips spaces). Entry DOM is JS-rendered & Cloudflare-protected. | Test with `--visible` flag to pass Cloudflare challenge. |
| **Longman** | `-` | Misses redirect to `/spellcheck/english/?q=...`. | Check if inflected forms (`dogs`) auto-redirect to `dog`. |
| **Merriam-Webster (M-W)** | `%20` | Preserves `%20` and strips spaces internally. Fuzzy hits omit `.redesign-container`. | Verify `dogs` inflection redirect and `HeLa` capitalization. |
| **OED** | `+` (raw) | Search uses `+`, entries use `-` + POS suffix (`_n`, `_v`). Blocks plain HTTP (`403`). | Inspect search hit list vs direct entry redirect. |
| **Oxford Learner's** | `+` | `/search/english/?q=` redirects to `/definition/english/SLUG_1` or `_2`. | Check inflected forms (`dogs`) and smart apostrophes (`don’t`). |

