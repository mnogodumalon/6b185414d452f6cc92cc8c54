/**
 * Teilnehmer anmelden — 4-Schritt-Wizard.
 * Steps: 1) Teilnehmer wählen → 2) Wettbewerb wählen → 3) Haftungsausschluss & Zahlungsstatus → 4) Prüfen & speichern
 * (Anmelden oder Warteliste).
 * Reads: teilnehmer, wettbewerbe, anmeldungen (Belegung, Dublettenprüfung). Writes: anmeldungen (via useTeilnehmerAnmeldenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, BudgetTracker, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { BudgetTracker } from '@/components/blocks/BudgetTracker';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { combineFilters, fieldDate, fieldLookup, fieldNumber, fieldText, refFilter, useRecordCount } from '@/lib/journey';
import { useTeilnehmerAnmeldenFlow } from '@/lib/journey/flows/TeilnehmerAnmelden';
import type { TeilnehmerAnmeldenFlow } from '@/lib/journey/flows/TeilnehmerAnmelden';
import { tx } from '@/i18n';

export default function TeilnehmerAnmeldenPage() {
  const [step, setStep] = useState(1);
  const flowRef = useRef<TeilnehmerAnmeldenFlow | null>(null);

  const flow = useTeilnehmerAnmeldenFlow({
    steps: { teilnehmer: 1, wettbewerb: 2, zahlungsstatus: 3, haftungsausschluss: 3, bemerkung: 3 },
    items: {
      teilnehmer: r => ({
        id: r.id,
        title: `${fieldText(r, 'teilnehmer_vorname')} ${fieldText(r, 'teilnehmer_nachname')}`.trim(),
        subtitle: [fieldDate(r, 'geburtsdatum'), fieldText(r, 'teilnehmer_email')].filter(Boolean).join(' · '),
      }),
      wettbewerb: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'bezeichnung'),
        subtitle: [ctx.ref('veranstaltung'), fieldLookup(r, 'disziplin')?.label, fieldLookup(r, 'altersklasse')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
    },
    check: async ({ port }) => {
      const f = flowRef.current;
      const t = f?.forms.anmeldungen.get('teilnehmer') as string | undefined;
      const w = f?.forms.anmeldungen.get('wettbewerb') as string | undefined;
      if (!t || !w) return null;
      const existing = await port.list('anmeldungen', { filter: combineFilters(refFilter('teilnehmer', t), refFilter('wettbewerb', w)) });
      const taken = existing.some(
        r => fieldLookup(r, 'anmeldestatus')?.key !== 'storniert' && fieldRefIs(r.fields.wettbewerb, w) && fieldRefIs(r.fields.teilnehmer, t),
      );
      return taken ? tx('Dieser Teilnehmer ist für diesen Wettbewerb bereits angemeldet.') : null;
    },
  });
  flowRef.current = flow;

  const form = flow.forms.anmeldungen;
  const wettbewerbId = (form.get('wettbewerb') as string | undefined) || undefined;
  const wettbewerb = wettbewerbId ? flow.picks.wettbewerb.recordOf(wettbewerbId) : undefined;
  const maxTeilnehmer = wettbewerb ? fieldNumber(wettbewerb, 'max_teilnehmer') : null;

  const belegt = useRecordCount(flow.port, 'anmeldungen', {
    filter: wettbewerbId
      ? combineFilters(refFilter('wettbewerb', wettbewerbId), "r.v_anmeldestatus in ['angemeldet', 'bestaetigt']")
      : undefined,
    where: r => {
      const k = fieldLookup(r, 'anmeldestatus')?.key;
      return k === 'angemeldet' || k === 'bestaetigt';
    },
    enabled: Boolean(wettbewerbId),
  });
  const isFull = maxTeilnehmer != null && maxTeilnehmer > 0 && belegt.count != null && belegt.count >= maxTeilnehmer;

  const teilnehmerName = form.get('teilnehmer') ? flow.picks.teilnehmer.labelOf(form.get('teilnehmer') as string) : undefined;

  return (
    <IntentWizardShell
      title={tx('Teilnehmer anmelden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Einen Teilnehmer für einen Wettbewerb anmelden, notfalls auf die Warteliste.'),
        needs: [tx('Den Teilnehmer (schon erfasst)'), tx('Den Wettbewerb')],
      }}
    >
      <WizardStep label={tx('Teilnehmer')} description={tx('Wen möchtest du anmelden?')}>
        <EntitySelectStep
          {...flow.picks.teilnehmer.select}
          {...flow.pick('teilnehmer')}
          searchPlaceholder={tx('Vorname, Nachname oder E-Mail …')}
        />
      </WizardStep>

      <WizardStep label={tx('Wettbewerb')} description={tx('Für welchen Wettbewerb soll die Anmeldung gelten?')} needs={['teilnehmer']}>
        <EntitySelectStep
          {...flow.picks.wettbewerb.select}
          {...flow.pick('wettbewerb')}
          searchPlaceholder={tx('Bezeichnung des Wettbewerbs …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Bestätigungen')}
        description={tx('Haftungsausschluss bestätigen und Zahlungsstatus setzen.')}
        needs={['teilnehmer', 'wettbewerb']}
      >
        <div className="space-y-4">
          {wettbewerb && maxTeilnehmer != null && maxTeilnehmer > 0 && belegt.count != null && (
            <div className="space-y-2">
              <BudgetTracker
                format="count"
                unit={tx('Plätze')}
                budget={maxTeilnehmer}
                booked={belegt.count}
                label={tx('Belegung des Wettbewerbs')}
              />
              {isFull && (
                <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-800">
                  {tx('Dieser Wettbewerb ist voll — setze die Anmeldung im nächsten Schritt auf die Warteliste.')}
                </p>
              )}
            </div>
          )}
          <Bound form={form} name="zahlungsstatus" />
          <Bound form={form} name="haftungsausschluss" />
          <Bound form={form} name="bemerkung" rows={3} />
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Speichern')} description={tx('Alles richtig? Dann speichere die Anmeldung.')} needs={['teilnehmer', 'wettbewerb']}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            items={[{ key: 'plaetze', label: tx('Belegung'), value: belegungText(belegt.count, maxTeilnehmer, tx) }]}
            whatHappensNext={
              isFull
                ? tx`${teilnehmerName ?? tx('Der Teilnehmer')} wird auf die Warteliste gesetzt, weil der Wettbewerb voll ist.`
                : tx('Die Anmeldung wird mit dem heutigen Datum gespeichert und kann danach bestätigt werden.')
            }
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Weitere Anmeldung'), onClick: () => setStep(1) },
            { label: tx('Anmeldung bestätigen'), href: '#/intents/anmeldung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Im Ablauf „Anmeldung bestätigen“ kannst du die Anmeldung freigeben.')}
        />
      )}
    </IntentWizardShell>
  );
}

function fieldRefIs(value: unknown, id: string): boolean {
  return typeof value === 'string' && value.includes(id);
}

function belegungText(count: number | null, max: number | null, t: (s: string) => string): string {
  if (count == null) return '—';
  if (max == null || max <= 0) return String(count);
  return `${count} / ${max} ${t('Plätze')}`;
}
