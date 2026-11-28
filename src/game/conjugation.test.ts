import { describe, expect, it } from 'vitest';
import { conjugate, conjugateAll, parseVerb, parseVerbsInput, personsFor, type ParsedVerb, type Person } from './conjugation';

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
