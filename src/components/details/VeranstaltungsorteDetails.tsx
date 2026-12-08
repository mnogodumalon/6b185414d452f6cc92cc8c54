import type { Veranstaltungsorte, Veranstaltungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface VeranstaltungsorteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Veranstaltungsorte;
  /** 1:N „Veranstaltungen" (ort): VOLLE Liste — der Block filtert auf diesen Record. */
  veranstaltungenList: Veranstaltungen[];
  /** Zeilen-Klick → overlay.push auf das Veranstaltungen-Detail (nie der Edit-Dialog). */
  onOpenVeranstaltungen: (record: Veranstaltungen) => void;
  /** Kontextuelles „+": öffnet den Veranstaltungen-Dialog mit diesem Record vorgesetzt. */
  onAddVeranstaltungen?: () => void;
}

export function VeranstaltungsorteDetails({
  record,
  veranstaltungenList,
  onOpenVeranstaltungen,
  onAddVeranstaltungen,
}: VeranstaltungsorteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('veranstaltungsorte', 'ort_name')} value={record.fields.ort_name} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'ort_art')} value={record.fields.ort_art} format="pill" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'stadt')} value={record.fields.stadt} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'standort')}>
          {record.fields.standort ? (
            <div className="space-y-1">
              <div>{record.fields.standort.info ?? `${record.fields.standort.lat}, ${record.fields.standort.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.standort.lat} long={record.fields.standort.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('veranstaltungsorte', 'kapazitaet')} value={record.fields.kapazitaet} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'ansprechperson_vorname')} value={record.fields.ansprechperson_vorname} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'ansprechperson_nachname')} value={record.fields.ansprechperson_nachname} format="text" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'ort_email')} value={record.fields.ort_email} format="email" />
        <RecordField label={fieldLabel('veranstaltungsorte', 'ort_telefon')} value={record.fields.ort_telefon} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('veranstaltungen')}
        items={veranstaltungenList.filter(r => extractRecordId(r.fields.ort) === record.record_id)}
        map={r => ({ name: displayNameOf('veranstaltungen', r.fields as Record<string, unknown>) || appLabel('veranstaltungen'), meta: displayPart(r.fields.beginn) })}
        onOpen={onOpenVeranstaltungen}
        onAdd={onAddVeranstaltungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.VERANSTALTUNGSORTE} recordId={record.record_id} readOnly={!perms.canWrite('veranstaltungsorte')} />
    </>
  );
}
