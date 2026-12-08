import { useMemo, useState } from 'react';
import { format, parseISO, isAfter, startOfDay } from 'date-fns';
import { IconPlus, IconClipboardList, IconCash, IconUsersGroup, IconCalendarEvent, IconTrophy } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey, formatDate } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatCard, StatCardRow } from '@/components/StatCard';
import { WorkList, type WorkListItem } from '@/components/WorkList';
import { CalendarWidget, useCalendar, type CalendarEvent } from '@/components/widgets/CalendarWidget';

type Filter = 'offen' | 'zahlung';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const crud = useEntityCrud(data);
  const clock = useClock();
  const cal = useCalendar({ initialView: 'month' });
  const [filter, setFilter] = useState<Filter>('offen');

  const veranstaltungen = crud.enriched.veranstaltungen;
  const wettbewerbe = crud.enriched.wettbewerbe;
  const anmeldungen = crud.enriched.anmeldungen;

  const today = startOfDay(clock);

  // Abgesagte und abgeschlossene Veranstaltungen ausblenden
  const aktiveVeranstaltungen = useMemo(
    () => veranstaltungen.filter(v => {
      const s = lookupKey(v.fields.status);
      return s !== 'abgesagt' && s !== 'abgeschlossen';
    }),
    [veranstaltungen],
  );
  const aktiveIds = useMemo(() => new Set(aktiveVeranstaltungen.map(v => v.record_id)), [aktiveVeranstaltungen]);

  const kommende = useMemo(
    () => aktiveVeranstaltungen
      .filter(v => v.fields.beginn && isAfter(parseISO(v.fields.beginn), today))
      .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? '')),
    [aktiveVeranstaltungen, today],
  );

  const aktiveWettbewerbe = useMemo(
    () => wettbewerbe.filter(w => {
      const vid = extractRecordId(w.fields.veranstaltung);
      return !vid || aktiveIds.has(vid);
    }),
    [wettbewerbe, aktiveIds],
  );
  const aktiveWettbewerbIds = useMemo(() => new Set(aktiveWettbewerbe.map(w => w.record_id)), [aktiveWettbewerbe]);

  // Stornierte Anmeldungen zählen nicht mit
  const gueltige = useMemo(
    () => anmeldungen.filter(a => {
      if (lookupKey(a.fields.anmeldestatus) === 'storniert') return false;
      const wid = extractRecordId(a.fields.wettbewerb);
      return !wid || aktiveWettbewerbIds.has(wid);
    }),
    [anmeldungen, aktiveWettbewerbIds],
  );
  const offeneAnmeldungen = useMemo(
    () => gueltige.filter(a => {
      const s = lookupKey(a.fields.anmeldestatus);
      return s === 'angemeldet' || s === 'warteliste';
    }),
    [gueltige],
  );
  const offeneZahlungen = useMemo(
    () => gueltige.filter(a => lookupKey(a.fields.zahlungsstatus) === 'offen'),
    [gueltige],
  );

  // Auslastung: belegte Plätze (ohne Warteliste, ohne Storno) im Verhältnis zum Maximum
  const auslastung = useMemo(() => {
    const belegt = new Map<string, number>();
    for (const a of gueltige) {
      if (lookupKey(a.fields.anmeldestatus) === 'warteliste') continue;
      const wid = extractRecordId(a.fields.wettbewerb);
      if (wid) belegt.set(wid, (belegt.get(wid) ?? 0) + 1);
    }
    return aktiveWettbewerbe
      .map(w => {
        const max = w.fields.max_teilnehmer ?? 0;
        const n = belegt.get(w.record_id) ?? 0;
        return { w, n, max, ratio: max > 0 ? n / max : 0, voll: max > 0 && n >= max };
      })
      .sort((a, b) => b.ratio - a.ratio);
  }, [aktiveWettbewerbe, gueltige]);
  const vollCount = auslastung.filter(x => x.voll).length;

  const events = useMemo<CalendarEvent[]>(
    () => aktiveVeranstaltungen
      .filter(v => !!v.fields.beginn)
      .map(v => ({
        id: `veranstaltung:${v.record_id}`,
        start: v.fields.beginn!,
        end: v.fields.ende,
        allDay: false,
        title: v.fields.titel ?? '',
        subtitle: v.ortName,
        tone: lookupKey(v.fields.status) === 'bestaetigt' ? 'primary' : 'default',
      })),
    [aktiveVeranstaltungen],
  );

  const listSource = filter === 'zahlung' ? offeneZahlungen : offeneAnmeldungen;
  const listItems: WorkListItem[] = [...listSource]
    .sort((a, b) => (b.fields.anmeldedatum ?? '').localeCompare(a.fields.anmeldedatum ?? ''))
    .map(a => {
      const status = lookupKey(a.fields.anmeldestatus);
      const zahlungOffen = lookupKey(a.fields.zahlungsstatus) === 'offen';
      const go = filter === 'zahlung'
        ? flowActionFor('anmeldungen', 'zahlungsstatus', a.record_id, 'bezahlt')
        : flowActionFor('anmeldungen', 'anmeldestatus', a.record_id, 'bestaetigt');
      return {
        id: a.record_id,
        title: a.teilnehmerName,
        secondLine: (
          <>
            <span className={status === 'warteliste' ? 'font-medium text-amber-600' : 'font-medium text-primary'}>
              {a.fields.anmeldestatus?.label}
            </span>
            {zahlungOffen && <span className="text-muted-foreground"> · {tx('Zahlung offen')}</span>}
            <span className="text-muted-foreground"> · {a.wettbewerbName}</span>
          </>
        ),
        action: go ? { label: filter === 'zahlung' ? tx('Zahlung prüfen') : tx('Bestätigen'), onClick: go } : undefined,
      };
    });

  const wettbewerbItems: WorkListItem[] = auslastung.slice(0, 8).map(({ w, n, max, voll }) => ({
    id: w.record_id,
    title: w.fields.bezeichnung ?? '',
    secondLine: (
      <>
        <span className={voll ? 'font-medium text-destructive' : 'font-medium text-foreground'}>
          {max > 0 ? `${n} / ${max}` : String(n)}
        </span>
        <span className="text-muted-foreground"> · {voll ? tx('voll') : tx('Plätze frei')} · {w.veranstaltungName}</span>
      </>
    ),
  }));

  const naechste = kommende[0];
  const context = naechste
    ? tx`Als Nächstes: ${naechste.fields.titel ?? ''} am ${formatDate(naechste.fields.beginn)}${naechste.ortName ? ` in ${naechste.ortName}` : ''}.`
    : tx('Noch keine kommende Veranstaltung geplant.');
  const wartende = offeneAnmeldungen
    .filter(a => lookupKey(a.fields.anmeldestatus) === 'warteliste')
    .map(a => a.teilnehmerName);

  const flowLink = (href: string, label: string) => (
    <Button asChild variant="outline" size="sm">
      <a href={href}>{label}</a>
    </Button>
  );

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">
            {context}
            {wartende.length > 0 && <> {tx`Auf der Warteliste: ${namen(wartende)}.`}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {flowLink('#/intents/teilnehmer-anmelden', tx('Teilnehmer anmelden'))}
          {flowLink('#/intents/anmeldung-bestaetigen', tx('Anmeldung bestätigen'))}
          {flowLink('#/intents/veranstaltung-planen', tx('Veranstaltung planen'))}
          {flowLink('#/intents/platzierungen-eintragen', tx('Platzierungen eintragen'))}
          {crud.veranstaltungen.canWrite && (
            <Button size="sm" onClick={() => crud.veranstaltungen.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              {tx('Neue Veranstaltung')}
            </Button>
          )}
        </div>
      </header>

      <DashboardGrid
        variant="split"
        kpis={
          <StatCardRow>
            <StatCard
              title={tx('Kommende Veranstaltungen')}
              value={kommende.length}
              description={naechste ? tx`Nächste: ${formatDate(naechste.fields.beginn)}` : tx('Nichts geplant')}
              icon={<IconCalendarEvent size={18} className="text-muted-foreground" />}
            />
            <StatCard
              title={tx('Offene Anmeldungen')}
              value={offeneAnmeldungen.length}
              description={countOf('anmeldungen', wartende.length, appLabel('anmeldungen')) + ' ' + tx('auf der Warteliste')}
              icon={<IconClipboardList size={18} className="text-muted-foreground" />}
              onClick={() => setFilter('offen')}
              active={filter === 'offen'}
            />
            <StatCard
              title={tx('Offene Zahlungen')}
              value={offeneZahlungen.length}
              description={offeneZahlungen.length > 0 ? tx('Zahlung noch ausstehend') : tx('Alles bezahlt')}
              icon={<IconCash size={18} className="text-muted-foreground" />}
              tone={offeneZahlungen.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'zahlung' ? 'offen' : 'zahlung'))}
              active={filter === 'zahlung'}
            />
            <StatCard
              title={tx('Volle Wettbewerbe')}
              value={`${vollCount} / ${aktiveWettbewerbe.length}`}
              description={vollCount > 0 ? tx('Neue Anmeldungen kommen auf die Warteliste') : tx('Noch Plätze frei')}
              icon={<IconUsersGroup size={18} className="text-muted-foreground" />}
            />
          </StatCardRow>
        }
        aside={
          <>
            <WorkList
              title={filter === 'zahlung' ? tx('Offene Zahlungen') : tx('Anmeldungen offen / Warteliste')}
              icon={filter === 'zahlung' ? <IconCash size={14} /> : <IconClipboardList size={14} />}
              items={listItems}
              onItemClick={id => {
                const r = anmeldungen.find(x => x.record_id === id);
                if (r) crud.anmeldungen.openDetail(r);
              }}
              empty={{ text: tx('Alles erledigt — keine offenen Einträge.') }}
            />
            <WorkList
              title={tx('Wettbewerbe nach Auslastung')}
              icon={<IconTrophy size={14} />}
              items={wettbewerbItems}
              max={6}
              onItemClick={id => {
                const r = wettbewerbe.find(x => x.record_id === id);
                if (r) crud.wettbewerbe.openDetail(r);
              }}
              empty={{ text: tx('Noch keine Wettbewerbe geplant.') }}
            />
          </>
        }
        primary={
          <CalendarWidget
            events={events}
            view={cal.view}
            referenceDate={cal.cursor}
            locale={dateFnsLocale()}
            onViewChange={cal.setView}
            onCursorChange={cal.setCursor}
            onEventClick={ev => {
              const r = veranstaltungen.find(v => v.record_id === ev.id.split(':')[1]);
              if (r) crud.veranstaltungen.openDetail(r);
            }}
            onEmptyClick={date => {
              if (crud.veranstaltungen.canWrite) {
                crud.veranstaltungen.openCreate({ beginn: format(date, "yyyy-MM-dd'T'HH:mm") });
              }
            }}
          />
        }
      />
      {crud.surfaces}
    </div>
  );
}
