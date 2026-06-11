import type { JcrFiche } from '@/types';

/** Pile principale (au sein de l'onglet Effectifs). */
export type FichesStackParamList = {
  FichesList: undefined;
  FicheDetail: { jid: string; preview?: JcrFiche };
  FicheEdit: { jid: string; fiche: JcrFiche };
};
