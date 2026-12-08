import type { Anmeldungen, Veranstaltungen, Wettbewerbe } from './app';

export type EnrichedVeranstaltungen = Veranstaltungen & {
  ortName: string;
};

export type EnrichedWettbewerbe = Wettbewerbe & {
  veranstaltungName: string;
};

export type EnrichedAnmeldungen = Anmeldungen & {
  teilnehmerName: string;
  wettbewerbName: string;
};
