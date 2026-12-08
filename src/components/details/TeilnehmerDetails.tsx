import type { Teilnehmer, Anmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface TeilnehmerDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Teilnehmer;
  /** 1:N „Anmeldungen" (teilnehmer): VOLLE Liste — der Block filtert auf diesen Record. */
  anmeldungenList: Anmeldungen[];
  /** Zeilen-Klick → overlay.push auf das Anmeldungen-Detail (nie der Edit-Dialog). */
  onOpenAnmeldungen: (record: Anmeldungen) => void;
  /** Kontextuelles „+": öffnet den Anmeldungen-Dialog mit diesem Record vorgesetzt. */
  onAddAnmeldungen?: () => void;
}

export function TeilnehmerDetails({
  record,
  anmeldungenList,
  onOpenAnmeldungen,
  onAddAnmeldungen,
}: TeilnehmerDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('teilnehmer', 'teilnehmer_vorname')} value={record.fields.teilnehmer_vorname} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'teilnehmer_nachname')} value={record.fields.teilnehmer_nachname} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'teilnehmer_email')} value={record.fields.teilnehmer_email} format="email" />
        <RecordField label={fieldLabel('teilnehmer', 'teilnehmer_telefon')} value={record.fields.teilnehmer_telefon} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('teilnehmer', 'teilnehmer_stadt')} value={record.fields.teilnehmer_stadt} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'stance')} value={record.fields.stance} format="pill" />
        <RecordField label={fieldLabel('teilnehmer', 'skill_level')} value={record.fields.skill_level} format="pill" />
        <RecordField label={fieldLabel('teilnehmer', 'team_sponsor')} value={record.fields.team_sponsor} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'notfall_name')} value={record.fields.notfall_name} format="text" />
        <RecordField label={fieldLabel('teilnehmer', 'notfall_telefon')} value={record.fields.notfall_telefon} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('anmeldungen')}
        items={anmeldungenList.filter(r => extractRecordId(r.fields.teilnehmer) === record.record_id)}
        map={r => ({ name: displayNameOf('anmeldungen', r.fields as Record<string, unknown>) || appLabel('anmeldungen'), meta: displayPart(r.fields.anmeldedatum) })}
        onOpen={onOpenAnmeldungen}
        onAdd={onAddAnmeldungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.TEILNEHMER} recordId={record.record_id} readOnly={!perms.canWrite('teilnehmer')} />
    </>
  );
}
