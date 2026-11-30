// MEOBTIS taxonomy: group → category (one page each) → optional section (heading within a page).
// Groups and categories are listed in display order.

import { listContent } from '../../src/lib/content.mjs';

/** Groups and their categories, in the order shown: edit them in src/content/categories (one file per group). */
export const TAXONOMY = listContent('categories').map(({ id, data, body }) => ({
	id,
	label: data.label,
	description: body,
	categories: data.categories.map((c) => ({ id: c.id, label: c.label, description: c.description })),
}));

export const CATEGORY_IDS = new Set(TAXONOMY.flatMap((g) => g.categories.map((c) => `${g.id}/${c.id}`)));

/** ASCII key for a DSBC category name: "yoginītantraṭīkā" / "yoginītantraṭikā" → "yoginitantratika". */
const fold = (s) =>
	s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

const TANTRA_CLASSES = {
	kriyatantra: 'Kriyā tantra',
	kriyatantratika: 'Kriyā tantra',
	yogatantra: 'Yoga tantra',
	yogottaratantra: 'Yogottara tantra',
	yogottaratantratika: 'Yogottara tantra',
	mahayogatantratika: 'Mahāyoga tantra',
	yoginitantra: 'Yoginī tantra',
	yoginitantratika: 'Yoginī tantra',
	anuttarayogatantra: 'Anuttarayoga tantra',
	advayatantratika: 'Advaya tantra',
	sahajayana: 'Sahajayāna',
	tantradarsana: 'Tantric thought',
};

const BUDDHA_HYMNS = ['sakyamuni', 'bhagavatstutih', 'saptabuddha', 'pancabuddha', 'adibuddha', 'sarvatathagata', 'triratna', 'svayambhu', 'caityabhattaraka', 'vajrasana', 'dharmadhatu', 'madhyamaka', 'pandita'];
const BODHISATTVA_HYMNS = ['avalokitesvara', 'manjusri', 'vagisvara', 'vajrapani', 'akasagarbha', 'astamahabodhisattva', 'bodhisattvacarya'];

/** Section heading for a DSBC stotra sub-category, e.g. "avalokiteśvara" → "Avalokiteśvara". */
const stotraSection = (s) => s[0].toUpperCase() + s.slice(1).replace(/ṁ/g, 'ṃ');

const SUTRA_PITAKA = {
	agama: 'sutra/agama',
	caturagama: 'sutra/agama',
	nirdesa: 'sutra/mahayana-sutra',
	mahayanasutra: 'sutra/mahayana-sutra',
	prajnaparamita: 'sutra/prajnaparamita',
	dharani: 'sutra/dharani',
	avadana: 'sutra/avadana',
	jataka: 'sutra/jataka',
	pramana: 'sastra/pramana',
};

const SASTRA_PITAKA = {
	abhidharma: 'sastra/abhidharma',
	kosa: 'sastra/abhidharma',
	sautrantika: 'sastra/abhidharma',
	madhyamaka: 'sastra/madhyamaka',
	yogacara: 'sastra/yogacara',
	madhyamakayogacara: 'sastra/madhyamaka-yogacara',
	pramana: 'sastra/pramana',
	hetuvidya: 'sastra/pramana',
	prajnaparamita: 'sastra/prajnaparamita-sastra',
	lekha: 'sastra/lekha',
	vinaya: 'vinaya/vinaya-other',
	vividha: 'other/miscellaneous',
	darsana: 'tantra/sadhana',
	svestadevata: 'tantra/sadhana',
	yogottaratantra: 'tantra/tantras',
	advayatantratika: 'tantra/tantra-commentary',
	mahayogatantratika: 'tantra/tantra-commentary',
	yogottaratantratika: 'tantra/tantra-commentary',
	yoginitantratika: 'tantra/tantra-commentary',
	dharmadhatudarsanagitih: 'tantra/giti',
	kavya: 'literature/kavya',
	nataka: 'literature/nataka',
	niti: 'literature/niti',
	vyakarana: 'sciences/vyakarana',
	alamkara: 'sciences/alamkara',
	alankara: 'sciences/alamkara',
	jyotihsastra: 'sciences/jyotisa',
	cikitsavidya: 'sciences/cikitsa',
	silpasastra: 'sciences/silpa',
	adhunatana: 'other/modern',
};

/**
 * Map a DSBC category path (romanised, e.g. ["sūtrapiṭaka", "tantra", "yoga tantra"])
 * to { category, section? } in the MEOBTIS taxonomy. Returns null for the Vinayapiṭaka
 * (classified per text by classifyVinaya) and for unknown categories.
 */
export function mapDsbcCategory(parts) {
	const [pitaka, cat = '', sub = ''] = parts.map(fold);
	if (pitaka === 'sutrapitaka') {
		if (cat === 'tantra') return { category: 'tantra/tantras', section: TANTRA_CLASSES[fold(sub)] ?? 'Other tantras' };
		return SUTRA_PITAKA[cat] ? { category: SUTRA_PITAKA[cat] } : null;
	}
	if (pitaka === 'sastrapitaka') {
		if (cat === 'stotra') {
			const section = sub ? stotraSection(parts[2].normalize('NFC')) : undefined;
			if (BUDDHA_HYMNS.includes(sub)) return { category: 'stotra/stotra-buddha', section };
			if (BODHISATTVA_HYMNS.includes(sub)) return { category: 'stotra/stotra-bodhisattva', section };
			return { category: 'stotra/stotra-deity', section };
		}
		const category = SASTRA_PITAKA[cat];
		if (!category) return null;
		return TANTRA_CLASSES[cat] ? { category, section: TANTRA_CLASSES[cat] } : { category };
	}
	return null;
}

export const isVinayaPitaka = (parts) => fold(parts[0] ?? '') === 'vinayapitaka';

/** Vinaya sub-category from a title. */
export function classifyVinaya(title) {
	const t = title.toLowerCase();
	if (/vastu/.test(t)) return { category: 'vinaya/vinayavastu' };
	if (/prātimokṣa|pratimoksa|karmavāc|karmavāk|upasampad|poṣadha|posadha|pravāraṇā/.test(t))
		return { category: 'vinaya/pratimoksa' };
	return { category: 'vinaya/vinaya-other' };
}

/** Map the category a SARIT text carries in its front matter to the MEOBTIS taxonomy. */
export function mapSaritCategory(category) {
	switch (category) {
		case 'Buddhist Epistemology and Logic':
			return { category: 'sastra/pramana' };
		case 'Buddhist Philosophy':
			return { category: 'sastra/madhyamaka-yogacara' };
		case 'Buddhist Tantra':
			return { category: 'tantra/sadhana' };
		case 'Poetics':
			return { category: 'sciences/alamkara' };
		case 'Buddhist Literature':
			return { category: 'literature/kavya' };
		default:
			return null;
	}
}
