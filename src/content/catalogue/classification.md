---
# Rules that classify texts which come without a usable category: mainly GRETIL's, which GRETIL files only as Buddhist
# religious literature or philosophy. DSBC's and SARIT's categories (source-categories.md) are used first, and
# categories.md places single works, so put one-off corrections there.
#
# The rules are tried from the top; the first that matches wins, so their order matters.
#   title    one of these is in the title (matched in lower case, with GRETIL's catalogue title)
#   author   or: one of these is in the author's name; a rule may give `title`, `author` or both (either is enough)
#   and      and also one of these is in the title
#   not      and none of these is
#   section  only for texts of this GRETIL section
#   category the MEOBTIS category; `vinaya` sorts the text by the `vinaya` rules below; `none` leaves it unclassified
# Each entry is a regular expression. Write it in single quotes. `(?!\p{L})` means "the word ends here".
rules:
  # Hymns
  - category: verse/stotra-bodhisattva
    title: &hymn ['stotra', 'stava', 'stuti', 'stutiḥ', 'stotr', 'daṇḍaka', 'aṣṭaka\b', 'śataka', 'śatka', 'pañcāśik', 'gāthā']
    not: &notHymn ['śarīrārthagāthā', 'śatagāthā', 'gurupañcāśik', 'catuḥśatak', 'avadāna', 'sūtra']
    and: ['avalokit', 'lokeśvar', 'mañjuśr', 'mañjughoṣ', 'vāgīśvar', 'bodhisattv']
  - category: verse/stotra-deity
    title: *hymn
    not: *notHymn
    and: ['tār[āa]', 'prajñāpāramit', 'vajrayogin', 'heruka', 'saṃvara', 'nairātm', 'vasudhār', 'hārīt', 'mahākāla', 'kurukull', 'uṣṇīṣa', 'devī']
  - category: verse/stotra-buddha
    title: *hymn
    not: *notHymn

  # Vinaya (the Mahāvastu is read with the avadānas, below)
  - category: vinaya
    title: ['vinaya', 'prātimokṣ', 'karmavāc', 'karmavāk', 'abhisamācārik', '(?<!mahā)-vastu', '(?<!mahā-?)vastu(?!\p{L})', '(?<!mahā)vastu \[', 'upasa[mṃ]pad', 'poṣadh', 'pravāraṇ']
    not: ['bodhisattvaprātimokṣ']

  # Tantra
  - category: tantra/tantra-commentary
    title: ['ṭīkā', 'pañjikā', 'vṛtti', 'ṭippaṇ', 'vivṛti', 'vyākhyā', 'commentary', 'comm\. on']
    and: ['tantra', 'hevajra', 'saṃvara', 'guhyasamāja', 'kālacakra', 'sekoddeś', 'nāmasaṃgīti']
  - category: tantra/sadhana
    title: ['sādhana', 'maṇḍala', 'yogāval', 'vajrāval', 'kriyāsaṃgrah', 'kriyāsamuccay', 'abhiṣek', 'homa', 'pūjāvidhi', 'vidhi\b', 'vidhiḥ', '(?<!pari)kalpa\b', 'pratiṣṭh', 'kramaḥ', 'krama\b', 'pañcakrama', 'piṇḍīkrama', 'advayasiddhi', 'jñānasiddhi', 'prajñopāyaviniścaya', 'sekoddeś', 'caryāmelā', 'cittaviśuddhi', 'guhyasiddhi', 'tattvajñānasaṃsiddhi', 'ādikarm']
  - category: tantra/tantras
    title: ['tantra\b', 'tantram', 'tantraḥ', 'tantrarāja', 'catuṣpīṭha', 'hevajra', 'guhyasamāja', 'cakrasaṃvar', 'kālacakra', 'abhidhānottara', 'mahākālatantra', 'vajraḍāka']
  - category: tantra/giti
    title: ['dohā', 'dohakoṣa', 'caryāgīti', 'gīti']

  # Sūtra literature
  - category: sutra/early-discourses
    title: ['āgama', 'saṃyukta', 'dharmapada', 'udānavarga', 'nidāna', 'karmavibhaṅga']
  - category: tantra/dharani
    title: ['pratisarā', 'pramardanī', 'mantrānusāriṇī', 'śītavatī', 'sitātapatr', 'pañcarakṣ']
  - category: sutra/prajnaparamita
    title: ['prajñāpāramitā']
    not: ['piṇḍārtha', 'kārikā', 'ālaṃkāra', 'ālaṅkāra', 'ālokā', 'vṛtti', 'ṭīkā', 'vivaraṇ', 'pañjikā', 'samāsa', 'saptati', 'upadeś', 'śāstra']
  - category: sastra/prajnaparamita-sastra
    title: ['abhisamayālaṃk', 'abhisamayālaṅk', 'prajñāpāramit']
  - category: tantra/dharani
    title: ['dhāraṇī', 'dharani', 'rakṣā', 'mahāmāyūrī', 'pratisarā', 'uṣṇīṣavijay', 'hṛdaya\b', 'hṛdayaṃ', 'hṛdayasūtra', 'hrdayasutra']
    not: ['pratītyasamutpādahṛdaya', 'upāyahṛdaya']
  - category: narratives/jataka
    title: ['jātaka']
  - category: narratives/avadana
    title: ['vadān', 'vratakath', 'vrata', 'kathā(?!\p{L})', 'māl[āa](?!\p{L})', 'ratnamālā', 'mahā-?vastu']
    # A parikathā is a treatise (Nāgārjuna's Bhavasaṅkrāntiparikathā), and the Ālokamālā is one too.
    not: ['nispannayog', 'niṣpannayog', 'niṣpaṇṇayog', 'parikathā', 'ālokamāl']
  - category: verse/kavya
    title: ['buddhacarit', 'siddhārthacarit']
  - category: sutra/buddha-life
    title: ['lalitavistara']

  # Śāstra, by author or subject
  - category: sastra/pramana
    author: ['dharmakīrti', 'dignāga', 'diṅnāga', 'dharmottara', 'arcaṭa', 'durveka', 'ratnakīrti', 'jitāri', 'jñānaśrīmitra', 'mokṣākaragupta', 'prajñākaragupta', 'śaṅkaranandana', 'paṇḍitāśoka', 'vidyākaraśānti', 'śākyabuddhi', 'vinītadeva', 'karṇakagomin', 'manorathanandin', 'devendrabuddhi', 'haribhadrasūri']
    title: ['pramāṇ', 'nyāya', 'hetu', 'tarka', 'apoha', 'kṣaṇabhaṅga', 'vyāpti', 'sambandhaparīkṣ', 'santānāntara', 'saṃtānāntara', 'avayavinirākaraṇ', 'sāmānyadūṣaṇ', 'vādanyāya', 'vādarahasya', 'udayananirākaraṇ']
  - category: sastra/abhidharma
    title: ['abhidharm', 'dharmaskandha', 'kośa', 'satyasiddhi', 'pañcaskandha', 'dharmasaṃgraha', 'dharmasaṅgraha', 'arthaviniścaya']
  # The Madhyamaka authors come before the Yogācāra titles: Candrakīrti's commentary on the Catuḥśataka has "yogācāra" in
  # its title.
  - category: sastra/madhyamaka
    author: &madhyamaka ['nāgārjuna', 'āryadeva', 'candrakīrti', 'śāntideva', 'bhāviveka', 'prajñākaramati']
  - category: sastra/yogacara
    author: ['vasubandhu', 'asaṅga', 'asanga', 'sthiramati', 'maitreyanātha', 'maitreya']
    title: ['yogācār', 'vijñapti', 'triṃśikā', 'viṃśatikā', 'viṃśikā', 'trisvabhāva', 'madhyāntavibhāg', 'sūtrālaṃkār', 'sūtrālaṅkār', 'bodhisattvabhūmi', 'śrāvakabhūmi', 'ālambanaparīkṣ', 'ratnagotravibhāg', 'dharmadhātugarbha']
  - category: sastra/madhyamaka-yogacara
    author: ['śāntarakṣita', 'kamalaśīla', 'atiśa', 'dīpaṅkaraśrījñāna', 'dīpaṃkaraśrījñāna']
    title: ['tattvasaṃgrah', 'bhāvanākram', 'madhyamakāloka', 'madhyamakālaṃkār', 'bodhipathapradīp', 'dīpaṅkar', 'dipankar', 'atiśa']
  - category: sastra/madhyamaka
    title: ['madhyamak', 'śūnyatā', 'vigrahavyāvart', 'yuktiṣaṣṭik', 'ratnāvalī', 'bodhicaryāvatār', 'śikṣāsamuccay', 'catuḥśatak', 'prasannapad', 'bodhicittavivaraṇ', 'pratītyasamutpādahṛday', 'mahāyānaviṃśik', 'bhavasaṃkrānti', 'bhavasaṅkrānti', 'śālistamb']
  - category: sastra/lekha
    title: ['lekha', 'suhṛllekh']

  # The remaining sūtras; in the philosophy section such a title is left unclassified.
  - category: none
    section: Buddhist Philosophy
    title: &sutra ['sūtra', 'sutra', 'parivarta', 'nirdeśa', 'vyākaraṇa', 'paripṛcchā', 'paryāya', 'vyūha', 'samādhirāj', 'laṅkāvatār', 'lankavatar', 'suvarṇaprabhās', 'saddharmapuṇḍarīk']
  - category: sutra/mahayana-sutra
    title: *sutra

# Vinaya texts (those of DSBC's Vinayapiṭaka, and the `vinaya` rule above): the first rule that matches the title; the
# last, without `title`, takes the rest.
vinaya:
  - category: vinaya/vinayavastu
    title: ['vastu']
  - category: vinaya/pratimoksa
    title: ['prātimokṣa', 'pratimoksa', 'karmavāc', 'karmavāk', 'upasa[mṃ]pad', 'poṣadha', 'posadha', 'pravāraṇā']
  - category: vinaya/vinaya-other
---
