import type { Readable } from "stream";
import type { ContribuicaoDTO } from "../../transversal";
import type { Contribuicao } from "../entidades";

/** Evento publicado quando uma contribuição é aprovada ou rejeitada. */
export interface EventoAvaliacao {
  readonly contribuicao: Contribuicao;
}

/** Padrão Observer (7.1.4): quem é notificado é desconhecido do ServicoAvaliacao. */
export interface IObservadorAvaliacao {
  contribuicaoAvaliada(ev: EventoAvaliacao): Promise<void>;
}

export interface ISujeitoAvaliacao {
  subscrever(obs: IObservadorAvaliacao): void;
  cancelar(obs: IObservadorAvaliacao): void;
}

export interface IServicoAvaliacao {
  /** UC03 passo 3. */
  listarPendentes(idProjeto: number, idActor: number): Promise<ContribuicaoDTO[]>;
  /**
   * UC03 passos 4-5: streams da faixa guia, das contribuições aprovadas e da
   * contribuição a avaliar, por esta ordem, para mistura no cliente (R9).
   */
  preOuvir(idContribuicao: number, idActor: number): Promise<Readable[]>;
  aprovar(idContribuicao: number, idActor: number): Promise<void>;
  rejeitar(idContribuicao: number, idActor: number, justificacao: string): Promise<void>;
}
