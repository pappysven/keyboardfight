/**
 * Conjugaison française, calculée sur l'appareil (D-038). Règles pures.
 *
 * Temps pris en charge : futur de l'indicatif. Les autres temps s'ajouteront dans TENSES.
 * Les tables ci-dessous sont de la grammaire française, pas une liste de l'enfant : les
 * listes de verbes à réviser restent saisies dans l'espace parent et stockées en local.
 */

import type { Tense } from '../data/types';

export type { Tense };

export const TENSES: readonly Tense[] = ['futur-indicatif'];

export const TENSE_LABELS: Record<Tense, string> = {
  'futur-indicatif': 'Futur de l’indicatif',
};

/** Personnes : 0 je, 1 tu, 2 il/elle/on, 3 nous, 4 vous, 5 ils/elles. */
export type Person = 0 | 1 | 2 | 3 | 4 | 5;
export const PERSONS: readonly Person[] = [0, 1, 2, 3, 4, 5];

const FUTURE_ENDINGS: Record<Person, string> = { 0: 'ai', 1: 'as', 2: 'a', 3: 'ons', 4: 'ez', 5: 'ont' };

/** Verbes impersonnels : seulement « il ». */
const IMPERSONAL = new Set(['falloir', 'pleuvoir']);

/**
 * Radicaux irréguliers du futur. Clé = infinitif exact, ou fin d'infinitif précédée de « * »
 * (« *venir » couvre devenir, revenir, prévenir…). La plus longue fin l'emporte.
 */
const FUTURE_STEMS: Record<string, string> = {
  être: 'ser',
  avoir: 'aur',
  aller: 'ir',
  '*faire': 'fer',
  pouvoir: 'pourr',
  vouloir: 'voudr',
  savoir: 'saur',
  devoir: 'devr',
  redevoir: 'redevr',
  '*cevoir': 'cevr',
  // voir et ses composés, sauf prévoir et pourvoir (réguliers au futur)
  '*voir': 'verr',
  prévoir: 'prévoir',
  pourvoir: 'pourvoir',
  '*venir': 'viendr',
  '*tenir': 'tiendr',
  falloir: 'faudr',
  '*valoir': 'vaudr',
  pleuvoir: 'pleuvr',
  '*mouvoir': 'mouvr',
  '*asseoir': 'assiér',
  '*courir': 'courr',
  mourir: 'mourr',
  '*envoyer': 'enverr',
  '*cueillir': 'cueiller',
  '*quérir': 'querr',
};

/** -eler / -eter qui prennent « è » au lieu de doubler la consonne. */
const E_GRAVE_ELER_ETER = new Set([
  'acheter', 'racheter', 'crocheter', 'fureter', 'haleter', 'corseter',
  'geler', 'congeler', 'dégeler', 'surgeler', 'peler', 'harceler', 'modeler',
  'remodeler', 'marteler', 'ciseler', 'démanteler', 'écarteler', 'celer', 'déceler', 'receler',
]);

/** Verbes à h aspiré : pas d'élision du pronom réfléchi (« je me hâterai »). */
const H_ASPIRE = new Set(['hâter', 'hausser', 'hisser', 'heurter', 'hurler', 'hanter', 'harceler', 'haïr', 'hacher']);

function irregularStem(infinitive: string): string | null {
  const exact = FUTURE_STEMS[infinitive];
  if (exact !== undefined) return exact;
  let best: { suffix: string; stem: string } | null = null;
  for (const [key, stem] of Object.entries(FUTURE_STEMS)) {
    if (!key.startsWith('*')) continue;
    const suffix = key.slice(1);
    if (infinitive.endsWith(suffix) && (best === null || suffix.length > best.suffix.length)) {
      best = { suffix, stem };
    }
  }
  if (best === null) return null;
  return infinitive.slice(0, infinitive.length - best.suffix.length) + best.stem;
}

/** Radical du futur d'un verbe en -er : è devant e muet, doublement pour -eler/-eter, -oyer/-uyer en -oie/-uie. */
function erStem(infinitive: string): string {
  if (/[ou]yer$/.test(infinitive)) return infinitive.slice(0, -3) + 'ier';
  // e muet + une consonne (ou vr, br, tr, dr) + er : lever, mener, acheter, appeler, jeter, sevrer…
  const m = /e([bcdfgjklmnpqstvz]|vr|br|tr|dr)er$/.exec(infinitive);
  if (m && m.index > 0) {
    const consonant = m[1] ?? '';
    const before = infinitive.slice(0, m.index);
    if ((consonant === 'l' || consonant === 't') && !E_GRAVE_ELER_ETER.has(infinitive)) {
      return `${before}e${consonant}${consonant}er`; // appellerai, jetterai
    }
    return `${before}è${consonant}er`; // lèverai, achèterai
  }
  return infinitive;
}

/** Radical du futur, ou null si le verbe n'est pas pris en charge. */
export function futureStem(infinitive: string): string | null {
  const irregular = irregularStem(infinitive);
  if (irregular !== null) return irregular;
  if (infinitive.endsWith('oir')) return null; // -oir non listés : non pris en charge
  if (infinitive.endsWith('er')) return erStem(infinitive);
  if (infinitive.endsWith('ir')) return infinitive;
  if (infinitive.endsWith('re')) return infinitive.slice(0, -1);
  return null;
}

/** Un verbe saisi par le parent, découpé. */
export interface ParsedVerb {
  /** Forme normalisée : « se laver », « s'amuser », « finir ». */
  text: string;
  /** Infinitif sans pronom réfléchi. */
  infinitive: string;
  pronominal: boolean;
}

const VERB_PATTERN = /^[a-zàâäéèêëîïôöùûüÿçœæ-]+$/;

/**
 * Normalise et valide un verbe saisi par le parent : NFC, minuscules, espaces réduits,
 * apostrophe droite, « se » / « s' » accepté. Null si ce n'est pas un verbe pris en charge.
 */
export function parseVerb(input: string): ParsedVerb | null {
  const text = input
    .normalize('NFC')
    .toLocaleLowerCase('fr-FR')
    .replace(/[’ʼ‘]/g, "'")
    .trim()
    .replace(/\s+/g, ' ');
  let infinitive = text;
  let pronominal = false;
  if (text.startsWith('se ')) {
    infinitive = text.slice(3);
    pronominal = true;
  } else if (text.startsWith("s'")) {
    infinitive = text.slice(2);
    pronominal = true;
  }
  if (!VERB_PATTERN.test(infinitive) || infinitive.length < 2 || infinitive.length > 30) return null;
  if (futureStem(infinitive) === null) return null;
  // Forme canonique du réfléchi : élision devant voyelle ou h muet.
  const canonical = pronominal ? `${startsWithVowelSound(infinitive) ? "s'" : 'se '}${infinitive}` : infinitive;
  return { text: canonical, infinitive, pronominal };
}

function startsWithVowelSound(word: string): boolean {
  if (H_ASPIRE.has(word)) return false;
  return /^[aàâäeéèêëiîïoôöuùûüyœæh]/.test(word);
}

/** Personnes possibles pour ce verbe (impersonnels : seulement il). */
export function personsFor(verb: ParsedVerb): readonly Person[] {
  return IMPERSONAL.has(verb.infinitive) ? [2] : PERSONS;
}

const REFLEXIVE: Record<Person, string> = { 0: 'me', 1: 'te', 2: 'se', 3: 'nous', 4: 'vous', 5: 'se' };

/**
 * Variantes admises du radical du futur (D-039), en plus du radical traditionnel :
 * - é devant consonne(s) + er : cèderai (réforme de 1990) ;
 * - -ayer : paierai ;
 * - -eler / -eter qui doublent la consonne : è aussi admis (épèlerai), sauf appeler et jeter et leurs composés ;
 * - asseoir : assoirai.
 */
export function futureStemVariants(infinitive: string): string[] {
  const out: string[] = [];
  if (infinitive.endsWith('asseoir')) out.push(`${infinitive.slice(0, -'asseoir'.length)}assoir`);
  if (infinitive.endsWith('er') && irregularStem(infinitive) === null) {
    const acute = /é([bcdfgjklmnpqrstvz]|br|cr|dr|gr|tr|vr|gn|gl|pl|ch|th)er$/.exec(infinitive);
    if (acute) out.push(`${infinitive.slice(0, acute.index)}è${acute[1] ?? ''}er`);
    if (infinitive.endsWith('ayer')) out.push(`${infinitive.slice(0, -3)}ier`);
    const doubled = /e(l|t)er$/.exec(infinitive);
    if (
      doubled &&
      !E_GRAVE_ELER_ETER.has(infinitive) &&
      !infinitive.endsWith('appeler') &&
      !infinitive.endsWith('jeter') &&
      erStem(infinitive) !== infinitive
    ) {
      out.push(`${infinitive.slice(0, doubled.index)}è${doubled[1] ?? ''}er`);
    }
  }
  return out;
}

function withPronoun(verb: ParsedVerb, person: Person, form: string): string {
  if (!verb.pronominal) return form;
  const refl = REFLEXIVE[person];
  const elide = person !== 3 && person !== 4 && startsWithVowelSound(verb.infinitive);
  return elide ? `${refl.charAt(0)}'${form}` : `${refl} ${form}`;
}

/** Forme conjuguée à taper (sans le pronom sujet ; avec le pronom réfléchi s'il y en a un). */
export function conjugate(verb: ParsedVerb, tense: Tense, person: Person): string {
  return conjugateAll(verb, tense, person)[0] ?? verb.infinitive;
}

/** Toutes les orthographes acceptées, la traditionnelle en premier (D-039). */
export function conjugateAll(verb: ParsedVerb, tense: Tense, person: Person): string[] {
  switch (tense) {
    case 'futur-indicatif': {
      const stem = futureStem(verb.infinitive) ?? verb.infinitive;
      const stems = [stem, ...futureStemVariants(verb.infinitive)];
      const forms = stems.map((s) => withPronoun(verb, person, s + FUTURE_ENDINGS[person]));
      return [...new Set(forms)];
    }
  }
}

/** Rappel de la règle, affiché avant de jouer (D-039). */
export const TENSE_RULES: Record<Tense, { title: string; lines: string[] }> = {
  'futur-indicatif': {
    title: 'Futur de l’indicatif',
    lines: [
      'On part de l’infinitif et on ajoute : -ai, -as, -a, -ons, -ez, -ont.',
      'Verbes en -re : on enlève le e. Prendre → je prendrai.',
      'Attention aux irréguliers : être → je serai, avoir → j’aurai, aller → j’irai, faire → je ferai, venir → je viendrai, voir → je verrai, pouvoir → je pourrai.',
      'Tu tapes seulement le verbe, sans le pronom : « tu · finir » → finiras.',
    ],
  },
};

/** Pronom sujet affiché dans la consigne. `rng` choisit entre il/elle/on et ils/elles. */
export function subjectPronoun(verb: ParsedVerb, person: Person, rng: () => number): string {
  if (IMPERSONAL.has(verb.infinitive)) return 'il';
  switch (person) {
    case 0:
      return 'je';
    case 1:
      return 'tu';
    case 2:
      return ['il', 'elle', 'on'][Math.floor(rng() * 3)] ?? 'il';
    case 3:
      return 'nous';
    case 4:
      return 'vous';
    case 5:
      return ['ils', 'elles'][Math.floor(rng() * 2)] ?? 'ils';
  }
}

/** Découpe la saisie du parent : verbes valides (dédoublonnés) et saisies refusées. */
export function parseVerbsInput(text: string): { verbs: string[]; rejected: string[] } {
  const verbs: string[] = [];
  const rejected: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    if (raw.trim() === '') continue;
    const parsed = parseVerb(raw);
    if (parsed === null) rejected.push(raw.trim());
    else if (!verbs.includes(parsed.text)) verbs.push(parsed.text);
  }
  return { verbs, rejected };
}
