import type { Wettbewerbe, Veranstaltungen, Anmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface WettbewerbeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Wettbewerbe;
  /** N:1-Ziel „Veranstaltungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  veranstaltungenList: Veranstaltungen[];
  /** Klick auf die Veranstaltungen-Relation → overlay.push auf dessen Detail. */
  onOpenVeranstaltungen?: (record: Veranstaltungen) => void;
  /** 1:N „Anmeldungen" (wettbewerb): VOLLE Liste — der Block filtert auf diesen Record. */
  anmeldungenList: Anmeldungen[];
  /** Zeilen-Klick → overlay.push auf das Anmeldungen-Detail (nie der Edit-Dialog). */
  onOpenAnmeldungen: (record: Anmeldungen) => void;
  /** Kontextuelles „+": öffnet den Anmeldungen-Dialog mit diesem Record vorgesetzt. */
  onAddAnmeldungen?: () => void;
}

export function WettbewerbeDetails({
  record,
  veranstaltungenList,
  onOpenVeranstaltungen,
  anmeldungenList,
  onOpenAnmeldungen,
  onAddAnmeldungen,
}: WettbewerbeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const veranstaltungTarget = veranstaltungenList.find(r => r.record_id === extractRecordId(record.fields.veranstaltung));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('wettbewerbe', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('wettbewerbe', 'disziplin')} value={record.fields.disziplin} format="pill" />
        <RecordField label={fieldLabel('wettbewerbe', 'altersklasse')} value={record.fields.altersklasse} format="pill" />
        <RecordField label={fieldLabel('wettbewerbe', 'startzeit')} value={record.fields.startzeit} format="datetime" />
        <RecordField label={fieldLabel('wettbewerbe', 'max_teilnehmer')} value={record.fields.max_teilnehmer} format="text" />
        <RecordField label={fieldLabel('wettbewerbe', 'startgebuehr')} value={record.fields.startgebuehr} format="text" />
        <RecordField label={fieldLabel('wettbewerbe', 'regeln')} value={record.fields.regeln} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('wettbewerbe', 'veranstaltung')}
          name={veranstaltungTarget ? (displayNameOf('veranstaltungen', veranstaltungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={veranstaltungTarget && onOpenVeranstaltungen ? () => onOpenVeranstaltungen!(veranstaltungTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('anmeldungen')}
        items={anmeldungenList.filter(r => extractRecordId(r.fields.wettbewerb) === record.record_id)}
        map={r => ({ name: displayNameOf('anmeldungen', r.fields as Record<string, unknown>) || appLabel('anmeldungen'), meta: displayPart(r.fields.anmeldedatum) })}
        onOpen={onOpenAnmeldungen}
        onAdd={onAddAnmeldungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.WETTBEWERBE} recordId={record.record_id} readOnly={!perms.canWrite('wettbewerbe')} />
    </>
  );
}
