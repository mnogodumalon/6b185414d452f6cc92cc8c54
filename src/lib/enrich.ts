import type { EnrichedAnmeldungen, EnrichedVeranstaltungen, EnrichedWettbewerbe } from '@/types/enriched';
import type { Anmeldungen, Teilnehmer, Veranstaltungen, Veranstaltungsorte, Wettbewerbe } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface VeranstaltungenMaps {
  veranstaltungsorteMap: Map<string, Veranstaltungsorte>;
}

export function enrichVeranstaltungen(
  veranstaltungen: Veranstaltungen[],
  maps: VeranstaltungenMaps
): EnrichedVeranstaltungen[] {
  return veranstaltungen.map(r => ({
    ...r,
    ortName: resolveDisplay(r.fields.ort, maps.veranstaltungsorteMap, 'ort_name'),
  }));
}

interface WettbewerbeMaps {
  veranstaltungenMap: Map<string, Veranstaltungen>;
}

export function enrichWettbewerbe(
  wettbewerbe: Wettbewerbe[],
  maps: WettbewerbeMaps
): EnrichedWettbewerbe[] {
  return wettbewerbe.map(r => ({
    ...r,
    veranstaltungName: resolveDisplay(r.fields.veranstaltung, maps.veranstaltungenMap, 'titel'),
  }));
}

interface AnmeldungenMaps {
  teilnehmerMap: Map<string, Teilnehmer>;
  wettbewerbeMap: Map<string, Wettbewerbe>;
}

export function enrichAnmeldungen(
  anmeldungen: Anmeldungen[],
  maps: AnmeldungenMaps
): EnrichedAnmeldungen[] {
  return anmeldungen.map(r => ({
    ...r,
    teilnehmerName: resolveDisplay(r.fields.teilnehmer, maps.teilnehmerMap, 'teilnehmer_vorname'),
    wettbewerbName: resolveDisplay(r.fields.wettbewerb, maps.wettbewerbeMap, 'bezeichnung'),
  }));
}
