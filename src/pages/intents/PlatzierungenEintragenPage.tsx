/**
 * Platzierungen eintragen — 3-Schritt-Wizard plus Prüfen.
 * Steps: 1) Wettbewerb wählen → 2) Bestätigte Anmeldung wählen → 3) Platzierung eintragen → 4) Prüfen & speichern.
 * Reads: anmeldungen (Spalten teilnehmer, wettbewerb, startnummer, platzierung). Writes: anmeldungen.platzierung (update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useMemo, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import type { SelectItem } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup, fieldNumber, fieldRef } from '@/lib/journey';
import { usePlatzierungenEintragenFlow } from '@/lib/journey/flows/PlatzierungenEintragen';
import { tx } from '@/i18n';

export default function PlatzierungenEintragenPage() {
  const [step, setStep] = useState(1);
  const [wettbewerbId, setWettbewerbId] = useState<string | null>(null);

  const flow = usePlatzierungenEintragenFlow({
    steps: { anmeldungen: 2, platzierung: 3 },
    where: {
      anmeldungen: r => fieldLookup(r, 'anmeldestatus')?.key === 'bestaetigt',
    },
    items: {
      anmeldungen: (r, ctx) => {
        const nr = fieldNumber(r, 'startnummer');
        const platz = fieldNumber(r, 'platzierung');
        return {
          id: r.id,
          title: ctx.ref('teilnehmer') ?? tx('Ohne Teilnehmer'),
          subtitle: nr != null ? tx`Startnummer ${nr}` : tx('Ohne Startnummer'),
          stats: platz != null ? [{ label: tx('Platzierung'), value: platz }] : undefined,
        };
      },
    },
  });

  const search = flow.picks.anmeldungen;

  // Wettbewerbe, für die es bestätigte Anmeldungen gibt — aus den geladenen Anmeldungen abgeleitet
  const wettbewerbItems = useMemo<SelectItem[]>(() => {
    const counts = new Map<string, { title: string; n: number }>();
    for (const r of search.records) {
      const id = fieldRef(r, 'wettbewerb');
      if (!id) continue;
      const cur = counts.get(id);
      if (cur) cur.n += 1;
      else counts.set(id, { title: search.refLabel(r, 'wettbewerb') ?? tx('Ohne Bezeichnung'), n: 1 });
    }
    return Array.from(counts.entries())
      .map(([id, c]) => ({ id, title: c.title, stats: [{ label: tx('Anmeldungen'), value: c.n }] }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [search.records, search.refLabel]);

  const anmeldungItems = useMemo<SelectItem[]>(() => {
    if (!wettbewerbId) return [];
    const ids = new Set(search.records.filter(r => fieldRef(r, 'wettbewerb') === wettbewerbId).map(r => r.id));
    return search.select.items.filter(i => ids.has(i.id));
  }, [wettbewerbId, search.records, search.select.items]);

  const wettbewerbName = wettbewerbItems.find(w => w.id === wettbewerbId)?.title;

  return (
    <IntentWizardShell
      title={tx('Platzierungen eintragen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Nach dem Wettbewerb die Platzierung jedes Teilnehmers festhalten.'),
        needs: [tx('Das Ergebnis des Wettbewerbs')],
      }}
    >
      <WizardStep label={tx('Wettbewerb')} description={tx('Für welchen Wettbewerb trägst du Platzierungen ein?')}>
        <EntitySelectStep
          items={wettbewerbItems}
          loading={search.select.loading}
          error={search.select.error}
          avatar="none"
          create={false}
          searchPlaceholder={tx('Wettbewerb suchen …')}
          emptyText={tx('Es gibt noch keine bestätigten Anmeldungen. Bestätige zuerst Anmeldungen.')}
          selectedId={wettbewerbId}
          onSelect={id => setWettbewerbId(id)}
        />
      </WizardStep>
      <WizardStep
        label={tx('Teilnehmer')}
        description={wettbewerbName ? tx`Bestätigte Anmeldungen bei „${wettbewerbName}“ — wen trägst du ein?` : tx('Welche Anmeldung bekommt eine Platzierung?')}
      >
        {wettbewerbId ? (
          <EntitySelectStep
            items={anmeldungItems}
            loading={search.select.loading}
            error={search.select.error}
            entity={search.select.entity}
            port={search.select.port}
            filtered={search.select.filtered}
            adopt={search.select.adopt}
            create={false}
            avatar="initials"
            searchPlaceholder={tx('Teilnehmer suchen …')}
            emptyText={tx('Für diesen Wettbewerb gibt es keine bestätigten Anmeldungen.')}
            {...flow.pick('anmeldungen')}
          />
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>
      <WizardStep label={tx('Platzierung')} description={tx('Welchen Platz hat der Teilnehmer erreicht?')}>
        <div className="space-y-4">
          <Bound form={flow.forms.anmeldungen} name="platzierung" hint={tx('Zum Beispiel 1 für den ersten Platz')} />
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
            whatHappensNext={tx('Die Platzierung wird bei der Anmeldung gespeichert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Anmeldung bestätigen'), href: '#/intents/anmeldung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
