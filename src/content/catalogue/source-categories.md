---
# How the categories that DSBC and SARIT give their texts map to the MEOBTIS categories (src/content/categories).
# A change for one work only goes in categories.md instead; that file wins over these tables.
#
# DSBC names are written as bare lower-case letters: "śāstrapiṭaka › yoginītantraṭīkā" is `yoginitantratika`.
dsbc:
  # Categories of the Sūtrapiṭaka. Its "tantra" category is sorted into the tantra classes below.
  sutrapitaka:
    agama: sutra/agama
    caturagama: sutra/agama
    nirdesa: sutra/mahayana-sutra
    mahayanasutra: sutra/mahayana-sutra
    prajnaparamita: sutra/prajnaparamita
    dharani: sutra/dharani
    avadana: sutra/avadana
    jataka: sutra/jataka
    pramana: sastra/pramana
  # Categories of the Śāstrapiṭaka. Its "stotra" category is sorted by the hymn lists below.
  sastrapitaka:
    abhidharma: sastra/abhidharma
    # Lexica; the few anthologies filed here are placed one by one in categories.md.
    kosa: sciences/vyakarana
    sautrantika: sastra/abhidharma
    madhyamaka: sastra/madhyamaka
    yogacara: sastra/yogacara
    madhyamakayogacara: sastra/madhyamaka-yogacara
    pramana: sastra/pramana
    hetuvidya: sastra/pramana
    prajnaparamita: sastra/prajnaparamita-sastra
    lekha: sastra/lekha
    vinaya: vinaya/vinaya-other
    vividha: other/miscellaneous
    darsana: tantra/sadhana
    svestadevata: tantra/sadhana
    yogottaratantra: tantra/tantras
    advayatantratika: tantra/tantra-commentary
    mahayogatantratika: tantra/tantra-commentary
    yogottaratantratika: tantra/tantra-commentary
    yoginitantratika: tantra/tantra-commentary
    dharmadhatudarsanagitih: tantra/giti
    kavya: literature/kavya
    nataka: literature/nataka
    niti: literature/niti
    vyakarana: sciences/vyakarana
    alamkara: sciences/alamkara
    alankara: sciences/alamkara
    jyotihsastra: sciences/jyotisa
    cikitsavidya: sciences/cikitsa
    silpasastra: sciences/silpa
    adhunatana: other/modern
  # The section heading of a tantra class. The order of the headings is `sections` in pages/category.md.
  tantraClasses:
    kriyatantra: Kriyā tantra
    kriyatantratika: Kriyā tantra
    yogatantra: Yoga tantra
    yogottaratantra: Yogottara tantra
    yogottaratantratika: Yogottara tantra
    mahayogatantratika: Mahāyoga tantra
    yoginitantra: Yoginī tantra
    yoginitantratika: Yoginī tantra
    anuttarayogatantra: Anuttarayoga tantra
    advayatantratika: Advaya tantra
    sahajayana: Sahajayāna
    tantradarsana: Tantric thought
  # The heading for a Sūtrapiṭaka tantra whose class is not in the list above.
  otherTantras: Other tantras
  # Hymns (śāstrapiṭaka › stotra › …): these sub-categories are hymns to the Buddha, those to bodhisattvas; every other
  # sub-category is a hymn to a goddess or deity.
  buddhaHymns:
    - sakyamuni
    - bhagavatstutih
    - saptabuddha
    - pancabuddha
    - adibuddha
    - sarvatathagata
    - triratna
    - svayambhu
    - caityabhattaraka
    - vajrasana
    - dharmadhatu
    - madhyamaka
    - pandita
  bodhisattvaHymns:
    - avalokitesvara
    - manjusri
    - vagisvara
    - vajrapani
    - akasagarbha
    - astamahabodhisattva
    - bodhisattvacarya
# SARIT's `category`, as written in the front matter of its texts.
sarit:
  Buddhist Epistemology and Logic: sastra/pramana
  Buddhist Philosophy: sastra/madhyamaka-yogacara
  Buddhist Tantra: tantra/sadhana
  Poetics: sciences/alamkara
  Buddhist Literature: literature/kavya
---
