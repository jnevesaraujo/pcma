import { DadosInvalidosErro, EstadoInvalidoErro } from "../erros";
import type { Contribuicao } from "./Contribuicao";
import { EstadoContribuicao } from "./enums";

/**
 * Padrão State (8.4.2): comportamento da contribuição em cada estado.
 * As transições seguem a tabela de transição da arquitectura de teste (8.5).
 */
export interface IEstadoContribuicao {
  aprovar(c: Contribuicao): void;
  rejeitar(c: Contribuicao, justificacao: string): void;
}

export class EstadoPendente implements IEstadoContribuicao {
  aprovar(c: Contribuicao): void {
    c.mudarEstado(EstadoContribuicao.APROVADA);
  }

  rejeitar(c: Contribuicao, justificacao: string): void {
    const texto = justificacao.trim();
    if (texto.length === 0) {
      throw new DadosInvalidosErro("A justificação é obrigatória para rejeitar uma contribuição.");
    }
    c.mudarEstado(EstadoContribuicao.REJEITADA, texto);
  }
}

const MENSAGEM_SO_PENDENTE = "Só uma contribuição pendente pode ser avaliada.";

export class EstadoAprovada implements IEstadoContribuicao {
  aprovar(): void {
    throw new EstadoInvalidoErro(MENSAGEM_SO_PENDENTE);
  }

  rejeitar(): void {
    throw new EstadoInvalidoErro(MENSAGEM_SO_PENDENTE);
  }
}

export class EstadoRejeitada implements IEstadoContribuicao {
  aprovar(): void {
    throw new EstadoInvalidoErro(MENSAGEM_SO_PENDENTE);
  }

  rejeitar(): void {
    throw new EstadoInvalidoErro(MENSAGEM_SO_PENDENTE);
  }
}
