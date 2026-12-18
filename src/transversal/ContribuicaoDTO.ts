import type { Contribuicao, EstadoContribuicao } from "../dominio/entidades";

/** «dto» Contribuição apresentada ao utilizador. */
export interface ContribuicaoDTO {
  readonly id: number;
  readonly idProjeto: number;
  readonly idAutor: number;
  readonly nomeAutor: string;
  readonly instrumento: string;
  readonly notasExecucao: string;
  readonly estado: EstadoContribuicao;
  readonly justificacao?: string;
  readonly dataSubmissao: Date;
  readonly duracao: number;
}

export function criarContribuicaoDTO(c: Contribuicao): ContribuicaoDTO {
  return {
    id: c.getId(),
    idProjeto: c.getIdProjeto(),
    idAutor: c.getAutor().getId(),
    nomeAutor: c.getAutor().getNome(),
    instrumento: c.getInstrumento(),
    notasExecucao: c.getNotasExecucao(),
    estado: c.getEstado(),
    justificacao: c.getJustificacao(),
    dataSubmissao: c.getDataSubmissao(),
    duracao: c.getDuracao(),
  };
}
