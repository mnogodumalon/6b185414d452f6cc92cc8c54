/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'veranstaltungsorte' | 'veranstaltungen' | 'wettbewerbe' | 'teilnehmer' | 'anmeldungen';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "veranstaltungsorte": "ort_name" | "strasse" | "hausnummer" | "plz" | "stadt" | "ansprechperson_vorname" | "ansprechperson_nachname" | "ort_email" | "ort_telefon";
  "veranstaltungen": "titel" | "beschreibung";
  "wettbewerbe": "bezeichnung" | "regeln";
  "teilnehmer": "teilnehmer_vorname" | "teilnehmer_nachname" | "teilnehmer_email" | "teilnehmer_telefon" | "teilnehmer_stadt" | "team_sponsor" | "notfall_name" | "notfall_telefon";
  "anmeldungen": "bemerkung";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "veranstaltungsorte": never;
  "veranstaltungen": "ort";
  "wettbewerbe": "veranstaltung";
  "teilnehmer": never;
  "anmeldungen": "teilnehmer" | "wettbewerb";
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "veranstaltungsorte": {
    "key": "veranstaltungsorte",
    "appId": "6b1853ede3edc4fe80fdd85c",
    "label": "Veranstaltungsorte",
    "pascal": "Veranstaltungsorte",
    "single": "VeranstaltungsorteEntry"
  },
  "veranstaltungen": {
    "key": "veranstaltungen",
    "appId": "6b1853f4602714bced3fad97",
    "label": "Veranstaltungen",
    "pascal": "Veranstaltungen",
    "single": "VeranstaltungenEntry"
  },
  "wettbewerbe": {
    "key": "wettbewerbe",
    "appId": "6b1853f504a39ff4a3ee1856",
    "label": "Wettbewerbe",
    "pascal": "Wettbewerbe",
    "single": "WettbewerbeEntry"
  },
  "teilnehmer": {
    "key": "teilnehmer",
    "appId": "6b1853f6b5b650492273f876",
    "label": "Teilnehmer",
    "pascal": "Teilnehmer",
    "single": "TeilnehmerEntry"
  },
  "anmeldungen": {
    "key": "anmeldungen",
    "appId": "6b1853f793dcd56da2bef4d6",
    "label": "Anmeldungen",
    "pascal": "Anmeldungen",
    "single": "AnmeldungenEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "veranstaltungsorte": {
    "ort_name": {
      "key": "ort_name",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Name des Ortes",
      "writable": true,
      "maxLength": 4000
    },
    "ort_art": {
      "key": "ort_art",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Art des Ortes",
      "writable": true,
      "options": [
        "skatepark",
        "halle",
        "street_spot",
        "bowl",
        "sonstiges"
      ]
    },
    "strasse": {
      "key": "strasse",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Straße",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-line1"
    },
    "hausnummer": {
      "key": "hausnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Hausnummer",
      "writable": true,
      "maxLength": 4000
    },
    "plz": {
      "key": "plz",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Postleitzahl",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "postal-code"
    },
    "stadt": {
      "key": "stadt",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Stadt",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "standort": {
      "key": "standort",
      "fulltype": "geo",
      "kind": "geo",
      "required": false,
      "label": "Standort auf der Karte",
      "writable": true
    },
    "kapazitaet": {
      "key": "kapazitaet",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Kapazität (Personen)",
      "writable": true
    },
    "ansprechperson_vorname": {
      "key": "ansprechperson_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Vorname der Ansprechperson",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "ansprechperson_nachname": {
      "key": "ansprechperson_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Nachname der Ansprechperson",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "ort_email": {
      "key": "ort_email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "ort_telefon": {
      "key": "ort_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    }
  },
  "veranstaltungen": {
    "titel": {
      "key": "titel",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Titel der Veranstaltung",
      "writable": true,
      "maxLength": 4000
    },
    "beschreibung": {
      "key": "beschreibung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Beschreibung",
      "writable": true
    },
    "beginn": {
      "key": "beginn",
      "fulltype": "date/datetimeminute",
      "kind": "datetime",
      "required": true,
      "label": "Beginn",
      "writable": true
    },
    "ende": {
      "key": "ende",
      "fulltype": "date/datetimeminute",
      "kind": "datetime",
      "required": false,
      "label": "Ende",
      "writable": true
    },
    "ort": {
      "key": "ort",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Veranstaltungsort",
      "writable": true,
      "targetAppId": "6b1853ede3edc4fe80fdd85c",
      "targetEntity": "veranstaltungsorte"
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Status",
      "writable": true,
      "options": [
        "geplant",
        "bestaetigt",
        "abgesagt",
        "abgeschlossen"
      ]
    },
    "eintrittspreis": {
      "key": "eintrittspreis",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Eintrittspreis (€)",
      "writable": true,
      "format": "currency"
    },
    "max_besucher": {
      "key": "max_besucher",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Maximale Besucherzahl",
      "writable": true
    }
  },
  "wettbewerbe": {
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "veranstaltung": {
      "key": "veranstaltung",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Veranstaltung",
      "writable": true,
      "targetAppId": "6b1853f4602714bced3fad97",
      "targetEntity": "veranstaltungen"
    },
    "disziplin": {
      "key": "disziplin",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Disziplin",
      "writable": true,
      "options": [
        "street",
        "park",
        "bowl",
        "vert",
        "best_trick",
        "game_of_skate"
      ]
    },
    "altersklasse": {
      "key": "altersklasse",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Altersklasse",
      "writable": true,
      "options": [
        "u12",
        "u16",
        "u18",
        "open",
        "masters"
      ]
    },
    "startzeit": {
      "key": "startzeit",
      "fulltype": "date/datetimeminute",
      "kind": "datetime",
      "required": false,
      "label": "Startzeit",
      "writable": true
    },
    "max_teilnehmer": {
      "key": "max_teilnehmer",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Maximale Teilnehmerzahl",
      "writable": true
    },
    "startgebuehr": {
      "key": "startgebuehr",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Startgebühr (€)",
      "writable": true,
      "format": "currency"
    },
    "regeln": {
      "key": "regeln",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Regeln",
      "writable": true
    }
  },
  "teilnehmer": {
    "teilnehmer_vorname": {
      "key": "teilnehmer_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "teilnehmer_nachname": {
      "key": "teilnehmer_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "teilnehmer_email": {
      "key": "teilnehmer_email",
      "fulltype": "string/email",
      "kind": "email",
      "required": true,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "teilnehmer_telefon": {
      "key": "teilnehmer_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    },
    "geburtsdatum": {
      "key": "geburtsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Geburtsdatum",
      "writable": true,
      "autoComplete": "bday"
    },
    "teilnehmer_stadt": {
      "key": "teilnehmer_stadt",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Stadt",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "stance": {
      "key": "stance",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": false,
      "label": "Stance",
      "writable": true,
      "options": [
        "regular",
        "goofy"
      ]
    },
    "skill_level": {
      "key": "skill_level",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Skill-Level",
      "writable": true,
      "options": [
        "anfaenger",
        "fortgeschritten",
        "profi"
      ]
    },
    "team_sponsor": {
      "key": "team_sponsor",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Team oder Sponsor",
      "writable": true,
      "maxLength": 4000
    },
    "notfall_name": {
      "key": "notfall_name",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Name des Notfallkontakts",
      "writable": true,
      "maxLength": 4000
    },
    "notfall_telefon": {
      "key": "notfall_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon des Notfallkontakts",
      "writable": true,
      "autoComplete": "tel"
    }
  },
  "anmeldungen": {
    "teilnehmer": {
      "key": "teilnehmer",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Teilnehmer",
      "writable": true,
      "targetAppId": "6b1853f6b5b650492273f876",
      "targetEntity": "teilnehmer"
    },
    "wettbewerb": {
      "key": "wettbewerb",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Wettbewerb",
      "writable": true,
      "targetAppId": "6b1853f504a39ff4a3ee1856",
      "targetEntity": "wettbewerbe"
    },
    "anmeldedatum": {
      "key": "anmeldedatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Anmeldedatum",
      "writable": true
    },
    "startnummer": {
      "key": "startnummer",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Startnummer",
      "writable": true
    },
    "anmeldestatus": {
      "key": "anmeldestatus",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Status der Anmeldung",
      "writable": true,
      "options": [
        "angemeldet",
        "bestaetigt",
        "warteliste",
        "storniert"
      ]
    },
    "zahlungsstatus": {
      "key": "zahlungsstatus",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": false,
      "label": "Zahlungsstatus",
      "writable": true,
      "options": [
        "offen",
        "bezahlt",
        "erlassen"
      ]
    },
    "haftungsausschluss": {
      "key": "haftungsausschluss",
      "fulltype": "bool",
      "kind": "bool",
      "required": true,
      "label": "Haftungsausschluss akzeptiert",
      "writable": true
    },
    "platzierung": {
      "key": "platzierung",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Platzierung",
      "writable": true
    },
    "bemerkung": {
      "key": "bemerkung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkung",
      "writable": true
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "veranstaltungsorte": [
    {
      "kind": "choice",
      "field": "ort_art",
      "count": 5
    },
    {
      "kind": "stock",
      "field": "kapazitaet"
    }
  ],
  "veranstaltungen": [
    {
      "kind": "range",
      "from": "beginn",
      "to": "ende"
    },
    {
      "kind": "choice",
      "field": "status",
      "count": 4
    },
    {
      "kind": "record",
      "field": "ort",
      "targetEntity": "veranstaltungsorte"
    }
  ],
  "wettbewerbe": [
    {
      "kind": "choice",
      "field": "disziplin",
      "count": 6
    },
    {
      "kind": "choice",
      "field": "altersklasse",
      "count": 5
    },
    {
      "kind": "record",
      "field": "veranstaltung",
      "targetEntity": "veranstaltungen"
    }
  ],
  "teilnehmer": [
    {
      "kind": "choice",
      "field": "stance",
      "count": 2
    },
    {
      "kind": "choice",
      "field": "skill_level",
      "count": 3
    }
  ],
  "anmeldungen": [
    {
      "kind": "choice",
      "field": "anmeldestatus",
      "count": 4
    },
    {
      "kind": "choice",
      "field": "zahlungsstatus",
      "count": 3
    },
    {
      "kind": "record",
      "field": "teilnehmer",
      "targetEntity": "teilnehmer"
    },
    {
      "kind": "record",
      "field": "wettbewerb",
      "targetEntity": "wettbewerbe"
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "veranstaltungsorte": [
    "ort_name"
  ],
  "veranstaltungen": [
    "titel"
  ],
  "wettbewerbe": [
    "bezeichnung"
  ],
  "teilnehmer": [
    "teilnehmer_vorname"
  ],
  "anmeldungen": [
    "bemerkung"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
