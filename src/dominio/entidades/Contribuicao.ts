import { EstadoContribuicao } from "./enums";
import {
  EstadoAprovada,
  EstadoPendente,
  EstadoRejeitada,
  IEstadoContribuicao,
} from "./EstadosContribuicao";
import { DadosFicheiro, FicheiroAudio } from "./FicheiroAudio";
import type { Utilizador } from "./Utilizador";

/** Objectos de estado sem estado próprio: partilhados por todas as contribuições. */
const COMPORTAMENTOS: Record<EstadoContribuicao, IEstadoContribuicao> = {
  [EstadoContribuicao.PENDENTE]: new EstadoPendente(),
  [EstadoContribuicao.APROVADA]: new EstadoAprovada(),
  [EstadoContribuicao.REJEITADA]: new EstadoRejeitada(),
};

export interface DadosContribuicao {
  /** Omitido (0) até ao registo. */
  readonly id?: number;
  /** Projecto que recebe a contribuição (projeto_id no esquema físico, 8.3.7). */
  readonly idProjeto: number;
  readonly autor: Utilizador;
  readonly instrumento: string;
  readonly notasExecucao: string;
  readonly ficheiro: DadosFicheiro;
  /** Por omissão PENDENTE (R2.1); os restantes valores servem a reconstrução a partir da persistência. */
  readonly estado?: EstadoContribuicao;
  readonly justificacao?: string;
  readonly dataSubmissao?: Date;
}

/** «entity» Contribuição submetida por um colaborador ou pelo criador (R6). */
export class Contribuicao extends FicheiroAudio {
  private readonly idProjeto: number;
  private readonly instrumento: string;
  private readonly notasExecucao: string;
  private readonly dataSubmissao: Date;
  private estado: EstadoContribuicao;
  private justificacao: string | undefined;
  private comportamento: IEstadoContribuicao;

  constructor(dados: DadosContribuicao) {
    super(dados.id ?? 0, dados.autor, dados.ficheiro);
    this.idProjeto = dados.idProjeto;
    this.instrumento = dados.instrumento;
    this.notasExecucao = dados.notasExecucao;
    this.dataSubmissao = dados.dataSubmissao ?? new Date();
    this.estado = dados.estado ?? EstadoContribuicao.PENDENTE;
    this.justificacao = dados.justificacao;
    this.comportamento = COMPORTAMENTOS[this.estado];
  }

  getIdProjeto(): number {
    return this.idProjeto;
  }

  getInstrumento(): string {
    return this.instrumento;
  }

  getNotasExecucao(): string {
    return this.notasExecucao;
  }

  getDataSubmissao(): Date {
    return this.dataSubmissao;
  }

  getEstado(): EstadoContribuicao {
    return this.estado;
  }

  getJustificacao(): string | undefined {
    return this.justificacao;
  }

  /** Pendente → Aprovada; EstadoInvalidoErro nos restantes estados. */
  aprovar(): void {
    this.comportamento.aprovar(this);
  }

  /** Pendente → Rejeitada, com justificação obrigatória (R7); EstadoInvalidoErro nos restantes estados. */
  rejeitar(justificacao: string): void {
    this.comportamento.rejeitar(this, justificacao);
  }

  /**
   * Uso interno: invocado pelos objectos de estado. Na arquitectura detalhada
   * é protected; o TypeScript não tem visibilidade «friend», pelo que é público.
   */
  mudarEstado(novo: EstadoContribuicao, justificacao?: string): void {
    this.estado = novo;
    this.comportamento = COMPORTAMENTOS[novo];
    if (justificacao !== undefined) {
      this.justificacao = justificacao;
    }
  }
}
