# Dictionary Quirks & Edge-Case Test Matrix

## Test Categories
- [x] **Simple uninflected lowercase lemma** (`dog`)
- [x] **Inflected forms** (`dogs`, `coffees`, `biceps` / `bicep`)
- [x] **Open compounds with spaces** (`mix up`) — *re-test `ice cream`*
- [x] **Closed compounds** (`mixup`) — *re-test `icecream` as second data point*
- [x] **ASCII hyphenated compounds** (`mix-up`) — *re-test `ice-cream`*
- [x] **En-dash compounds (`U+2013`)** (`mix–up`)
- [x] **Typewriter vs. typographical apostrophes** (`o'clock` vs `o’clock`) — *re-test `don't` / `don’t`*
- [x] **Mixed / camel-case proper terms** (`HeLa`) — *re-test `iPhone`, `McCarthy`*
- [x] **Multi-homograph entries** (`set` verb-first, `tank` noun-first)

## Findings Log
- **`dog` (simple lemma):**
  - AHD, Britannica, Cambridge, Chambers, Longman, M-W, OED (search preview), and Oxford Learner's resolved directly.
  - Collins hit Cloudflare JS challenge in headless mode (resolved via `--visible` session).
- **`dogs` / `coffees` / `biceps` / `bicep` (inflected & irregular plurals):**
  - **AHD, Cambridge, M-W, Oxford Learner's:** Lemmatized `dogs` -> `dog` and `coffees` -> `coffee`.
  - **Britannica:** `coffees` -> `coffee` (`[noncount]` vs `[count]`); `dogs` unexpectedly resolved to `attack dog`.
  - **Chambers & Longman:** Dedicated lexicalized entries for `dogs` (*Chambers*: greyhound racing; *Longman*: informal US "feet"); Longman `/dictionary/coffees` did NOT lemmatize (`spellcheck` miss), and `/dictionary/biceps` redirected to `spellcheck` suggesting back-formation `bicep`.
- **`mixup` (closed compound):**
  - AHD, Chambers, M-W, OED (search), Oxford Learner's (`_2`) resolved directly.
  - Cambridge 302-redirected to root; Longman redirected to `/spellcheck/`; Britannica 404'd on `/eb/spelling/mixup`.
- **`HeLa` (camel-case proper noun):**
  - **M-W:** Found via Medical Dictionary fallback (`complicated` status without `.redesign-container`).
  - **Collins:** Case-folded `HeLa` -> `hel` (Norse mythology goddess, false friend).
  - **OED:** Search hit `HeLa, n.` (`?tl=true` preview).
  - **AHD, Britannica, Cambridge, Chambers, Longman, Oxford Learner's:** Not found.
- **`o'clock` vs. `o’clock` (typewriter vs. smart apostrophe):**
  - **M-W, Britannica, Cambridge, OED, Oxford Learner's:** Normalized curly `’` -> `'` automatically (`M-W` via `301` redirect; `Cambridge` & `Oxford Learner's` canonicalized slug to `o-clock`).
  - **AHD & Chambers:** Failed on curly `’`, succeeded on ASCII `'`. (`AHD` uses PUA `U+E01F` for primary stress `′`).
  - **Longman:** Canonical slug requires hyphen (`o-clock`), failing on both `o'clock` and `o’clock`.
- **`mix up` (open compound) vs. `mix-up` (hyphenated):**
  - **AHD:** Requires hyphen (`q=mix-up`); `q=mix+up` misses.
  - **Cambridge, Longman, Oxford Learner's:** Have dedicated phrasal verb entries (`mix someone/something up`, `mix-up_1`).
  - **Britannica & Chambers:** Resolve to the noun `mix-up` only.
  - **M-W (`mix%20up`) & OED (`q=mix+up`):** Show both verb and noun entries.
- **`mix–up` (en-dash `U+2013`):**
  - **Britannica, Cambridge, M-W, OED, Oxford Learner's:** Normalized `–` -> `-` natively (`Oxford Learner's` treated `–` as space and landed on `_1` phrasal verb).
  - **AHD, Chambers, Longman:** Failed on raw `U+2013` (`Chambers` left `#fullsearchresults` empty); fixed via `buildUrl()` normalization.
- **`set` & `tank` (multi-homograph ordering & layout):**
  - **Ordering:** Every dictionary ordered `set` starting with **verb** (`set¹` / `set_1`) and `tank` starting with **noun** (`tank¹` / `tank_1`).
  - **Single-page vs. split-page:** AHD, Britannica, Cambridge, Chambers, Longman, and M-W stack all POS homographs on one page; **Oxford Learner's** splits POS across separate URLs (`tank_1` = noun, linking to `tank` verb under *Other results*); **OED** lists all historical senses in search preview (`.simpleResultsLeft`).
