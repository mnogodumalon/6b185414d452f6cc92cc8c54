// Auto-generated. Per-entity form-enhancements config for "Veranstaltungsorte".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["ort_name", "ort_art", {"row": ["strasse", "hausnummer"], "cols": "2fr 1fr"}, {"row": ["plz", "stadt"], "cols": "1fr 2fr"}, "kapazitaet", {"row": ["ansprechperson_vorname", "ansprechperson_nachname"], "cols": "1fr 1fr"}, "ort_email", "ort_telefon"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
