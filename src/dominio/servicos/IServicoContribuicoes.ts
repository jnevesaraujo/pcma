import type { ContribuicaoDTO, FicheiroSubmetido } from "../../transversal";

export interface IServicoContribuicoes {
  /** UC04. A contribuição fica pendente (R2.1). */
  submeter(
    idProjeto: number,
    ficheiro: FicheiroSubmetido,
    instrumento: string,
    notasExecucao: string,
    idAutor: number,
  ): Promise<ContribuicaoDTO>;
}
