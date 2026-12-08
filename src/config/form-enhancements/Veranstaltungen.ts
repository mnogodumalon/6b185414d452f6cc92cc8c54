// Auto-generated. Per-entity form-enhancements config for "Veranstaltungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["titel", {"row": ["beginn", "ende"]}, "ort", "status", {"row": ["eintrittspreis", "max_besucher"], "cols": "1fr 1fr"}, "beschreibung"],
  defaults: {
    'beginn': { kind: 'today', withTime: true },
    'status': { kind: 'lookup', key: 'geplant', label: 'Geplant' },
  },
  computed: {
    'max_besucher': { kind: 'applookup', ownKey: 'ort', lookupKey: 'kapazitaet' },
    '_veranstaltung_dauer_stunden': { kind: 'dateDiff', from: 'beginn', to: 'ende', unit: 'hours' },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
