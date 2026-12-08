// Auto-generated. Per-entity form-enhancements config for "Anmeldungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["teilnehmer", "wettbewerb"], "cols": "1fr 1fr"}, {"row": ["anmeldedatum", "startnummer"], "cols": "1fr 1fr"}, {"row": ["anmeldestatus", "zahlungsstatus"], "cols": "1fr 1fr"}, "haftungsausschluss", "platzierung", "bemerkung"],
  defaults: {
    'anmeldedatum': { kind: 'today' },
    'anmeldestatus': { kind: 'lookup', key: 'angemeldet', label: 'Angemeldet' },
    'zahlungsstatus': { kind: 'lookup', key: 'offen', label: 'Offen' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
