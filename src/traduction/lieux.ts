// Pays, régions, nationalités et langues : des noms propres qui se traduisent (2026-12-15). Le contrôle les exigeait en
// anglais et la consigne les listait « à garder tels quels » : « Royaume-Uni » était refusé, « au UK ni en Switzerland »
// accepté. Un lieu de l'original doit toujours se retrouver dans la traduction, sous son nom d'origine ou sous l'un des
// équivalents ci-dessous : un pays oublié ou remplacé par un autre reste un écart.
type Equivalents = readonly [noms: string, fr: string, he: string];

/** Expressions régulières : noms anglais, équivalents français, équivalents hébreux. */
const LIEUX: readonly Equivalents[] = [
  ['UK|U\\.K\\.|United Kingdom|Great Britain|Britain|British|Brits?', 'Royaume-Uni|britanni|Grande-Bretagne', 'בריטי|בריטניה|הממלכה המאוחדת'],
  ['US|U\\.S\\.|USA|United States', 'États-Unis|Etats-Unis|américain', 'ארה[״"]ב|ארצות הברית|אמריקא'],
  ['EEA|European Economic Area', 'EEE|Espace économique européen', 'האזור הכלכלי האירופי|אזור הכלכלי האירופי'],
  ['EU|European Union', 'UE|Union européenne|européen', 'האיחוד האירופי|איחוד האירופי|אירופ'],
  ['Switzerland|Swiss', 'Suisse|suisse|helvéti', 'שוויי?ץ|שוויי?צרי'],
  ['Australia|Australians?', 'Australie|australien', 'אוסטרלי'],
  ['New Zealand', 'Nouvelle-Zélande|néo-zélandais', 'ניו[ -־]זילנד'],
  ['Germany|Germans?', 'Allemagne|allemand', 'גרמני'],
  ['Spain|Spanish', 'Espagne|espagnol', 'ספרד'],
  ['Italy|Italians?', 'Italie|italien', 'איטלי|איטלק'],
  ['Portugal|Portuguese', 'Portugal|portugais', 'פורטוגל|פורטוגז'],
  ['Norway|Norwegians?', 'Norvège|norvégien', 'נורבגי|נורווגי'],
  ['Turkey|Turkish', 'Turquie|turc|turque', 'טורקי|תורכי|טורקית'],
  ['Russia|Russians?', 'Russie|russe', 'רוסי'],
  ['USSR|Soviet Union', 'URSS|Union soviétique', 'ברית המועצות|ברה[״"]מ'],
  ['Canada|Canadians?', 'Canada|canadien', 'קנד'],
  ['Brazil|Brazilians?', 'Brésil|brésilien', 'ברזיל'],
  ['India|Indians?', 'Inde|indien', 'הודו|הודי'],
  ['Japan|Japanese', 'Japon|japonais', 'יפן|יפנ'],
  ['China|Chinese', 'Chine|chinois', 'סין|סינ'],
  ['South Korea|South Koreans?', 'Corée du Sud|sud-coréen', 'דרום[ -־]קורי|קוריאה הדרומית'],
  ['Korea|Koreans?', 'Corée|coréen', 'קורי'],
  ['Vietnam|Vietnamese', 'Vietnam|Viêt Nam|vietnamien', 'וייטנאמ|וייטנאם|ויאטנמ|וייטנמ'],
  ['Israel|Israelis?', 'Israël|israélien', 'ישראל'],
  ['France', 'France|français', 'צרפת'],
  ['Middle East', 'Moyen-Orient|Proche-Orient', 'המזרח התיכון|מזרח התיכון'],
  ['Christmas', 'Noël', 'חג המולד|כריסמס'],
];
const REGLES = LIEUX.map(([noms, fr, he]) => ({
  // Ni « US-West » (région d'un fournisseur), ni « StormScopeEU » : un mot entier. « US-issued » (mot courant ensuite) compte.
  nom: new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${noms})(?![\\p{L}\\p{N}_]|-[\\p{Lu}\\p{N}])`, 'gu'),
  fr: new RegExp(`(?<![\\p{L}])(?:${fr})`, 'u'),
  he: new RegExp(he, 'u'),
}));

/** Le texte sans ses noms de lieux (même longueur, pour garder les débuts de phrase), et les lieux trouvés. */
export function separerLieux(texte: string): { reste: string; lieux: { nom: string; regle: number }[] } {
  const lieux: { nom: string; regle: number }[] = [];
  let reste = texte;
  for (const [regle, r] of REGLES.entries()) reste = reste.replace(r.nom, (nom) => { lieux.push({ nom, regle }); return 'x'.repeat(nom.length); });
  return { reste, lieux };
}

/** Lieux de l'original absents de la traduction, sous leur nom d'origine comme sous un équivalent. */
export function lieuxAbsents(original: string, traduit: string, langue: 'fr' | 'he'): string[] {
  const absents = separerLieux(original).lieux.filter(({ nom, regle }) => !traduit.includes(nom) && !REGLES[regle]![langue].test(traduit));
  return [...new Set(absents.map((x) => x.nom))];
}
