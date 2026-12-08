/**
 * Veranstaltung planen — 4-Schritt-Wizard.
 * Steps: 1) Ort wählen & Titel, Beginn, Ende → 2) Eintrittspreis & Besucherzahl → 3) Wettbewerbe erfassen → 4) Prüfen & anlegen.
 * Reads: veranstaltungsorte. Writes: veranstaltungen, wettbewerbe (mehrere pro Durchlauf).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber } from '@/lib/journey';
import { useVeranstaltungPlanenFlow } from '@/lib/journey/flows/VeranstaltungPlanen';
import { tx } from '@/i18n';

export default function VeranstaltungPlanenPage() {
  const [step, setStep] = useState(1);
  const flow = useVeranstaltungPlanenFlow({
    steps: {
      ort: 1, titel: 1, beschreibung: 1, beginn: 1, ende: 1,
      eintrittspreis: 2, max_besucher: 2,
      bezeichnung: 3, disziplin: 3, altersklasse: 3, startzeit: 3, max_teilnehmer: 3, startgebuehr: 3, regeln: 3,
    },
    items: {
      ort: r => {
        const kap = fieldNumber(r, 'kapazitaet');
        return {
          id: r.id,
          title: fieldText(r, 'ort_name'),
          subtitle: [fieldText(r, 'stadt'), kap != null ? tx`${kap} Personen` : ''].filter(Boolean).join(' · '),
        };
      },
    },
  });

  const veranstaltung = flow.forms.veranstaltungen;
  const ortId = veranstaltung.get('ort') as string | null | undefined;
  const ortRecord = ortId ? flow.picks.ort.recordOf(ortId) : undefined;
  const kapazitaet = ortRecord ? fieldNumber(ortRecord, 'kapazitaet') : null;
  const maxBesucher = Number(veranstaltung.get('max_besucher') ?? 0);
  const overshoot = kapazitaet != null && maxBesucher > kapazitaet;

  return (
    <IntentWizardShell
      title={tx('Veranstaltung planen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Veranstaltung mit Ort anlegen und gleich mehrere Wettbewerbe erfassen.'),
        needs: [tx('Titel und Zeitraum'), tx('Ort der Veranstaltung'), tx('Wettbewerbe mit Disziplin und Startzeit')],
      }}
    >
      <WizardStep label={tx('Ort & Termin')} description={tx('Wähle den Ort und gib Titel, Beginn und Ende an.')}>
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.ort.select}
            {...flow.pick('ort')}
            searchPlaceholder={tx('Name oder Stadt …')}
          />
          <Bound form={veranstaltung} name="titel" />
          <Bound form={veranstaltung} name="beschreibung" rows={3} />
          <Bound form={veranstaltung} name="beginn" />
          <Bound form={veranstaltung} name="ende" />
          <StepNav
            hideBack
            onNext={() => flow.validateStep(1)}
            nextStepLabel={tx('Preis & Besucher')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Preis & Besucher')}
        description={tx('Wie viel kostet der Eintritt und wie viele Besucher sind erlaubt?')}
      >
        <div className="space-y-4">
          <Bound form={veranstaltung} name="eintrittspreis" />
          <Bound form={veranstaltung} name="max_besucher" />
          {kapazitaet != null && (
            <p className={overshoot ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
              {overshoot
                ? tx`Der Ort fasst nur ${kapazitaet} Personen — die Besucherzahl liegt darüber.`
                : tx`Der gewählte Ort hat Platz für ${kapazitaet} Personen.`}
            </p>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Wettbewerbe')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Wettbewerbe')}
        description={tx('Erfasse einen oder mehrere Wettbewerbe — jeder mit „Hinzufügen“ speichern.')}
      >
        <div className="space-y-4">
          <ListEntries list={flow.lists.wettbewerbe}>
            <Bound form={flow.forms.wettbewerbe} name="bezeichnung" />
            <Bound form={flow.forms.wettbewerbe} name="disziplin" />
            <Bound form={flow.forms.wettbewerbe} name="altersklasse" />
            <Bound form={flow.forms.wettbewerbe} name="startzeit" />
            <Bound form={flow.forms.wettbewerbe} name="max_teilnehmer" />
            <Bound form={flow.forms.wettbewerbe} name="startgebuehr" />
            <Bound form={flow.forms.wettbewerbe} name="regeln" rows={3} />
          </ListEntries>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Die Veranstaltung und alle erfassten Wettbewerbe werden angelegt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Teilnehmer anmelden'), href: '#/intents/teilnehmer-anmelden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Jetzt können sich Teilnehmer für die Wettbewerbe anmelden.')}
        />
      )}
    </IntentWizardShell>
  );
}
