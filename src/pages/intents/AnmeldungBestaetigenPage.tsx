/**
 * Anmeldung bestätigen — 3-Schritt-Wizard.
 * Steps: 1) Anmeldung wählen → 2) Status und Zahlung setzen → 3) Prüfen & bestätigen.
 * Reads: anmeldungen (Teilnehmer, Wettbewerb, Status, Zahlungsstatus). Writes: anmeldungen (update über den Flow-Hook).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup } from '@/lib/journey';
import { useAnmeldungBestaetigenFlow } from '@/lib/journey/flows/AnmeldungBestaetigen';
import { tx } from '@/i18n';

export default function AnmeldungBestaetigenPage() {
  const [step, setStep] = useState(1);
  const flow = useAnmeldungBestaetigenFlow({
    steps: { anmeldungen: 1, anmeldestatus: 2, zahlungsstatus: 2 },
    items: {
      anmeldungen: (r, ctx) => ({
        id: r.id,
        title: ctx.ref('teilnehmer') ?? tx('Ohne Teilnehmer'),
        subtitle: [ctx.ref('wettbewerb'), fieldLookup(r, 'anmeldestatus')?.label].filter(Boolean).join(' · '),
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Anmeldung bestätigen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine offene Anmeldung bestätigen und die Zahlung festhalten.'),
        needs: [tx('Eine Anmeldung mit Status „angemeldet“ oder „Warteliste“')],
      }}
    >
      <WizardStep label={tx('Anmeldung')} description={tx('Welche Anmeldung möchtest du bestätigen?')}>
        <EntitySelectStep
          {...flow.picks.anmeldungen.select}
          {...flow.pick('anmeldungen')}
          searchPlaceholder={tx('Teilnehmer oder Wettbewerb suchen …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Status')}
        description={tx('Neuen Status und Zahlungsstatus festlegen.')}
        needs={['anmeldungen']}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.anmeldungen} name="anmeldestatus" />
          <Bound form={flow.forms.anmeldungen} name="zahlungsstatus" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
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
            whatHappensNext={tx('Die Anmeldung wird mit dem neuen Status gespeichert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Teilnehmer anmelden'), href: '#/intents/teilnehmer-anmelden' },
            { label: tx('Platzierungen eintragen'), href: '#/intents/platzierungen-eintragen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
