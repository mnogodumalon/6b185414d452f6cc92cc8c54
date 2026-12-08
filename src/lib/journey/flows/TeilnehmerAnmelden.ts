/**
 * useTeilnehmerAnmeldenFlow — the plumbing of the flow « Teilnehmer anmelden », generated from the plan.
 *
 * Writes `anmeldungen`: asks `teilnehmer`, `wettbewerb`, `zahlungsstatus`, `haftungsausschluss`, `bemerkung`; sets `anmeldedatum`, `anmeldestatus` itself.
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
 *   const flow = useTeilnehmerAnmeldenFlow({
 *     steps: { teilnehmer: 1, wettbewerb: 2, zahlungsstatus: 3, haftungsausschluss: 3, bemerkung: 3 },
 *     items: { teilnehmer: r => ({ id: r.id, title: fieldText(r, 'teilnehmer_nachname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.teilnehmer.select} {...flow.pick('teilnehmer')} />
 *     <EntitySelectStep {...flow.picks.wettbewerb.select} {...flow.pick('wettbewerb')} />
 *     <Bound form={flow.forms.anmeldungen} name="zahlungsstatus" />
 *     <Bound form={flow.forms.anmeldungen} name="haftungsausschluss" />
 *     <Bound form={flow.forms.anmeldungen} name="bemerkung" />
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

export type TeilnehmerAnmeldenFieldKey = 'bemerkung' | 'haftungsausschluss' | 'teilnehmer' | 'wettbewerb' | 'zahlungsstatus';

export interface TeilnehmerAnmeldenForms {
  anmeldungen: StepForm<'anmeldungen'>;
}

// Alias so the option generics stay readable.
type Key = TeilnehmerAnmeldenFieldKey;

export interface TeilnehmerAnmeldenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    teilnehmer?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
    wettbewerb?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    teilnehmer?: (record: JourneyRecord) => boolean;
    wettbewerb?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

const DEFAULT_STEPS: Record<string, number> = {"bemerkung": 3, "haftungsausschluss": 3, "teilnehmer": 1, "wettbewerb": 2, "zahlungsstatus": 3};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const TEILNEHMERANMELDEN_REVIEW_STEP = 4;
// a label of the plan in the page's language
function labelIn(m: Record<string, string>): string {
  const l = (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'de';
  return m[l.slice(0, 2)] ?? m.de ?? Object.values(m)[0] ?? '';
}
// the ways this flow may END (plan: success.actions) — the review shows one
// button per entry, the chosen one sets these values on the primary record
const ACTION_SETS: Record<string, FormValues> = { 'anmelden': {"anmeldestatus": "angemeldet"}, 'auf-warteliste': {"anmeldestatus": "warteliste"} };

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

export function useTeilnehmerAnmeldenFlow(options: TeilnehmerAnmeldenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const variantRef = useRef<string | null>(null);   // the end action the person chose (PV-14)
  const anmeldungen = useStepForm('anmeldungen', {
    fields: ["teilnehmer", "wettbewerb", "zahlungsstatus", "haftungsausschluss", "bemerkung"],
    steps: only(steps, ["teilnehmer", "wettbewerb", "zahlungsstatus", "haftungsausschluss", "bemerkung"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["teilnehmer", "wettbewerb", "zahlungsstatus", "haftungsausschluss", "bemerkung"]),
    messages: only(options.messages as Record<string, string> | undefined, ["teilnehmer", "wettbewerb", "zahlungsstatus", "haftungsausschluss", "bemerkung"]),
  });
  const forms: TeilnehmerAnmeldenForms = { anmeldungen };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [anmeldungen];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    teilnehmer: useRecordSearch(servicePort, 'teilnehmer', withPickPolicy('teilnehmer', {
      searchFields: ["teilnehmer_nachname", "teilnehmer_vorname"] as never,
      where: options.where?.teilnehmer,
      toItem: options.items?.teilnehmer as never,
      claim: 'anmeldungen.teilnehmer',
    })),
    wettbewerb: useRecordSearch(servicePort, 'wettbewerbe', withPickPolicy('wettbewerb', {
      searchFields: ["bezeichnung"] as never,
      filter: "r.v_startzeit >= now()",
      where: (r: JourneyRecord) => ((fieldDate(r, "startzeit") ?? '') >= isoDaysFromToday(0)) && (options.where?.wettbewerb?.(r) ?? true),
      toItem: options.items?.wettbewerb as never,
      claim: 'anmeldungen.wettbewerb',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:teilnehmer-anmelden:read:${entity}`);
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:teilnehmer-anmelden:write:${entity}.${field}`,
  });
  const picks = {
    teilnehmer: { ...searches.teilnehmer, select: { ...searches.teilnehmer.select, create: true as boolean, hint: hintFor('teilnehmer', 'teilnehmer', null as PickWhere | null) } },
    wettbewerb: { ...searches.wettbewerb, select: { ...searches.wettbewerb.select, create: false as boolean, hint: hintFor('wettbewerb', 'wettbewerbe', {"conditions": [{"field": "startzeit", "op": "gte", "value": {"rel": "today"}}], "mode": "all"} as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'anmeldungen', entity: 'anmeldungen', form: anmeldungen, label: nounOne('anmeldungen', entityLabel('anmeldungen')), primary: true,
      values: (): FormValues => ({
        anmeldedatum: policyFixedValue('anmeldungen', 'anmeldedatum') ?? todayIso(),
        anmeldestatus: policyFixedValue('anmeldungen', 'anmeldestatus') ?? "angemeldet",
        ...(variantRef.current ? ACTION_SETS[variantRef.current] ?? {} : {}),
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('anmeldungen', 'anmeldestatus', policyFixedValue('anmeldungen', 'anmeldestatus') ?? "angemeldet")],

      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "fortlaufend \u00fcber alle Wettbewerbe", "id": "startnummer-format", "question": "Wie sollen Startnummern vergeben werden?"}],
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'teilnehmer-anmelden', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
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
    { const v = linkedParams.get('zahlungsstatus'); if (v !== null && isEmptyValue(anmeldungen.get('zahlungsstatus'))) (anmeldungen.set as (k: string, v: unknown) => void)('zahlungsstatus', coerce(anmeldungen, 'zahlungsstatus', v)); }
    { const v = linkedParams.get('haftungsausschluss'); if (v !== null && isEmptyValue(anmeldungen.get('haftungsausschluss'))) (anmeldungen.set as (k: string, v: unknown) => void)('haftungsausschluss', coerce(anmeldungen, 'haftungsausschluss', v)); }
    { const v = linkedParams.get('bemerkung'); if (v !== null && isEmptyValue(anmeldungen.get('bemerkung'))) (anmeldungen.set as (k: string, v: unknown) => void)('bemerkung', coerce(anmeldungen, 'bemerkung', v)); }
    {
      const cur = forms.anmeldungen.get('teilnehmer');
      const fromLink = linkedParams.get('teilnehmer');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.anmeldungen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('teilnehmer', id).then(rec => {
        if (!on || !rec) return;
        picks.teilnehmer.adopt(rec);
        const name = picks.teilnehmer.labelOf(rec.id) ?? rec.id;
        (forms.anmeldungen.set as (k: string, v: unknown, l?: string) => void)('teilnehmer', rec.id, name);
        prefillFrom('teilnehmer', rec);
      }).catch(() => undefined);
    }
    {
      const cur = forms.anmeldungen.get('wettbewerb');
      const fromLink = linkedParams.get('wettbewerb');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.anmeldungen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('wettbewerbe', id).then(rec => {
        if (!on || !rec) return;
        picks.wettbewerb.adopt(rec);
        const name = picks.wettbewerb.labelOf(rec.id) ?? rec.id;
        (forms.anmeldungen.set as (k: string, v: unknown, l?: string) => void)('wettbewerb', rec.id, name);
        prefillFrom('wettbewerb', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: TeilnehmerAnmeldenFieldKey) => {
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
  const pickMany = (field: TeilnehmerAnmeldenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); };

  /** The ways this flow may end — spread as `variants={flow.actions}` onto <SummaryStep> (PV-14). */
  const flowActions = [
    { id: 'anmelden', label: labelIn({"de": "Anmelden", "en": "Register"}), confirm: () => { variantRef.current = 'anmelden'; return submit.run(); } },
    { id: 'auf-warteliste', label: labelIn({"de": "Auf die Warteliste setzen", "en": "Put on waiting list"}), confirm: () => { variantRef.current = 'auf-warteliste'; return submit.run(); } },
  ];
  return {
    slug: 'teilnehmer-anmelden' as const,
    draftKey: 'teilnehmer-anmelden' as const,    actions: flowActions,    entity: 'anmeldungen' as const,
    form: anmeldungen,
    forms, formList, picks, submit, steps,    reviewStep: TEILNEHMERANMELDEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type TeilnehmerAnmeldenFlow = ReturnType<typeof useTeilnehmerAnmeldenFlow>;
