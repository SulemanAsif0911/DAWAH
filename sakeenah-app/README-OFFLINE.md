# Sakeenah — fully offline Qur'an, translations, tafsir & Ayah Finder

## What is already inside this folder (no download needed)
| Feature | Where | Size |
|---|---|---|
| Arabic (Uthmani) text, all 114 surahs | `quran-data/text/` | 4 MB |
| English translation (Saheeh International) + Urdu translation (Maududi) | same files | — |
| **5 tafsirs**, every ayah covered: Ibn Kathir (EN), Ma'ariful Qur'an (EN), Jalalayn (EN), Ibn Kathir (UR), Bayan ul-Qur'an (UR) | `quran-data/tafsir/` | 47 MB |
| **Ayah Finder search indexes** | `quran-data/index/` | 9 MB |
| Fonts (Amiri, Inter, Plex Mono, Noto Nastaliq Urdu) | `fonts/` | 0.6 MB |
| Reciter list (7 reciters + Urdu/English translation audio) | `quran-data/reciters.json` | — |

## Audio — one command, once
Audio is far too big to ship in a zip (≈ 0.2–1 GB **per reciter**), so a resumable downloader is included.
It needs Node.js 18+ ([nodejs.org](https://nodejs.org)) and internet *once*.

**Windows:** double-click `download-audio.bat` and type the numbers you want.
**Mac/Linux:** `./download-audio.sh`

Or choose directly:
```
node tools/download-audio.mjs --reciters=sudais,shuraim,dossari,juhany,ghamdi,alijaber,alafasy --translations=ur,en
node tools/download-audio.mjs --reciters=sudais --surahs=1,36,67,112-114      # only some surahs
node tools/download-audio.mjs --verify                                          # what is installed?
```
Reciters: Alafasy · Abdul Rahman As-Sudais · Saud Ash-Shuraim · Yasser Ad-Dossari · Abdullah Awad Al-Juhany · Saad Al-Ghamdi · Ali Jaber.
Translation audio: Urdu (Shamshad Ali Khan) and English (Sahih International, Ibrahim Walk).
Interrupted? Run the same command again — finished files are skipped. Until a reciter is downloaded, the app streams it when online.

## Running the app (GPS/compass/search need `https://` or `localhost`, not a double-clicked file)
* **Easiest on a computer:** `npx serve .` (or `python -m http.server 8080`) → open `http://localhost:8080`.
* **Phone, installable app icon:** host the folder on any static host (Netlify Drop etc.) *without* the `quran-data/audio` folder
  (audio is too big for free hosts), open it once online, tap "Add to Home Screen". Then Settings → **Save text, tafsir & search for offline use**.
  Text, translations, tafsir and the Ayah Finder then work in airplane mode. Audio streams online, or use Path B for on-device audio.
* **Phone, everything incl. audio, zero internet (Android):** copy the whole folder to the phone, run it with Termux
  (`pkg install python && cd storage/shared/sakeenah-app && python -m http.server 8080`), open `http://localhost:8080`.

## How the Ayah Finder works (all on-device)
1. Your words (English / اردو / العربية / transliteration like *sabr*) are normalised and stemmed; typos are repaired ("pateince" → patience).
2. A multilingual concept lexicon (~120 concepts) adds related words, so **"jihad"** also searches *strive, struggle, mujahid, جہاد, جاهدوا, قتال…*.
3. BM25 ranking runs over the Arabic text, both translations **and** all five tafsirs. Exact typed words outrank synonyms; multi-word queries must cover every word.
4. Every result shows **why it matched**: the highlighted words in the translation/Arabic, and the actual passage from each tafsir that discusses it.
   Commentary shared by several ayahs is labelled ("shared commentary on 2:190–193") and credited conservatively.
Also accepts `2:255`, `2:255-257`, and names like *Ayat al-Kursi*.

*Honest limits:* it is a keyword + concept search with grounded evidence, not a scholar. It will not catch an idea expressed with words that are
neither in the text, the tafsirs, nor the lexicon. Please verify matters of guidance with a trusted scholar.

## Rebuilding the data (optional)
`node tools/build-data.mjs` re-downloads the sources and rebuilds `quran-data/`. `node tools/test-search.mjs "patience" "جہاد"` tests the search engine from the terminal.

## Sources & licences
Text/translations: npm `quran-json` (CC-BY-4.0; Uthmani text from The Noble Qur'an Encyclopedia, Saheeh International and Maududi via Tanzil).
Tafsir: github.com/spa5k/tafsir_api (from qul.tarteel.ai / altafsir.com). Audio: everyayah.com. Fonts: SIL OFL 1.1.

---
## v1.3 additions
* **Bookmarks, notes, continue reading** · **Khatm planner** · **Hifz mode** (repeat range, slow speed, hide text) · **Share ayah as image**
* **Daily ayah** · **Hisn al-Muslim** (132 chapters, Arabic) · **40 Hadith Nawawi** (Arabic + English) · **99 Names** (+ Urdu meanings, quiz)
* **Zakat calculator** · **Islamic events** (+ reminders) · **Prayer stats & qada** · **Arabic font / size settings**
* **Player:** repeat (ayah / surah), sleep timer. **Android app only:** adhan sound from a foreground service, vibrate-during-prayer,
  home-screen widget, share-as-image, audio keep-alive. Adhan files (21, from islamcan.com, no reciter names listed) are downloaded
  on the phone via Settings → Adhan → ⬇ Use.
* Data in `data/`: rebuild with `python3 tools/build-content.py <folder-with-sources>`.
* **Fix:** data now persists on-device (the earlier code relied on a storage API that only existed in the original host).
