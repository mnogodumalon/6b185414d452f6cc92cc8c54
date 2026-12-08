import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Veranstaltungsorte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    ort_name?: string;
    ort_art?: LookupValue;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    stadt?: string;
    standort?: GeoLocation; // { lat, long, info }
    kapazitaet?: number;
    ansprechperson_vorname?: string;
    ansprechperson_nachname?: string;
    ort_email?: string;
    ort_telefon?: string;
  };
}

export interface Veranstaltungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    beschreibung?: string;
    beginn?: string; // Format: YYYY-MM-DD oder ISO String
    ende?: string; // Format: YYYY-MM-DD oder ISO String
    ort?: RecordUrl; // applookup -> URL zu 'Veranstaltungsorte' Record
    status?: LookupValue;
    eintrittspreis?: number;
    max_besucher?: number;
  };
}

export interface Wettbewerbe {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    veranstaltung?: RecordUrl; // applookup -> URL zu 'Veranstaltungen' Record
    disziplin?: LookupValue;
    altersklasse?: LookupValue;
    startzeit?: string; // Format: YYYY-MM-DD oder ISO String
    max_teilnehmer?: number;
    startgebuehr?: number;
    regeln?: string;
  };
}

export interface Teilnehmer {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    teilnehmer_email?: string;
    teilnehmer_telefon?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    teilnehmer_stadt?: string;
    stance?: LookupValue;
    skill_level?: LookupValue;
    team_sponsor?: string;
    notfall_name?: string;
    notfall_telefon?: string;
  };
}

export interface Anmeldungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer?: RecordUrl; // applookup -> URL zu 'Teilnehmer' Record
    wettbewerb?: RecordUrl; // applookup -> URL zu 'Wettbewerbe' Record
    anmeldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    startnummer?: number;
    anmeldestatus?: LookupValue;
    zahlungsstatus?: LookupValue;
    haftungsausschluss?: boolean;
    platzierung?: number;
    bemerkung?: string;
  };
}

export const APP_IDS = {
  VERANSTALTUNGSORTE: '6b1853ede3edc4fe80fdd85c',
  VERANSTALTUNGEN: '6b1853f4602714bced3fad97',
  WETTBEWERBE: '6b1853f504a39ff4a3ee1856',
  TEILNEHMER: '6b1853f6b5b650492273f876',
  ANMELDUNGEN: '6b1853f793dcd56da2bef4d6',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'veranstaltungsorte': {
    ort_art: [{ key: "skatepark", get label() { return lookupLabel('veranstaltungsorte', 'ort_art', "skatepark") ?? "Skatepark"; } }, { key: "halle", get label() { return lookupLabel('veranstaltungsorte', 'ort_art', "halle") ?? "Halle"; } }, { key: "street_spot", get label() { return lookupLabel('veranstaltungsorte', 'ort_art', "street_spot") ?? "Street-Spot"; } }, { key: "bowl", get label() { return lookupLabel('veranstaltungsorte', 'ort_art', "bowl") ?? "Bowl"; } }, { key: "sonstiges", get label() { return lookupLabel('veranstaltungsorte', 'ort_art', "sonstiges") ?? "Sonstiges"; } }],
  },
  'veranstaltungen': {
    status: [{ key: "geplant", get label() { return lookupLabel('veranstaltungen', 'status', "geplant") ?? "Geplant"; } }, { key: "bestaetigt", get label() { return lookupLabel('veranstaltungen', 'status', "bestaetigt") ?? "Bestätigt"; } }, { key: "abgesagt", get label() { return lookupLabel('veranstaltungen', 'status', "abgesagt") ?? "Abgesagt"; } }, { key: "abgeschlossen", get label() { return lookupLabel('veranstaltungen', 'status', "abgeschlossen") ?? "Abgeschlossen"; } }],
  },
  'wettbewerbe': {
    disziplin: [{ key: "street", get label() { return lookupLabel('wettbewerbe', 'disziplin', "street") ?? "Street"; } }, { key: "park", get label() { return lookupLabel('wettbewerbe', 'disziplin', "park") ?? "Park"; } }, { key: "bowl", get label() { return lookupLabel('wettbewerbe', 'disziplin', "bowl") ?? "Bowl"; } }, { key: "vert", get label() { return lookupLabel('wettbewerbe', 'disziplin', "vert") ?? "Vert"; } }, { key: "best_trick", get label() { return lookupLabel('wettbewerbe', 'disziplin', "best_trick") ?? "Best Trick"; } }, { key: "game_of_skate", get label() { return lookupLabel('wettbewerbe', 'disziplin', "game_of_skate") ?? "Game of SKATE"; } }],
    altersklasse: [{ key: "u12", get label() { return lookupLabel('wettbewerbe', 'altersklasse', "u12") ?? "U12"; } }, { key: "u16", get label() { return lookupLabel('wettbewerbe', 'altersklasse', "u16") ?? "U16"; } }, { key: "u18", get label() { return lookupLabel('wettbewerbe', 'altersklasse', "u18") ?? "U18"; } }, { key: "open", get label() { return lookupLabel('wettbewerbe', 'altersklasse', "open") ?? "Open"; } }, { key: "masters", get label() { return lookupLabel('wettbewerbe', 'altersklasse', "masters") ?? "Masters 30+"; } }],
  },
  'teilnehmer': {
    stance: [{ key: "regular", get label() { return lookupLabel('teilnehmer', 'stance', "regular") ?? "Regular"; } }, { key: "goofy", get label() { return lookupLabel('teilnehmer', 'stance', "goofy") ?? "Goofy"; } }],
    skill_level: [{ key: "anfaenger", get label() { return lookupLabel('teilnehmer', 'skill_level', "anfaenger") ?? "Anfänger"; } }, { key: "fortgeschritten", get label() { return lookupLabel('teilnehmer', 'skill_level', "fortgeschritten") ?? "Fortgeschritten"; } }, { key: "profi", get label() { return lookupLabel('teilnehmer', 'skill_level', "profi") ?? "Profi"; } }],
  },
  'anmeldungen': {
    anmeldestatus: [{ key: "angemeldet", get label() { return lookupLabel('anmeldungen', 'anmeldestatus', "angemeldet") ?? "Angemeldet"; } }, { key: "bestaetigt", get label() { return lookupLabel('anmeldungen', 'anmeldestatus', "bestaetigt") ?? "Bestätigt"; } }, { key: "warteliste", get label() { return lookupLabel('anmeldungen', 'anmeldestatus', "warteliste") ?? "Warteliste"; } }, { key: "storniert", get label() { return lookupLabel('anmeldungen', 'anmeldestatus', "storniert") ?? "Storniert"; } }],
    zahlungsstatus: [{ key: "offen", get label() { return lookupLabel('anmeldungen', 'zahlungsstatus', "offen") ?? "Offen"; } }, { key: "bezahlt", get label() { return lookupLabel('anmeldungen', 'zahlungsstatus', "bezahlt") ?? "Bezahlt"; } }, { key: "erlassen", get label() { return lookupLabel('anmeldungen', 'zahlungsstatus', "erlassen") ?? "Erlassen"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'veranstaltungsorte': {
    'ort_name': 'string/text',
    'ort_art': 'lookup/select',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'stadt': 'string/text',
    'standort': 'geo',
    'kapazitaet': 'number',
    'ansprechperson_vorname': 'string/text',
    'ansprechperson_nachname': 'string/text',
    'ort_email': 'string/email',
    'ort_telefon': 'string/tel',
  },
  'veranstaltungen': {
    'titel': 'string/text',
    'beschreibung': 'string/textarea',
    'beginn': 'date/datetimeminute',
    'ende': 'date/datetimeminute',
    'ort': 'applookup/select',
    'status': 'lookup/radio',
    'eintrittspreis': 'number',
    'max_besucher': 'number',
  },
  'wettbewerbe': {
    'bezeichnung': 'string/text',
    'veranstaltung': 'applookup/select',
    'disziplin': 'lookup/select',
    'altersklasse': 'lookup/select',
    'startzeit': 'date/datetimeminute',
    'max_teilnehmer': 'number',
    'startgebuehr': 'number',
    'regeln': 'string/textarea',
  },
  'teilnehmer': {
    'teilnehmer_vorname': 'string/text',
    'teilnehmer_nachname': 'string/text',
    'teilnehmer_email': 'string/email',
    'teilnehmer_telefon': 'string/tel',
    'geburtsdatum': 'date/date',
    'teilnehmer_stadt': 'string/text',
    'stance': 'lookup/radio',
    'skill_level': 'lookup/select',
    'team_sponsor': 'string/text',
    'notfall_name': 'string/text',
    'notfall_telefon': 'string/tel',
  },
  'anmeldungen': {
    'teilnehmer': 'applookup/select',
    'wettbewerb': 'applookup/select',
    'anmeldedatum': 'date/date',
    'startnummer': 'number',
    'anmeldestatus': 'lookup/select',
    'zahlungsstatus': 'lookup/radio',
    'haftungsausschluss': 'bool',
    'platzierung': 'number',
    'bemerkung': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateVeranstaltungsorte = StripLookup<Veranstaltungsorte['fields']>;
export type CreateVeranstaltungen = StripLookup<Veranstaltungen['fields']>;
export type CreateWettbewerbe = StripLookup<Wettbewerbe['fields']>;
export type CreateTeilnehmer = StripLookup<Teilnehmer['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;