/**
 * useVeranstaltungPlanenFlow — the plumbing of the flow « Veranstaltung planen », generated from the plan.
 *
 * Writes `veranstaltungen`: asks `titel`, `beschreibung`, `beginn`, `ende`, `ort`, `eintrittspreis`, `max_besucher`; sets `status` itself.
Writes `wettbewerbe` (only when the person fills it) SEVERAL times — one record per entry of `flow.lists.wettbewerbe`; the form is the editor of one entry: asks `bezeichnung`, `disziplin`, `altersklasse`, `startzeit`, `max_teilnehmer`, `startgebuehr`, `regeln`; links `veranstaltung` ← the created `veranstaltungen`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 4)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useVeranstaltungPlanenFlow({
 *     steps: { ort: 1, titel: 2, beschreibung: 2, beginn: 2, ende: 2, eintrittspreis: 2, max_besucher: 2, bezeichnung: 3, disziplin: 3, altersklasse: 3, startzeit: 3, max_teilnehmer: 3, startgebuehr: 3, regeln: 3 },
 *     items: { ort: r => ({ id: r.id, title: fieldText(r, 'ort_name') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.ort.select} {...flow.pick('ort')} />
 *     <Bound form={flow.forms.veranstaltungen} name="titel" />
 *     <Bound form={flow.forms.veranstaltungen} name="beschreibung" />
 *     <Bound form={flow.forms.veranstaltungen} name="beginn" />
 *     <Bound form={flow.forms.veranstaltungen} name="ende" />
 *     <Bound form={flow.forms.veranstaltungen} name="eintrittspreis" />
 *     <Bound form={flow.forms.veranstaltungen} name="max_besucher" />
 *     <ListEntries list={flow.lists.wettbewerbe}><Bound form={flow.forms.wettbewerbe} name="bezeichnung" /><Bound form={flow.forms.wettbewerbe} name="disziplin" /><Bound form={flow.forms.wettbewerbe} name="altersklasse" /><Bound form={flow.forms.wettbewerbe} name="startzeit" /><Bound form={flow.forms.wettbewerbe} name="max_teilnehmer" /><Bound form={flow.forms.wettbewerbe} name="startgebuehr" /><Bound form={flow.forms.wettbewerbe} name="regeln" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} variants={flow.actions} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type VeranstaltungPlanenFieldKey = 'altersklasse' | 'beginn' | 'beschreibung' | 'bezeichnung' | 'disziplin' | 'eintrittspreis' | 'ende' | 'max_besucher' | 'max_teilnehmer' | 'ort' | 'regeln' | 'startgebuehr' | 'startzeit' | 'titel';

export interface VeranstaltungPlanenForms {
  veranstaltungen: StepForm<'veranstaltungen'>;
  wettbewerbe: StepForm<'wettbewerbe'>;
}

// Alias so the option generics stay readable.
type Key = VeranstaltungPlanenFieldKey;

export interface VeranstaltungPlanenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    ort?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    ort?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"altersklasse": 3, "beginn": 2, "beschreibung": 2, "bezeichnung": 3, "disziplin": 3, "eintrittspreis": 2, "ende": 2, "max_besucher": 2, "max_teilnehmer": 3, "ort": 1, "regeln": 3, "startgebuehr": 3, "startzeit": 3, "titel": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const VERANSTALTUNGPLANEN_REVIEW_STEP = 4;
// a label of the plan in the page's language
function labelIn(m: Record<string, string>): string {
  const l = (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'de';
  return m[l.slice(0, 2)] ?? m.de ?? Object.values(m)[0] ?? '';
}
// the ways this flow may END (plan: success.actions) — the review shows one
// button per entry, the chosen one sets these values on the primary record
const ACTION_SETS: Record<string, FormValues> = { 'anlegen': {"status": "geplant"}, 'anlegen-und-bestaetigen': {"status": "bestaetigt"} };

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useVeranstaltungPlanenFlow(options: VeranstaltungPlanenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const variantRef = useRef<string | null>(null);   // the end action the person chose (PV-14)
  const veranstaltungen = useStepForm('veranstaltungen', {
    fields: ["titel", "beschreibung", "beginn", "ende", "ort", "eintrittspreis", "max_besucher"],
    steps: only(steps, ["titel", "beschreibung", "beginn", "ende", "ort", "eintrittspreis", "max_besucher"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["titel", "beschreibung", "beginn", "ende", "ort", "eintrittspreis", "max_besucher"]),
    messages: only(options.messages as Record<string, string> | undefined, ["titel", "beschreibung", "beginn", "ende", "ort", "eintrittspreis", "max_besucher"]),
  });
  const wettbewerbe = useStepForm('wettbewerbe', {
    fields: ["bezeichnung", "disziplin", "altersklasse", "startzeit", "max_teilnehmer", "startgebuehr", "regeln"],
    steps: only(steps, ["bezeichnung", "disziplin", "altersklasse", "startzeit", "max_teilnehmer", "startgebuehr", "regeln"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["bezeichnung", "disziplin", "altersklasse", "startzeit", "max_teilnehmer", "startgebuehr", "regeln"]),
    messages: only(options.messages as Record<string, string> | undefined, ["bezeichnung", "disziplin", "altersklasse", "startzeit", "max_teilnehmer", "startgebuehr", "regeln"]),
  });
  const [wettbewerbeEntries, setWettbewerbeEntries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('veranstaltung-planen', 'list:wettbewerbe') ?? []);
  useEffect(() => { writeJourneyExtra('veranstaltung-planen', 'list:wettbewerbe', wettbewerbeEntries.length ? wettbewerbeEntries : null); }, [wettbewerbeEntries]);
  const forms: VeranstaltungPlanenForms = { veranstaltungen, wettbewerbe };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [veranstaltungen];
  const allForms: StepForm[] = [veranstaltungen, wettbewerbe];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    ort: useRecordSearch(servicePort, 'veranstaltungsorte', withPickPolicy('ort', {
      searchFields: ["ort_name", "stadt"] as never,
      where: options.where?.ort,
      toItem: options.items?.ort as never,
      claim: 'veranstaltungen.ort',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:veranstaltung-planen:read:${entity}`);
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:veranstaltung-planen:write:${entity}.${field}`,
  });
  const picks = {
    ort: { ...searches.ort, select: { ...searches.ort.select, create: false as boolean, hint: hintFor('ort', 'veranstaltungsorte', null as PickWhere | null) } },
  };

  const wettbewerbeFilled = hasValues(wettbewerbe);
  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    wettbewerbe: {
      entries: wettbewerbeEntries,
      count: wettbewerbeEntries.length,
      label: nounOne('wettbewerbe', entityLabel('wettbewerbe')),
      /** Validates the editor and takes its values as one more `wettbewerbe`; false when a required field is empty. */
      add: (): boolean => {
        if (!wettbewerbe.validate()) return false;
        const rows = wettbewerbe.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = wettbewerbe.payload();
        const labels = { ...wettbewerbe.labels };
        setWettbewerbeEntries(list => [...list, { id, values, labels, rows }]);
        wettbewerbe.reset();
        return true;
      },
      remove: (id: string) => setWettbewerbeEntries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = wettbewerbeEntries.find(x => x.id === id);
        if (!e) return;
        setWettbewerbeEntries(list => list.filter(x => x.id !== id));
        wettbewerbe.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    {
      key: 'veranstaltungen', entity: 'veranstaltungen', form: veranstaltungen, label: nounOne('veranstaltungen', entityLabel('veranstaltungen')), primary: true,
      values: (): FormValues => ({
        status: policyFixedValue('veranstaltungen', 'status') ?? "geplant",
        ...(variantRef.current ? ACTION_SETS[variantRef.current] ?? {} : {}),
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('veranstaltungen', 'status', policyFixedValue('veranstaltungen', 'status') ?? "geplant")],
    },
    ...wettbewerbeEntries.map((entry, i) => ({
      key: `wettbewerbe:${entry.id}`, entity: 'wettbewerbe', label: `${nounOne('wettbewerbe', entityLabel('wettbewerbe'))} ${i + 1}`,
      needs: ['veranstaltungen'],
      link: { veranstaltung: 'veranstaltungen' },
      values: (): FormValues => ({
        ...entry.values,
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `wettbewerbe:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'veranstaltung-planen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('titel'); if (v !== null && isEmptyValue(veranstaltungen.get('titel'))) (veranstaltungen.set as (k: string, v: unknown) => void)('titel', coerce(veranstaltungen, 'titel', v)); }
    { const v = linkedParams.get('beschreibung'); if (v !== null && isEmptyValue(veranstaltungen.get('beschreibung'))) (veranstaltungen.set as (k: string, v: unknown) => void)('beschreibung', coerce(veranstaltungen, 'beschreibung', v)); }
    { const v = linkedParams.get('beginn'); if (v !== null && isEmptyValue(veranstaltungen.get('beginn'))) (veranstaltungen.set as (k: string, v: unknown) => void)('beginn', coerce(veranstaltungen, 'beginn', v)); }
    { const v = linkedParams.get('ende'); if (v !== null && isEmptyValue(veranstaltungen.get('ende'))) (veranstaltungen.set as (k: string, v: unknown) => void)('ende', coerce(veranstaltungen, 'ende', v)); }
    { const v = linkedParams.get('eintrittspreis'); if (v !== null && isEmptyValue(veranstaltungen.get('eintrittspreis'))) (veranstaltungen.set as (k: string, v: unknown) => void)('eintrittspreis', coerce(veranstaltungen, 'eintrittspreis', v)); }
    { const v = linkedParams.get('max_besucher'); if (v !== null && isEmptyValue(veranstaltungen.get('max_besucher'))) (veranstaltungen.set as (k: string, v: unknown) => void)('max_besucher', coerce(veranstaltungen, 'max_besucher', v)); }
    {
      const cur = forms.veranstaltungen.get('ort');
      const fromLink = linkedParams.get('ort');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.veranstaltungen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('veranstaltungsorte', id).then(rec => {
        if (!on || !rec) return;
        picks.ort.adopt(rec);
        const name = picks.ort.labelOf(rec.id) ?? rec.id;
        (forms.veranstaltungen.set as (k: string, v: unknown, l?: string) => void)('ort', rec.id, name);
        prefillFrom('ort', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: VeranstaltungPlanenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: VeranstaltungPlanenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['bezeichnung'] !== n || (hasValues(wettbewerbe) ? lists.wettbewerbe.add() : wettbewerbeEntries.length > 0 || wettbewerbe.validate()));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); wettbewerbe.reset(); setWettbewerbeEntries([]); };

  /** The ways this flow may end — spread as `variants={flow.actions}` onto <SummaryStep> (PV-14). */
  const flowActions = [
    { id: 'anlegen', label: labelIn({"de": "Als geplant anlegen", "en": "Create as planned"}), confirm: () => { variantRef.current = 'anlegen'; return submit.run(); } },
    { id: 'anlegen-und-bestaetigen', label: labelIn({"de": "Anlegen und best\u00e4tigen", "en": "Create and confirm"}), confirm: () => { variantRef.current = 'anlegen-und-bestaetigen'; return submit.run(); } },
  ];
  return {
    slug: 'veranstaltung-planen' as const,
    draftKey: 'veranstaltung-planen' as const,    actions: flowActions,    entity: 'veranstaltungen' as const,
    form: veranstaltungen,
    forms, formList, picks, submit, steps, lists,    reviewStep: VERANSTALTUNGPLANEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type VeranstaltungPlanenFlow = ReturnType<typeof useVeranstaltungPlanenFlow>;
