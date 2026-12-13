import { describe, expect, it } from 'vitest';
import { conjugate, conjugateAll, parseVerb, parseVerbsInput, personsFor, TENSE_IN_SENTENCE, type ParsedVerb, type Person } from './conjugation';

// Tests de grammaire : verbes du français courant, pas une liste de l'enfant (AGENTS.md).
function v(text: string): ParsedVerb {
  const parsed = parseVerb(text);
  if (!parsed) throw new Error(`verbe refusé : ${text}`);
  return parsed;
}

function all(text: string): string[] {
  return ([0, 1, 2, 3, 4, 5] as Person[]).map((p) => conjugate(v(text), 'futur-indicatif', p));
}

describe('futur de l’indicatif', () => {
  it('1er, 2e et 3e groupes réguliers', () => {
    expect(all('aimer')).toEqual(['aimerai', 'aimeras', 'aimera', 'aimerons', 'aimerez', 'aimeront']);
    expect(all('finir')).toEqual(['finirai', 'finiras', 'finira', 'finirons', 'finirez', 'finiront']);
    expect(conjugate(v('prendre'), 'futur-indicatif', 0)).toBe('prendrai');
    expect(conjugate(v('dire'), 'futur-indicatif', 4)).toBe('direz');
    expect(conjugate(v('connaître'), 'futur-indicatif', 3)).toBe('connaîtrons');
    expect(conjugate(v('partir'), 'futur-indicatif', 5)).toBe('partiront');
  });

  it('verbes irréguliers', () => {
    const cases: [string, string][] = [
      ['être', 'serai'], ['avoir', 'aurai'], ['aller', 'irai'], ['faire', 'ferai'], ['défaire', 'déferai'],
      ['pouvoir', 'pourrai'], ['vouloir', 'voudrai'], ['savoir', 'saurai'], ['devoir', 'devrai'],
      ['recevoir', 'recevrai'], ['voir', 'verrai'], ['revoir', 'reverrai'], ['prévoir', 'prévoirai'],
      ['venir', 'viendrai'], ['devenir', 'deviendrai'], ['tenir', 'tiendrai'], ['obtenir', 'obtiendrai'],
      ['valoir', 'vaudrai'], ['courir', 'courrai'], ['parcourir', 'parcourrai'], ['mourir', 'mourrai'],
      ['envoyer', 'enverrai'], ['renvoyer', 'renverrai'], ['cueillir', 'cueillerai'], ['accueillir', 'accueillerai'],
      ['acquérir', 'acquerrai'], ['asseoir', 'assiérai'], ['émouvoir', 'émouvrai'],
    ];
    for (const [verb, form] of cases) expect(conjugate(v(verb), 'futur-indicatif', 0)).toBe(form);
  });

  it('1er groupe : changements d’orthographe', () => {
    const cases: [string, string][] = [
      ['lever', 'lèverai'], ['mener', 'mènerai'], ['acheter', 'achèterai'], ['geler', 'gèlerai'],
      ['appeler', 'appellerai'], ['jeter', 'jetterai'], ['épeler', 'épellerai'],
      ['nettoyer', 'nettoierai'], ['essuyer', 'essuierai'], ['payer', 'payerai'],
      ['céder', 'céderai'], ['manger', 'mangerai'], ['lancer', 'lancerai'], ['créer', 'créerai'],
      ['exercer', 'exercerai'], ['fermer', 'fermerai'], ['chercher', 'chercherai'], ['entrer', 'entrerai'],
    ];
    for (const [verb, form] of cases) expect(conjugate(v(verb), 'futur-indicatif', 0)).toBe(form);
  });

  it('verbes pronominaux, avec élision devant voyelle', () => {
    expect(all('se laver')).toEqual(['me laverai', 'te laveras', 'se lavera', 'nous laverons', 'vous laverez', 'se laveront']);
    expect(conjugate(v('s’amuser'), 'futur-indicatif', 0)).toBe("m'amuserai");
    expect(conjugate(v('se amuser'), 'futur-indicatif', 1)).toBe("t'amuseras");
    expect(conjugate(v('s\'amuser'), 'futur-indicatif', 3)).toBe('nous amuserons');
    expect(conjugate(v('se hâter'), 'futur-indicatif', 0)).toBe('me hâterai');
  });

  it('impersonnels : seulement « il »', () => {
    expect(personsFor(v('falloir'))).toEqual([2]);
    expect(conjugate(v('falloir'), 'futur-indicatif', 2)).toBe('faudra');
    expect(conjugate(v('pleuvoir'), 'futur-indicatif', 2)).toBe('pleuvra');
  });
});

describe('saisie des verbes', () => {
  it('normalise et dédoublonne', () => {
    expect(parseVerbsInput('Aimer\n  FINIR , aimer; se  laver\ns’amuser')).toEqual({
      verbs: ['aimer', 'finir', 'se laver', "s'amuser"],
      rejected: [],
    });
  });

  it('refuse ce qui n’est pas un verbe pris en charge', () => {
    const { verbs, rejected } = parseVerbsInput('chat\nsurseoir\naimer2\nfinir');
    expect(verbs).toEqual(['finir']);
    expect(rejected).toEqual(['chat', 'surseoir', 'aimer2']);
  });
});

describe('orthographes admises', () => {
  const alts = (text: string, p: Person = 0): string[] => conjugateAll(v(text), 'futur-indicatif', p);

  it('traditionnelle en premier, variantes acceptées', () => {
    expect(alts('céder')).toEqual(['céderai', 'cèderai']);
    expect(alts('préférer')).toEqual(['préférerai', 'préfèrerai']);
    expect(alts('payer')).toEqual(['payerai', 'paierai']);
    expect(alts('asseoir')).toEqual(['assiérai', 'assoirai']);
    expect(alts('épeler')).toEqual(['épellerai', 'épèlerai']);
    expect(alts('se rappeler', 1)).toEqual(['te rappelleras']);
  });

  it('pas de variante quand il n’y en a pas', () => {
    for (const verb of ['appeler', 'jeter', 'acheter', 'aimer', 'finir', 'être', 'créer', 'protéger']) {
      expect(alts(verb).length).toBe(verb === 'protéger' ? 2 : 1);
    }
  });
});

describe('imparfait de l’indicatif', () => {
  const imp = (text: string, p: Person = 0): string => conjugate(v(text), 'imparfait-indicatif', p);
  const allImp = (text: string): string[] => ([0, 1, 2, 3, 4, 5] as Person[]).map((p) => imp(text, p));

  it('terminaisons et 1er, 2e groupes', () => {
    expect(allImp('aimer')).toEqual(['aimais', 'aimais', 'aimait', 'aimions', 'aimiez', 'aimaient']);
    expect(allImp('finir')).toEqual(['finissais', 'finissais', 'finissait', 'finissions', 'finissiez', 'finissaient']);
    expect(imp('aller')).toBe('allais');
  });

  it('être, seul vrai irrégulier, et avoir', () => {
    expect(allImp('être')).toEqual(['étais', 'étais', 'était', 'étions', 'étiez', 'étaient']);
    expect(imp('avoir', 3)).toBe('avions');
  });

  it('-cer et -ger : ç et ge devant a seulement', () => {
    expect(allImp('commencer')).toEqual(['commençais', 'commençais', 'commençait', 'commencions', 'commenciez', 'commençaient']);
    expect(allImp('manger')).toEqual(['mangeais', 'mangeais', 'mangeait', 'mangions', 'mangiez', 'mangeaient']);
  });

  it('-ier, -yer : radical gardé (nous étudiions, nous payions)', () => {
    expect(imp('crier', 3)).toBe('criions');
    expect(imp('payer', 4)).toBe('payiez');
    expect(imp('nettoyer', 0)).toBe('nettoyais');
    expect(imp('appeler', 0)).toBe('appelais');
    expect(imp('lever', 0)).toBe('levais');
  });

  it('3e groupe : radical de « nous » au présent', () => {
    const cases: [string, string][] = [
      ['partir', 'partais'], ['sortir', 'sortais'], ['dormir', 'dormais'], ['sentir', 'sentais'],
      ['servir', 'servais'], ['mentir', 'mentais'], ['se repentir', 'me repentais'],
      ['venir', 'venais'], ['devenir', 'devenais'], ['tenir', 'tenais'], ['obtenir', 'obtenais'],
      ['courir', 'courais'], ['mourir', 'mourais'], ['ouvrir', 'ouvrais'], ['découvrir', 'découvrais'],
      ['offrir', 'offrais'], ['souffrir', 'souffrais'], ['cueillir', 'cueillais'], ['accueillir', 'accueillais'],
      ['acquérir', 'acquérais'], ['fuir', 'fuyais'], ['s’enfuir', "m'enfuyais"], ['vêtir', 'vêtais'],
      ['voir', 'voyais'], ['revoir', 'revoyais'], ['prévoir', 'prévoyais'], ['pouvoir', 'pouvais'],
      ['vouloir', 'voulais'], ['savoir', 'savais'], ['devoir', 'devais'], ['recevoir', 'recevais'],
      ['valoir', 'valais'], ['émouvoir', 'émouvais'], ['asseoir', 'asseyais'],
      ['faire', 'faisais'], ['défaire', 'défaisais'], ['prendre', 'prenais'], ['apprendre', 'apprenais'],
      ['dire', 'disais'], ['interdire', 'interdisais'], ['maudire', 'maudissais'], ['lire', 'lisais'],
      ['écrire', 'écrivais'], ['décrire', 'décrivais'], ['boire', 'buvais'], ['croire', 'croyais'],
      ['rire', 'riais'], ['sourire', 'souriais'], ['conduire', 'conduisais'], ['cuire', 'cuisais'],
      ['craindre', 'craignais'], ['peindre', 'peignais'], ['joindre', 'joignais'],
      ['connaître', 'connaissais'], ['paraître', 'paraissais'], ['naître', 'naissais'], ['croître', 'croissais'],
      ['vaincre', 'vainquais'], ['coudre', 'cousais'], ['moudre', 'moulais'], ['résoudre', 'résolvais'],
      ['plaire', 'plaisais'], ['taire', 'taisais'], ['conclure', 'concluais'], ['suffire', 'suffisais'],
      ['traire', 'trayais'], ['vendre', 'vendais'], ['mettre', 'mettais'], ['battre', 'battais'],
      ['vivre', 'vivais'], ['suivre', 'suivais'], ['rompre', 'rompais'], ['répondre', 'répondais'],
    ];
    for (const [verb, form] of cases) expect(imp(verb), verb).toBe(form);
  });

  it('2e groupe malgré une fin de 3e groupe', () => {
    expect(imp('répartir')).toBe('répartissais');
    expect(imp('assortir')).toBe('assortissais');
    expect(imp('asservir')).toBe('asservissais');
  });

  it('-iions, -yions : nous riions, nous croyions', () => {
    expect(imp('rire', 3)).toBe('riions');
    expect(imp('croire', 3)).toBe('croyions');
    expect(imp('voir', 4)).toBe('voyiez');
  });

  it('pronominaux et impersonnels', () => {
    expect(allImp('se laver')).toEqual(['me lavais', 'te lavais', 'se lavait', 'nous lavions', 'vous laviez', 'se lavaient']);
    expect(imp('s’amuser', 1)).toBe("t'amusais");
    expect(imp('se hâter', 0)).toBe('me hâtais');
    expect(imp('falloir', 2)).toBe('fallait');
    expect(imp('pleuvoir', 2)).toBe('pleuvait');
  });

  it('orthographes admises : asseoir → assoyais', () => {
    expect(conjugateAll(v('asseoir'), 'imparfait-indicatif', 0)).toEqual(['asseyais', 'assoyais']);
    expect(conjugateAll(v('payer'), 'imparfait-indicatif', 0)).toEqual(['payais']);
    expect(conjugateAll(v('céder'), 'imparfait-indicatif', 0)).toEqual(['cédais']);
  });
});

describe('libellés des temps', () => {
  it('préposition correcte dans une phrase', () => {
    expect(TENSE_IN_SENTENCE['futur-indicatif']).toBe('au futur de l’indicatif');
    expect(TENSE_IN_SENTENCE['imparfait-indicatif']).toBe('à l’imparfait de l’indicatif');
  });
});
