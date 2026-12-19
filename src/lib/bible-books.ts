export type CanonDivision =
  | 'Torah'
  | 'History'
  | 'Wisdom'
  | 'Major Prophets'
  | 'Minor Prophets'
  | 'Gospels'
  | 'Acts'
  | 'Pauline Epistles'
  | 'General Epistles'
  | 'Revelation';

export interface BibleBook {
  index: number;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  division: CanonDivision;
}

export const BIBLE_BOOKS: BibleBook[] = [
  // Torah (0-4)
  { index: 0, name: 'Genesis', shortName: 'Gen', testament: 'OT', division: 'Torah' },
  { index: 1, name: 'Exodus', shortName: 'Exod', testament: 'OT', division: 'Torah' },
  { index: 2, name: 'Leviticus', shortName: 'Lev', testament: 'OT', division: 'Torah' },
  { index: 3, name: 'Numbers', shortName: 'Num', testament: 'OT', division: 'Torah' },
  { index: 4, name: 'Deuteronomy', shortName: 'Deut', testament: 'OT', division: 'Torah' },
  // History (5-16)
  { index: 5, name: 'Joshua', shortName: 'Josh', testament: 'OT', division: 'History' },
  { index: 6, name: 'Judges', shortName: 'Judg', testament: 'OT', division: 'History' },
  { index: 7, name: 'Ruth', shortName: 'Ruth', testament: 'OT', division: 'History' },
  { index: 8, name: '1 Samuel', shortName: '1 Sam', testament: 'OT', division: 'History' },
  { index: 9, name: '2 Samuel', shortName: '2 Sam', testament: 'OT', division: 'History' },
  { index: 10, name: '1 Kings', shortName: '1 Kgs', testament: 'OT', division: 'History' },
  { index: 11, name: '2 Kings', shortName: '2 Kgs', testament: 'OT', division: 'History' },
  { index: 12, name: '1 Chronicles', shortName: '1 Chr', testament: 'OT', division: 'History' },
  { index: 13, name: '2 Chronicles', shortName: '2 Chr', testament: 'OT', division: 'History' },
  { index: 14, name: 'Ezra', shortName: 'Ezra', testament: 'OT', division: 'History' },
  { index: 15, name: 'Nehemiah', shortName: 'Neh', testament: 'OT', division: 'History' },
  { index: 16, name: 'Esther', shortName: 'Esth', testament: 'OT', division: 'History' },
  // Wisdom (17-21)
  { index: 17, name: 'Job', shortName: 'Job', testament: 'OT', division: 'Wisdom' },
  { index: 18, name: 'Psalms', shortName: 'Ps', testament: 'OT', division: 'Wisdom' },
  { index: 19, name: 'Proverbs', shortName: 'Prov', testament: 'OT', division: 'Wisdom' },
  { index: 20, name: 'Ecclesiastes', shortName: 'Eccl', testament: 'OT', division: 'Wisdom' },
  { index: 21, name: 'Song of Solomon', shortName: 'Song', testament: 'OT', division: 'Wisdom' },
  // Major Prophets (22-26)
  { index: 22, name: 'Isaiah', shortName: 'Isa', testament: 'OT', division: 'Major Prophets' },
  { index: 23, name: 'Jeremiah', shortName: 'Jer', testament: 'OT', division: 'Major Prophets' },
  { index: 24, name: 'Lamentations', shortName: 'Lam', testament: 'OT', division: 'Major Prophets' },
  { index: 25, name: 'Ezekiel', shortName: 'Ezek', testament: 'OT', division: 'Major Prophets' },
  { index: 26, name: 'Daniel', shortName: 'Dan', testament: 'OT', division: 'Major Prophets' },
  // Minor Prophets (27-38)
  { index: 27, name: 'Hosea', shortName: 'Hos', testament: 'OT', division: 'Minor Prophets' },
  { index: 28, name: 'Joel', shortName: 'Joel', testament: 'OT', division: 'Minor Prophets' },
  { index: 29, name: 'Amos', shortName: 'Amos', testament: 'OT', division: 'Minor Prophets' },
  { index: 30, name: 'Obadiah', shortName: 'Obad', testament: 'OT', division: 'Minor Prophets' },
  { index: 31, name: 'Jonah', shortName: 'Jonah', testament: 'OT', division: 'Minor Prophets' },
  { index: 32, name: 'Micah', shortName: 'Mic', testament: 'OT', division: 'Minor Prophets' },
  { index: 33, name: 'Nahum', shortName: 'Nah', testament: 'OT', division: 'Minor Prophets' },
  { index: 34, name: 'Habakkuk', shortName: 'Hab', testament: 'OT', division: 'Minor Prophets' },
  { index: 35, name: 'Zephaniah', shortName: 'Zeph', testament: 'OT', division: 'Minor Prophets' },
  { index: 36, name: 'Haggai', shortName: 'Hag', testament: 'OT', division: 'Minor Prophets' },
  { index: 37, name: 'Zechariah', shortName: 'Zech', testament: 'OT', division: 'Minor Prophets' },
  { index: 38, name: 'Malachi', shortName: 'Mal', testament: 'OT', division: 'Minor Prophets' },
  // Gospels (39-42)
  { index: 39, name: 'Matthew', shortName: 'Matt', testament: 'NT', division: 'Gospels' },
  { index: 40, name: 'Mark', shortName: 'Mark', testament: 'NT', division: 'Gospels' },
  { index: 41, name: 'Luke', shortName: 'Luke', testament: 'NT', division: 'Gospels' },
  { index: 42, name: 'John', shortName: 'John', testament: 'NT', division: 'Gospels' },
  // Acts (43)
  { index: 43, name: 'Acts', shortName: 'Acts', testament: 'NT', division: 'Acts' },
  // Pauline Epistles (44-56)
  { index: 44, name: 'Romans', shortName: 'Rom', testament: 'NT', division: 'Pauline Epistles' },
  { index: 45, name: '1 Corinthians', shortName: '1 Cor', testament: 'NT', division: 'Pauline Epistles' },
  { index: 46, name: '2 Corinthians', shortName: '2 Cor', testament: 'NT', division: 'Pauline Epistles' },
  { index: 47, name: 'Galatians', shortName: 'Gal', testament: 'NT', division: 'Pauline Epistles' },
  { index: 48, name: 'Ephesians', shortName: 'Eph', testament: 'NT', division: 'Pauline Epistles' },
  { index: 49, name: 'Philippians', shortName: 'Phil', testament: 'NT', division: 'Pauline Epistles' },
  { index: 50, name: 'Colossians', shortName: 'Col', testament: 'NT', division: 'Pauline Epistles' },
  { index: 51, name: '1 Thessalonians', shortName: '1 Thess', testament: 'NT', division: 'Pauline Epistles' },
  { index: 52, name: '2 Thessalonians', shortName: '2 Thess', testament: 'NT', division: 'Pauline Epistles' },
  { index: 53, name: '1 Timothy', shortName: '1 Tim', testament: 'NT', division: 'Pauline Epistles' },
  { index: 54, name: '2 Timothy', shortName: '2 Tim', testament: 'NT', division: 'Pauline Epistles' },
  { index: 55, name: 'Titus', shortName: 'Titus', testament: 'NT', division: 'Pauline Epistles' },
  { index: 56, name: 'Philemon', shortName: 'Phlm', testament: 'NT', division: 'Pauline Epistles' },
  // General Epistles (57-64)
  { index: 57, name: 'Hebrews', shortName: 'Heb', testament: 'NT', division: 'General Epistles' },
  { index: 58, name: 'James', shortName: 'Jas', testament: 'NT', division: 'General Epistles' },
  { index: 59, name: '1 Peter', shortName: '1 Pet', testament: 'NT', division: 'General Epistles' },
  { index: 60, name: '2 Peter', shortName: '2 Pet', testament: 'NT', division: 'General Epistles' },
  { index: 61, name: '1 John', shortName: '1 Jn', testament: 'NT', division: 'General Epistles' },
  { index: 62, name: '2 John', shortName: '2 Jn', testament: 'NT', division: 'General Epistles' },
  { index: 63, name: '3 John', shortName: '3 Jn', testament: 'NT', division: 'General Epistles' },
  { index: 64, name: 'Jude', shortName: 'Jude', testament: 'NT', division: 'General Epistles' },
  // Revelation (65)
  { index: 65, name: 'Revelation', shortName: 'Rev', testament: 'NT', division: 'Revelation' },
];

export interface DivisionSegment {
  division: CanonDivision;
  label: string;
  startIndex: number;
  endIndex: number;
  testament: 'OT' | 'NT';
}

export const DIVISION_SEGMENTS: DivisionSegment[] = [
  { division: 'Torah', label: 'Law', startIndex: 0, endIndex: 4, testament: 'OT' },
  { division: 'History', label: 'History', startIndex: 5, endIndex: 16, testament: 'OT' },
  { division: 'Wisdom', label: 'Writings', startIndex: 17, endIndex: 21, testament: 'OT' },
  { division: 'Major Prophets', label: 'Major Prophets', startIndex: 22, endIndex: 26, testament: 'OT' },
  { division: 'Minor Prophets', label: 'Minor', startIndex: 27, endIndex: 38, testament: 'OT' },
  { division: 'Gospels', label: 'Gospels', startIndex: 39, endIndex: 42, testament: 'NT' },
  { division: 'Acts', label: 'Acts', startIndex: 43, endIndex: 43, testament: 'NT' },
  { division: 'Pauline Epistles', label: 'Epistles', startIndex: 44, endIndex: 56, testament: 'NT' },
  { division: 'General Epistles', label: 'Gen.', startIndex: 57, endIndex: 64, testament: 'NT' },
  { division: 'Revelation', label: 'Rev', startIndex: 65, endIndex: 65, testament: 'NT' },
];

const BOOK_ALIASES: Record<string, number> = {
  gen: 0,
  genesis: 0,
  gn: 0,
  exod: 1,
  exo: 1,
  ex: 1,
  exodus: 1,
  lev: 2,
  leviticus: 2,
  num: 3,
  numbers: 3,
  deut: 4,
  deu: 4,
  dt: 4,
  deuteronomy: 4,
  josh: 5,
  joshua: 5,
  judg: 6,
  jdg: 6,
  judges: 6,
  ruth: 7,
  '1 sam': 8,
  '1sam': 8,
  '1 samuel': 8,
  'i samuel': 8,
  'i sam': 8,
  '2 sam': 9,
  '2sam': 9,
  '2 samuel': 9,
  'ii samuel': 9,
  'ii sam': 9,
  '1 kgs': 10,
  '1kgs': 10,
  '1 kings': 10,
  'i kings': 10,
  '2 kgs': 11,
  '2kgs': 11,
  '2 kings': 11,
  'ii kings': 11,
  '1 chr': 12,
  '1chr': 12,
  '1 chron': 12,
  '1 chronicles': 12,
  'i chronicles': 12,
  '2 chr': 13,
  '2chr': 13,
  '2 chron': 13,
  '2 chronicles': 13,
  'ii chronicles': 13,
  ezra: 14,
  neh: 15,
  nehemiah: 15,
  esth: 16,
  esther: 16,
  job: 17,
  ps: 18,
  psa: 18,
  psalm: 18,
  psalms: 18,
  prov: 19,
  pro: 19,
  proverbs: 19,
  eccl: 20,
  ecc: 20,
  ecclesiastes: 20,
  qoheleth: 20,
  song: 21,
  sos: 21,
  'song of solomon': 21,
  'song of songs': 21,
  canticles: 21,
  isa: 22,
  isaiah: 22,
  jer: 23,
  jeremiah: 23,
  lam: 24,
  lamentations: 24,
  ezek: 25,
  eze: 25,
  ezekiel: 25,
  dan: 26,
  daniel: 26,
  hos: 27,
  hosea: 27,
  joel: 28,
  amos: 29,
  obad: 30,
  obadiah: 30,
  jonah: 31,
  jon: 31,
  mic: 32,
  micah: 32,
  nah: 33,
  nahum: 33,
  hab: 34,
  habakkuk: 34,
  zeph: 35,
  zephaniah: 35,
  hag: 36,
  haggai: 36,
  zech: 37,
  zec: 37,
  zechariah: 37,
  mal: 38,
  malachi: 38,
  matt: 39,
  mt: 39,
  matthew: 39,
  mark: 40,
  mk: 40,
  mrk: 40,
  luke: 41,
  lk: 41,
  luk: 41,
  john: 42,
  jn: 42,
  jhn: 42,
  acts: 43,
  rom: 44,
  romans: 44,
  '1 cor': 45,
  '1cor': 45,
  '1 corinthians': 45,
  'i corinthians': 45,
  'i cor': 45,
  '2 cor': 46,
  '2cor': 46,
  '2 corinthians': 46,
  'ii corinthians': 46,
  'ii cor': 46,
  gal: 47,
  galatians: 47,
  eph: 48,
  ephesians: 48,
  phil: 49,
  php: 49,
  philippians: 49,
  col: 50,
  colossians: 50,
  '1 thess': 51,
  '1thess': 51,
  '1 thessalonians': 51,
  'i thessalonians': 51,
  '2 thess': 52,
  '2thess': 52,
  '2 thessalonians': 52,
  'ii thessalonians': 52,
  '1 tim': 53,
  '1tim': 53,
  '1 timothy': 53,
  'i timothy': 53,
  '2 tim': 54,
  '2tim': 54,
  '2 timothy': 54,
  'ii timothy': 54,
  titus: 55,
  tit: 55,
  phlm: 56,
  philemon: 56,
  heb: 57,
  hebrews: 57,
  jas: 58,
  james: 58,
  '1 pet': 59,
  '1pet': 59,
  '1 peter': 59,
  'i peter': 59,
  '2 pet': 60,
  '2pet': 60,
  '2 peter': 60,
  'ii peter': 60,
  '1 jn': 61,
  '1jn': 61,
  '1 john': 61,
  'i john': 61,
  '2 jn': 62,
  '2jn': 62,
  '2 john': 62,
  'ii john': 62,
  '3 jn': 63,
  '3jn': 63,
  '3 john': 63,
  'iii john': 63,
  jude: 64,
  rev: 65,
  revelation: 65,
  apocalypse: 65,
};

/**
 * Resolves a Bible book name or scripture reference string (e.g., "Numbers 21:8-9",
 * "1 Cor 15:45", "Psalm 22:31") to its canonical 0-65 index.
 */
export function resolveBookIndex(bookOrRef: string): number {
  const cleaned = bookOrRef
    .trim()
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ');

  if (cleaned in BOOK_ALIASES) {
    return BOOK_ALIASES[cleaned];
  }

  // Strip trailing chapter/verse portions (e.g. "song of solomon 2:1" -> "song of solomon")
  const match = cleaned.match(/^([1-3i]+\s+)?[a-z]+(?:\s+of\s+[a-z]+)?/);
  if (match) {
    const candidate = match[0].trim();
    if (candidate in BOOK_ALIASES) {
      return BOOK_ALIASES[candidate];
    }
  }

  // Substring fallback matching longest canonical name first
  const sorted = [...BIBLE_BOOKS].sort((a, b) => b.name.length - a.name.length);
  for (const book of sorted) {
    const lower = book.name.toLowerCase();
    if (cleaned.startsWith(lower)) {
      return book.index;
    }
  }

  // Handle "Psalms" / "Psalm" edge cases
  if (cleaned.includes('psalm')) return 18;
  if (cleaned.includes('song of')) return 21;

  return 0;
}

export function getBookByIndex(index: number): BibleBook {
  const clamped = Math.max(0, Math.min(65, index));
  return BIBLE_BOOKS[clamped];
}
