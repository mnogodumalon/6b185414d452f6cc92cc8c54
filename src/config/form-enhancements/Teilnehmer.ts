// Auto-generated. Per-entity form-enhancements config for "Teilnehmer".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["teilnehmer_vorname", "teilnehmer_nachname"]}, {"row": ["teilnehmer_email", "teilnehmer_telefon"], "cols": "2fr 1fr"}, "geburtsdatum", "teilnehmer_stadt", {"row": ["stance", "skill_level"], "cols": "1fr 1fr"}, "team_sponsor", {"row": ["notfall_name", "notfall_telefon"], "cols": "1fr 1fr"}],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
