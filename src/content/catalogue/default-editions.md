---
# The best edition of a work: the one the Read button opens. Changes only which edition comes first.
best:
  # More complete than the edition the default order gives
  # Catuṣpariṣatsūtra: Vargas E and 1–21 with restorations marked; DSBC and BDRC have only E, unmarked
  - "titus:cps"
  # Buddhacarita: to the end of canto 17 (also readable: GRETIL's first file is coded for analysis)
  - "titus:bcar"
  # Hayagrīvavidyā: the manuscript and the xylograph texts
  - "titus:hayagriv"
  # Caryāmelāpakapradīpa: Wedemeyer's full text
  - "sarit:caryamelapakapradipa"
  # Jātinirākṛti: Bühnemann's edition
  - "sarit:jitari-jatinirakrti"
  # the whole sūtra with its setting (Giunta)
  - "gretil:sa_dhvajAgrakeyUrAdhAriNI-alt"
  # Davidson's edition, with the concluding prose
  - "gretil:sa_maJjuzrInAmasaMgIti-alt"
  # Kimura I–VIII, not the leaves from Anurādhapura
  - "gretil:sa_paJcaviMzatisAhasrikA-prajJApAramitA1-8"
  # Śatasāhasrikā: Part I, from the beginning
  - "gretil:sa_zatasAhasrikAprajJApAramitA-1"
  # Ratnāvalī: all five chapters, from the complete manuscript
  - "nagarjuna:ratnavali-phurtsham"
  # Braarvig: transliteration and reconstruction, in order
  - "schoyen:sarvadharmapravrttinirdesa"
  # Santānāntarasiddhiṭīkā: Vinītadeva's commentary in full
  - "bdrc:PE57C5CC9"
  # Maitreyavyākaraṇa: all the verses from the first (the other GRETIL file opens at verse 31)
  - "gretil:sa_maitreyavyAkaraNa-alt"
  # A newer critical edition of the same extent
  - "nagarjuna:mulamadhyamakakarika-ye-2011"
  # Yaita 2005
  - "sarit:tarkarahasya"
  # As complete, and readable as continuous text (no split compounds, input notes or page markers in the text)
  - "gretil:sa_prajJApAramitAhRdayasUtrasaMkSiptamAtRkA"
  - "gretil:sa_arcaTa-hetubinduTIkA"
  - "sarit:dharmottarapradipa-iast"
  # Hetubindu
  - "dsbc:288"
  # Nyāyabindu
  - "dsbc:294"
  # Vādanyāya
  - "dsbc:308"
  # Śikṣāsamuccaya
  - "dsbc:269"
  # Sukhāvatīvyūha, the longer sūtra: the numbered sections of Vaidya’s edition
  - "dsbc:59"
  # Sambandhaparīkṣā: the twenty-five kārikās
  - "dsbc:919"
  # Śārdūlakarṇāvadāna
  - "titus:sardulak"

# Editions put first before anything else is decided (this can also change the work’s title, author and labels).
primary:
  # Pratītyasamutpādavibhaṅgasūtra: Chung’s input, with the manuscript readings; it gives the work its title
  - "gretil:sa_pratItyasamutpAdavibhaGgasUtra"
  # Ekādaśamukhahṛdaya: the readable text, not the re-edition with its markup and notes
  - "gretil:sa_ekAdazamukha"
  # Hidas 2012, rather than the older Pañcarakṣā edition
  - "gretil:sa_mahApratisarAmahAvidyArAjJI"
  # not the Pratyakṣalakṣaṇa chapter
  - "gretil:sa_tarkarahasya"
  # all four chapters
  - "gretil:sa_pramANavArttika"
---

# Default editions

The **Read** button opens a work's first edition. By default the order follows the sources (see src/content/sources). List an edition here to put it first. Under `best`, list one edition per work, chosen by comparing the texts: how complete, then how readable. Use `primary` where the default order would put a part, an excerpt or a commentary ahead of the fullest edition.

An edition is named "`<source>:<id>`", as in its reader address `/read/<source>/<id>/`. After editing, run `pnpm run catalog` (add `--offline` to use the sources already fetched); the deployed site rebuilds the catalogue on every push.
