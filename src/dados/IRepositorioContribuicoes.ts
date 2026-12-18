import type { Contribuicao } from "../dominio/entidades";

/** «repository» de Contribuicao. */
export interface IRepositorioContribuicoes {
  /** Indefinido se a contribuição não existir. */
  obter(id: number): Promise<Contribuicao | undefined>;
  /** Regista a contribuição e devolve o identificador atribuído. Lança RegistoFalhadoErro em caso de falha. */
  inserir(c: Contribuicao): Promise<number>;
  /** Lança RegistoFalhadoErro em caso de falha. */
  actualizar(c: Contribuicao): Promise<void>;
}
