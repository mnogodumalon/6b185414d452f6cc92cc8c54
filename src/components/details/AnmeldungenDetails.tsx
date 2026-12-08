import type { Anmeldungen, Teilnehmer, Wettbewerbe } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AnmeldungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Anmeldungen;
  /** N:1-Ziel „Teilnehmer": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  teilnehmerList: Teilnehmer[];
  /** Klick auf die Teilnehmer-Relation → overlay.push auf dessen Detail. */
  onOpenTeilnehmer?: (record: Teilnehmer) => void;
  /** N:1-Ziel „Wettbewerbe": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  wettbewerbeList: Wettbewerbe[];
  /** Klick auf die Wettbewerbe-Relation → overlay.push auf dessen Detail. */
  onOpenWettbewerbe?: (record: Wettbewerbe) => void;
}

export function AnmeldungenDetails({
  record,
  teilnehmerList,
  onOpenTeilnehmer,
  wettbewerbeList,
  onOpenWettbewerbe,
}: AnmeldungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const teilnehmerTarget = teilnehmerList.find(r => r.record_id === extractRecordId(record.fields.teilnehmer));
  const wettbewerbTarget = wettbewerbeList.find(r => r.record_id === extractRecordId(record.fields.wettbewerb));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('anmeldungen', 'anmeldedatum')} value={record.fields.anmeldedatum} format="date" />
        <RecordField label={fieldLabel('anmeldungen', 'startnummer')} value={record.fields.startnummer} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'anmeldestatus')} value={record.fields.anmeldestatus} format="pill" />
        <RecordField label={fieldLabel('anmeldungen', 'zahlungsstatus')} value={record.fields.zahlungsstatus} format="pill" />
        <RecordField label={fieldLabel('anmeldungen', 'haftungsausschluss')} value={record.fields.haftungsausschluss} format="bool" />
        <RecordField label={fieldLabel('anmeldungen', 'platzierung')} value={record.fields.platzierung} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('anmeldungen', 'teilnehmer')}
          name={teilnehmerTarget ? (displayNameOf('teilnehmer', teilnehmerTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[teilnehmerTarget?.fields.teilnehmer_email, teilnehmerTarget?.fields.teilnehmer_telefon].filter(Boolean).join(' · ') || undefined}
          onClick={teilnehmerTarget && onOpenTeilnehmer ? () => onOpenTeilnehmer!(teilnehmerTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('anmeldungen', 'wettbewerb')}
          name={wettbewerbTarget ? (displayNameOf('wettbewerbe', wettbewerbTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={wettbewerbTarget && onOpenWettbewerbe ? () => onOpenWettbewerbe!(wettbewerbTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ANMELDUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('anmeldungen')} />
    </>
  );
}
