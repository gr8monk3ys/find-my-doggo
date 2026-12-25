import type { Point } from './types';

const STREET = '(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|ln|lane|ct|court|way|pl|place|ter|terrace|cir|circle|pkwy|parkway)';
const UNIT =
  '(?:apt|apartment|unit|suite|ste|flat|room|rm|floor|fl|lot|space|building|bldg|block|no|nr|num|number|número|piso|planta|puerta|pta|escalera|esc|apto|depto|interior|int|etage|étage|stock|haus)';
const MONTH =
  '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|janeiro|fevereiro|março|maio|junho|julho|setembro|outubro|novembro|dezembro|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|aprile|maggio|giugno|settembre|märz|juni|juli|oktober)';

/** \b that also knows ß, ñ and é. */
const START = '(?<![\\p{L}\\d])';
const END = '(?![\\p{L}\\d])';
/** What may stand before "Highway 101" or "Avenue 26" without making the number a house on "Lincoln Highway". */
const NAME_STARTS = '(?<=(?:^|[,;(/&]|\\d{3}|(?<!\\p{L})(?:and|near|at|by|off|on|of|outside|the|old|us|state|county))\\s*)';

/** Numbers that belong to a name, or tell how far. Everything else with a digit could be a house. */
const NAMED = [
  // 5th Avenue, but not "3rd floor"
  `\\d+(?:st|nd|rd|th)${END}(?!\\s+(?:floor|fl)${END})`,
  // Route 66, Pier 39, I 5, State Road 1418
  `${START}(?:route|rte|rt|interstate|i|us|sr|cr|pier|exit|(?:state|county)\\s+(?:road|rd|highway|hwy))\\s*\\d+[a-z]?${END}`,
  // Highway 101, Avenue 26, Calle 8
  `${NAME_STARTS}(?:(?:highway|hwy|freeway|fwy|avenue|ave|street|road|calle|carrera|avenida)\\s+\\d{1,3}|(?:north|south|east|west|[nsew])\\s+(?:avenue|ave)\\s+\\d\\d)${END}`,
  // I-5, A12, and the first half of a British postcode. Not "St-12", nor flat B12 in "Elm St B12"
  `(?<!${START}${STREET}\\.?,?\\s+)${START}(?!(?:${STREET}|${UNIT})-?\\d)(?:(?![ºª])\\p{L}){1,2}-?\\d+[a-z]?${END}`,
  // the 405; 101 Freeway; 405 and Wilshire; Wilshire and 405
  `${START}the\\s+\\d{1,3}${END}(?!-)`,
  `\\d{1,3}\\s+(?:freeway|fwy|highway|hwy)${END}(?!\\s+(?:\\d|${STREET}${END}))`,
  `(?<=(?:^|[,;(]|(?<!\\p{L})(?:near|at|by|off|on|outside))\\s*)\\d{1,3}\\s+(?:and|&)(?=\\s+\\D)`,
  `(?<!\\d\\p{L}?\\s*)(?:${START}and|&)\\s+\\d{1,3}(?=\\s*(?:$|[,;)]))`,
  // 2 blocks from, 0.5 miles north of. Not "12 Miles Ave"
  `(?:\\d+\\s+blocks?|\\d{1,3}(?:\\.\\d+)?\\s+(?:miles?|km|met(?:er|re)s|feet|ft|yards|minutes?))${END}(?!\\s+${STREET}${END})`,
  // Avenida 9 de Julio, Straße des 17. Juni, Rue du 8 Mai 1945
  `\\d{1,2}\\s+de\\s+${MONTH}${END}`,
  `(?<=${START}(?:du|des|via|rue)\\s)\\d{1,2}\\.?\\s+${MONTH}${END}(?:\\s+(?:1918|1945|1962)${END})?`,
  // A postcode to start with: "90026, Los Angeles". Not "12345, Ventura Boulevard"
  `^\\d{5}(?=\\s*(?:$|,(?!\\s*(?:[\\p{L}\\d.'’]+\\s+){0,4}${STREET}${END})))`,
  `7[\\s-]eleven${END}`,
].join('|');

/** 1418, 12B, 12-14, 12/3, 12 bis, 2ºB, 3º izq, 3. Stock, 12 a. */
const SUFFIX = '(?:(?:(?![ºª])\\p{L}){1,3}(?!(?![ºª])\\p{L}))';
const NUMBER = [
  `\\p{N}+${SUFFIX}?`,
  `(?:\\s?[-–/+.]\\s?(?:\\d+${SUFFIX}?|${SUFFIX}))*`,
  '(?:\\s?[ºª°]\\s?(?:(?:izq|dcha|der|centro)\\p{L}*|\\p{L}(?!\\p{L}))?)?',
  `(?:\\s(?:bis|ter|quater)${END}|\\.?\\s*(?:floor|fl|stock|og|etage|étage)${END}|\\s\\p{L}(?=\\s*(?:$|,)))?`,
].join('');

/** The number with what announces it, or a flat that has only a letter: #1418, No. 5, nº 5, Apt 4B, Unit B. */
const HOUSE = `(?:${START}${UNIT}\\.?\\s*(?=\\p{N})|${START}(?!${STREET}-?\\d)\\p{L}{1,2}-?(?=\\p{N})|(?:${START}n)?[#º°№]\\s*)?${NUMBER}|${START}${UNIT}\\.?\\s+\\p{L}?\\d*${END}|#\\s?\\p{L}${END}`;

const NUMBERS = new RegExp(`(${NAMED})|${HOUSE}`, 'giu');

/**
 * What the public sees of a location. People lose dogs from their own yard, so
 * house and flat numbers are dropped, wherever they stand, and pins are rounded
 * to about 100 metres. Only a number known to be part of a name stays: showing
 * too little costs a glance at the map, showing too much gives a home away.
 * Empty when there was nothing but a number.
 */
export function publicPlace(text: string): string {
  return text
    .replace(NUMBERS, (_, named?: string) => named ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s*[,;](?:\s*(?:[,;]|[-–]\s))*\s*/g, ', ')
    .replace(/(?<!\p{L})(near|at|by|off|outside),/giu, '$1')
    // What the number left hanging: "Elm St and", "near".
    .replace(/^(?:[\s,;&/–-]|and\s)+|(?:[\s,;&/#–-]|(?:^|\s)(?:and|near|at|by|off|outside)(?=\s|$))+$/gi, '');
}

export function roundPoint({ lat, lng }: Point): Point {
  return { lat: Math.round(lat * 1000) / 1000, lng: Math.round(lng * 1000) / 1000 };
}
