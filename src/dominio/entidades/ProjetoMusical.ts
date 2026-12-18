import { EstadoInvalidoErro, PermissaoNegadaErro } from "../erros";
import type { Contribuicao } from "./Contribuicao";
import { EstadoContribuicao, EstadoProjeto, PapelUtilizador } from "./enums";
import type { FaixaGuia } from "./FaixaGuia";
import { ParticipacaoProjeto } from "./ParticipacaoProjeto";
import type { Utilizador } from "./Utilizador";

/** Justificação associada às contribuições pendentes rejeitadas ao concluir o projecto (RD14). */
export const JUSTIFICACAO_PROJECTO_CONCLUIDO = "Projecto concluído";

export interface DadosProjeto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly bpm: number;
  readonly tonalidade: string;
  /** Quem cria o projecto fica com o papel de criador (RD1). */
  readonly criador: Utilizador;
  readonly faixaGuia: FaixaGuia;
  readonly dataCriacao?: Date;
  /** Por omissão EM_COLABORACAO (R4); serve a reconstrução a partir da persistência. */
  readonly estado?: EstadoProjeto;
}

/**
 * «entity» Raiz do agregado: participações, faixa guia e contribuições.
 * Concentra as regras RD1, RD2, RD6, RD11 e RD14.
 */
export class ProjetoMusical {
  private readonly id: number;
  private readonly titulo: string;
  private readonly descricao: string;
  private readonly bpm: number;
  private readonly tonalidade: string;
  private readonly dataCriacao: Date;
  private readonly faixaGuia: FaixaGuia;
  private estado: EstadoProjeto;
  private readonly participacoes: ParticipacaoProjeto[] = [];
  private readonly contribuicoes: Contribuicao[] = [];

  constructor(dados: DadosProjeto) {
    this.id = dados.id;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.bpm = dados.bpm;
    this.tonalidade = dados.tonalidade;
    this.dataCriacao = dados.dataCriacao ?? new Date();
    this.faixaGuia = dados.faixaGuia;
    this.estado = dados.estado ?? EstadoProjeto.EM_COLABORACAO;
    this.participacoes.push(
      new ParticipacaoProjeto(dados.criador, PapelUtilizador.CRIADOR, this.dataCriacao),
    );
  }

  getId(): number {
    return this.id;
  }

  getTitulo(): string {
    return this.titulo;
  }

  getEstado(): EstadoProjeto {
    return this.estado;
  }

  getFaixaGuia(): FaixaGuia {
    return this.faixaGuia;
  }

  /** O projecto só aceita contribuições em colaboração (R4, RD6). */
  aceitaContribuicoes(): boolean {
    return this.estado === EstadoProjeto.EM_COLABORACAO;
  }

  /** Papel do utilizador no projecto; indefinido se não for membro (R5). */
  papelDe(idUtilizador: number): PapelUtilizador | undefined {
    return this.participacaoDe(idUtilizador)?.getPapel();
  }

  /** Utilizador membro do projecto, ou indefinido. */
  utilizadorDe(idUtilizador: number): Utilizador | undefined {
    return this.participacaoDe(idUtilizador)?.getUtilizador();
  }

  adicionarParticipacao(u: Utilizador, p: PapelUtilizador): void {
    if (this.participacaoDe(u.getId()) !== undefined) {
      throw new EstadoInvalidoErro("O utilizador já participa no projecto."); // RD2
    }
    if (p === PapelUtilizador.CRIADOR) {
      throw new EstadoInvalidoErro("O projecto já tem criador."); // RD1
    }
    this.participacoes.push(new ParticipacaoProjeto(u, p));
  }

  /** As contribuições aprovadas do membro retirado são mantidas (R13, RD11). */
  removerParticipacao(u: Utilizador): void {
    if (this.papelDe(u.getId()) === PapelUtilizador.CRIADOR) {
      throw new EstadoInvalidoErro("O criador não pode ser retirado do projecto."); // RD1
    }
    const restantes = this.participacoes.filter((p) => p.getUtilizador().getId() !== u.getId());
    this.participacoes.length = 0;
    this.participacoes.push(...restantes);
  }

  adicionarContribuicao(c: Contribuicao): void {
    this.contribuicoes.push(c);
  }

  getContribuicoes(): readonly Contribuicao[] {
    return this.contribuicoes;
  }

  getContribuicoesPendentes(): Contribuicao[] {
    return this.contribuicoes.filter((c) => c.getEstado() === EstadoContribuicao.PENDENTE);
  }

  /** A mistura é composta pela faixa guia e pelas contribuições aprovadas (R9, RD9). */
  getContribuicoesAprovadas(): Contribuicao[] {
    return this.contribuicoes.filter((c) => c.getEstado() === EstadoContribuicao.APROVADA);
  }

  /**
   * UC08 (8.3.6): a verificação de permissão precede a de estado.
   * As contribuições pendentes passam a rejeitadas (RD14).
   */
  concluir(idActor: number): void {
    if (this.papelDe(idActor) !== PapelUtilizador.CRIADOR) {
      throw new PermissaoNegadaErro("Só o criador do projecto o pode concluir.");
    }
    if (this.estado !== EstadoProjeto.EM_COLABORACAO) {
      throw new EstadoInvalidoErro("O projecto já está concluído.");
    }
    for (const c of this.getContribuicoesPendentes()) {
      c.rejeitar(JUSTIFICACAO_PROJECTO_CONCLUIDO);
    }
    this.estado = EstadoProjeto.CONCLUIDO;
  }

  private participacaoDe(idUtilizador: number): ParticipacaoProjeto | undefined {
    return this.participacoes.find((p) => p.getUtilizador().getId() === idUtilizador);
  }
}
