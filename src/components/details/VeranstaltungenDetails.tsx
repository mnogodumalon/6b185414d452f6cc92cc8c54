import type { Veranstaltungen, Veranstaltungsorte, Wettbewerbe } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface VeranstaltungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Veranstaltungen;
  /** N:1-Ziel „Veranstaltungsorte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  veranstaltungsorteList: Veranstaltungsorte[];
  /** Klick auf die Veranstaltungsorte-Relation → overlay.push auf dessen Detail. */
  onOpenVeranstaltungsorte?: (record: Veranstaltungsorte) => void;
  /** 1:N „Wettbewerbe" (veranstaltung): VOLLE Liste — der Block filtert auf diesen Record. */
  wettbewerbeList: Wettbewerbe[];
  /** Zeilen-Klick → overlay.push auf das Wettbewerbe-Detail (nie der Edit-Dialog). */
  onOpenWettbewerbe: (record: Wettbewerbe) => void;
  /** Kontextuelles „+": öffnet den Wettbewerbe-Dialog mit diesem Record vorgesetzt. */
  onAddWettbewerbe?: () => void;
}

export function VeranstaltungenDetails({
  record,
  veranstaltungsorteList,
  onOpenVeranstaltungsorte,
  wettbewerbeList,
  onOpenWettbewerbe,
  onAddWettbewerbe,
}: VeranstaltungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const ortTarget = veranstaltungsorteList.find(r => r.record_id === extractRecordId(record.fields.ort));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('veranstaltungen', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('veranstaltungen', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('veranstaltungen', 'beginn')} value={record.fields.beginn} format="datetime" />
        <RecordField label={fieldLabel('veranstaltungen', 'ende')} value={record.fields.ende} format="datetime" />
        <RecordField label={fieldLabel('veranstaltungen', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('veranstaltungen', 'eintrittspreis')} value={record.fields.eintrittspreis} format="text" />
        <RecordField label={fieldLabel('veranstaltungen', 'max_besucher')} value={record.fields.max_besucher} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('veranstaltungen', 'ort')}
          name={ortTarget ? (displayNameOf('veranstaltungsorte', ortTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[ortTarget?.fields.ort_email, ortTarget?.fields.ort_telefon].filter(Boolean).join(' · ') || undefined}
          onClick={ortTarget && onOpenVeranstaltungsorte ? () => onOpenVeranstaltungsorte!(ortTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('wettbewerbe')}
        items={wettbewerbeList.filter(r => extractRecordId(r.fields.veranstaltung) === record.record_id)}
        map={r => ({ name: displayNameOf('wettbewerbe', r.fields as Record<string, unknown>) || appLabel('wettbewerbe'), meta: displayPart(r.fields.startzeit) })}
        onOpen={onOpenWettbewerbe}
        onAdd={onAddWettbewerbe}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.VERANSTALTUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('veranstaltungen')} />
    </>
  );
}
