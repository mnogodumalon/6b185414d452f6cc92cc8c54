/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - veranstaltungsorte: ort_name (Name des Ortes)
 *   - veranstaltungen: titel (Titel der Veranstaltung), beginn (Beginn), ort (Veranstaltungsort), status (Status)
 *   - wettbewerbe: bezeichnung (Bezeichnung), veranstaltung (Veranstaltung), disziplin (Disziplin)
 *   - teilnehmer: teilnehmer_vorname (Vorname), teilnehmer_nachname (Nachname), teilnehmer_email (E-Mail), geburtsdatum (Geburtsdatum)
 *   - anmeldungen: teilnehmer (Teilnehmer), wettbewerb (Wettbewerb), anmeldestatus (Status der Anmeldung), haftungsausschluss (Haftungsausschluss akzeptiert)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "veranstaltungsorte": "ort_name" | "ort_art" | "strasse" | "hausnummer" | "plz" | "stadt" | "standort" | "kapazitaet" | "ansprechperson_vorname" | "ansprechperson_nachname" | "ort_email" | "ort_telefon";
  "veranstaltungen": "titel" | "beschreibung" | "beginn" | "ende" | "ort" | "status" | "eintrittspreis" | "max_besucher";
  "wettbewerbe": "bezeichnung" | "veranstaltung" | "disziplin" | "altersklasse" | "startzeit" | "max_teilnehmer" | "startgebuehr" | "regeln";
  "teilnehmer": "teilnehmer_vorname" | "teilnehmer_nachname" | "teilnehmer_email" | "teilnehmer_telefon" | "geburtsdatum" | "teilnehmer_stadt" | "stance" | "skill_level" | "team_sponsor" | "notfall_name" | "notfall_telefon";
  "anmeldungen": "teilnehmer" | "wettbewerb" | "anmeldedatum" | "startnummer" | "anmeldestatus" | "zahlungsstatus" | "haftungsausschluss" | "platzierung" | "bemerkung";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  veranstaltungsorte: { ort_name: "Bitte den Namen des Ortes eingeben." },
  veranstaltungen: { titel: "Bitte einen Titel eingeben.", beginn: "Bitte Datum und Uhrzeit des Beginns wählen.", ort: "Bitte einen Veranstaltungsort auswählen.", status: "Bitte einen Status wählen." },
  wettbewerbe: { bezeichnung: "Bitte eine Bezeichnung eingeben.", veranstaltung: "Bitte eine Veranstaltung auswählen.", disziplin: "Bitte eine Disziplin wählen." },
  teilnehmer: { teilnehmer_vorname: "Bitte den Vornamen eingeben.", teilnehmer_nachname: "Bitte den Nachnamen eingeben.", teilnehmer_email: "Bitte eine E-Mail-Adresse eingeben.", geburtsdatum: "Bitte das Geburtsdatum wählen." },
  anmeldungen: { teilnehmer: "Bitte einen Teilnehmer auswählen.", wettbewerb: "Bitte einen Wettbewerb auswählen.", anmeldestatus: "Bitte den Anmeldestatus wählen.", haftungsausschluss: "Bitte den Haftungsausschluss bestätigen." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
