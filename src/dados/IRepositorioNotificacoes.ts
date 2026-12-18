import type { Notificacao } from "../dominio/entidades";

/** «repository» de Notificacao. */
export interface IRepositorioNotificacoes {
  /** Regista a notificação e devolve o identificador atribuído. Lança RegistoFalhadoErro em caso de falha. */
  inserir(n: Notificacao): Promise<number>;
  listarPorDestinatario(idUtilizador: number): Promise<Notificacao[]>;
}
