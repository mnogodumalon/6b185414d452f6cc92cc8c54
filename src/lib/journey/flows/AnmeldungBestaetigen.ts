/**
 * useAnmeldungBestaetigenFlow — the plumbing of the flow « Anmeldung bestätigen », generated from the plan.
 *
 * Changes `anmeldungen`: the record to change is picked (`flow.pick('anmeldungen')`), the form is prefilled with its values; asks `anmeldestatus`, `zahlungsstatus`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useAnmeldungBestaetigenFlow({
 *     steps: { anmeldungen: 1, anmeldestatus: 2, zahlungsstatus: 2 },
 *     items: { anmeldungen: r => ({ id: r.id, title: fieldText(r, 'bemerkung') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.anmeldungen.select} {...flow.pick('anmeldungen')} />
 *     <Bound form={flow.forms.anmeldungen} name="anmeldestatus" />
 *     <Bound form={flow.forms.anmeldungen} name="zahlungsstatus" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} variants={flow.actions} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} undo={flow.undo} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { requestWizardStep } from '@/lib/journey/useStepForm';
import { reportReadFailure } from '@/lib/journey/readFailures';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type AnmeldungBestaetigenFieldKey = 'anmeldestatus' | 'anmeldungen' | 'zahlungsstatus';

export interface AnmeldungBestaetigenForms {
  anmeldungen: StepForm<'anmeldungen'>;
}

// Alias so the option generics stay readable.
type Key = AnmeldungBestaetigenFieldKey;

export interface AnmeldungBestaetigenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    anmeldungen?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    anmeldungen?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

const DEFAULT_STEPS: Record<string, number> = {"anmeldestatus": 2, "anmeldungen": 1, "zahlungsstatus": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const ANMELDUNGBESTAETIGEN_REVIEW_STEP = 3;
// a label of the plan in the page's language
function labelIn(m: Record<string, string>): string {
  const l = (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'de';
  return m[l.slice(0, 2)] ?? m.de ?? Object.values(m)[0] ?? '';
}
// the ways this flow may END (plan: success.actions) — the review shows one
// button per entry, the chosen one sets these values on the primary record
const ACTION_SETS: Record<string, FormValues> = { 'bestaetigen': {"anmeldestatus": "bestaetigt"}, 'bestaetigen-und-bezahlt': {"anmeldestatus": "bestaetigt", "zahlungsstatus": "bezahlt"} };
// the counter-action (plan: undo) — what puts the changed record back
const UNDO_SETS: Record<string, unknown> = {"anmeldestatus": "angemeldet"};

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
// The picked record as `?record=<id>` in the address — a reload or a shared
// address opens the flow on the same record (J-8). replaceState: no navigation.
function mirrorRecordParam(id: string | null): void {
  try {
    const [base, query = ''] = window.location.hash.split('?');
    const q = new URLSearchParams(query);
    if (id) q.set('record', id); else q.delete('record');
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${base}${qs ? `?${qs}` : ''}`);
  } catch {
    /* ignore */
  }
}

export function useAnmeldungBestaetigenFlow(options: AnmeldungBestaetigenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const variantRef = useRef<string | null>(null);   // the end action the person chose (PV-14)
  const [anmeldungenTargetId, setAnmeldungenTargetId] = useState<string | null>(null);
  const anmeldungen = useStepForm('anmeldungen', {
    fields: ["anmeldestatus", "zahlungsstatus"],
    steps: only(steps, ["anmeldestatus", "zahlungsstatus"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["anmeldestatus", "zahlungsstatus"]),
    messages: only(options.messages as Record<string, string> | undefined, ["anmeldestatus", "zahlungsstatus"]),
  });
  const forms: AnmeldungBestaetigenForms = { anmeldungen };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [anmeldungen];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    anmeldungen: useRecordSearch(servicePort, 'anmeldungen', withPickPolicy('anmeldungen', {
      searchFields: ["bemerkung"] as never,
      filter: "r.v_anmeldestatus in ['angemeldet', 'warteliste']",
      where: (r: JourneyRecord) => (["angemeldet", "warteliste"].includes(fieldLookup(r, "anmeldestatus")?.key ?? '')) && (options.where?.anmeldungen?.(r) ?? true),
      toItem: options.items?.anmeldungen as never,
      includeTaken: true,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:anmeldung-bestaetigen:read:${entity}`);
  const picks = {
    anmeldungen: { ...searches.anmeldungen, select: { ...searches.anmeldungen.select, create: false as boolean, hint: hintFor('anmeldungen', 'anmeldungen', {"conditions": [{"field": "anmeldestatus", "op": "in", "value": ["angemeldet", "warteliste"]}], "mode": "all"} as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'anmeldungen', entity: 'anmeldungen', form: anmeldungen, label: nounOne('anmeldungen', entityLabel('anmeldungen')), primary: true,
      updates: () => anmeldungenTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => anmeldungenTargetId
        ? { key: 'target:anmeldungen', label: nounOne('anmeldungen', entityLabel('anmeldungen')), value: picks.anmeldungen.labelOf(anmeldungenTargetId) ?? anmeldungenTargetId, step: steps.anmeldungen }
        : undefined,
      values: (): FormValues => ({
        ...(variantRef.current ? ACTION_SETS[variantRef.current] ?? {} : {}),
      }),
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'anmeldung-bestaetigen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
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
    { const v = linkedParams.get('anmeldestatus'); if (v !== null && isEmptyValue(anmeldungen.get('anmeldestatus'))) (anmeldungen.set as (k: string, v: unknown) => void)('anmeldestatus', coerce(anmeldungen, 'anmeldestatus', v)); }
    { const v = linkedParams.get('zahlungsstatus'); if (v !== null && isEmptyValue(anmeldungen.get('zahlungsstatus'))) (anmeldungen.set as (k: string, v: unknown) => void)('zahlungsstatus', coerce(anmeldungen, 'zahlungsstatus', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    anmeldungen: {
      selectedId: anmeldungenTargetId,
      onSelect: (id: string) => {
        setAnmeldungenTargetId(id);
        const rec = picks.anmeldungen.recordOf(id);
        if (rec) anmeldungen.reset({ anmeldestatus: fieldLookup(rec, "anmeldestatus")?.key, zahlungsstatus: fieldLookup(rec, "zahlungsstatus")?.key, });
        // survives a reload: in the draft's side data, and as `?record=` in the address (J-8)
        writeJourneyExtra('anmeldung-bestaetigen', 'target:anmeldungen', id);
        mirrorRecordParam(id);
      },
      get record(): JourneyRecord | undefined { return anmeldungenTargetId ? picks.anmeldungen.recordOf(anmeldungenTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/anmeldung-bestaetigen?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  // After a reload the pick comes back the same way: from the address, else
  // from the draft's side data (J-8).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record')
    ?? readJourneyExtra<string>('anmeldung-bestaetigen', 'target:anmeldungen'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('anmeldungen', linkedId).then(rec => {
      if (!on || !rec || !((r: JourneyRecord) => ["angemeldet", "warteliste"].includes(fieldLookup(r, "anmeldestatus")?.key ?? ''))(rec)) return;
      reportReadFailure('anmeldung-bestaetigen:linked', null);
      picks.anmeldungen.adopt(rec);
      targets.anmeldungen.onSelect(rec.id);
      // the link named the record — start after the steps that pick it, without the start screen
      const after = Math.max(...Object.keys(targets).map(k => steps[k] ?? 1)) + 1;
      if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') === linkedId) requestWizardStep(after);
    }).catch(() => { if (on) reportReadFailure('anmeldung-bestaetigen:linked', 'anmeldungen'); });
    return () => { on = false; reportReadFailure('anmeldung-bestaetigen:linked', null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: AnmeldungBestaetigenFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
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
  const pickMany = (field: AnmeldungBestaetigenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); setAnmeldungenTargetId(null); writeJourneyExtra('anmeldung-bestaetigen', 'target:anmeldungen', null); mirrorRecordParam(null); };

  /** The ways this flow may end — spread as `variants={flow.actions}` onto <SummaryStep> (PV-14). */
  const flowActions = [
    { id: 'bestaetigen', label: labelIn({"de": "Best\u00e4tigen", "en": "Confirm"}), confirm: () => { variantRef.current = 'bestaetigen'; return submit.run(); } },
    { id: 'bestaetigen-und-bezahlt', label: labelIn({"de": "Best\u00e4tigen und als bezahlt markieren", "en": "Confirm and mark as paid"}), confirm: () => { variantRef.current = 'bestaetigen-und-bezahlt'; return submit.run(); } },
  ];
  /** The counter-action of the changed record — `undo={flow.undo}` on <SuccessStep> (PV-15). */
  const flowUndo = anmeldungenTargetId
    ? { label: labelIn({"de": "Best\u00e4tigung zur\u00fccknehmen", "en": "Withdraw confirmation"}), run: async () => {
        const id = anmeldungenTargetId;
        await servicePort.update('anmeldungen', id, UNDO_SETS);
        // the way back is a write like any other: the record's doors follow (a reopened record
        // takes submissions again, EF-58) and the overview re-reads
        if (Object.values(DOOR_PARENTS).some(d => d.entity === 'anmeldungen')) await syncDoorsAfterWrite('anmeldungen', id, UNDO_SETS);
        window.dispatchEvent(new CustomEvent('assistant:data-changed'));
      } }
    : undefined;
  return {
    slug: 'anmeldung-bestaetigen' as const,
    draftKey: 'anmeldung-bestaetigen' as const,    actions: flowActions,    undo: flowUndo,    entity: 'anmeldungen' as const,
    form: anmeldungen,
    forms, formList, picks, submit, steps, targets,    reviewStep: ANMELDUNGBESTAETIGEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type AnmeldungBestaetigenFlow = ReturnType<typeof useAnmeldungBestaetigenFlow>;
