import type { IServicoContribuicoes } from "../dominio/servicos";
import type { FicheiroSubmetido } from "../transversal";
import type { IVistaContribuicao } from "./IVistaContribuicao";
import { mensagemDe } from "./mensagemDeErro";

/** «presenter» do UC04 (Diagrama 33). A sessão está iniciada (pré-condição): recebe o utilizador. */
export class ApresentadorContribuicao {
  private idProjeto: number | undefined;

  constructor(
    private readonly vista: IVistaContribuicao,
    private readonly servico: IServicoContribuicoes,
    private readonly idUtilizador: number,
  ) {}

  /** Resultado de Seleccionar Projecto (passos 2-3). */
  definirProjecto(idProjeto: number): void {
    this.idProjeto = idProjeto;
  }

  /** Passos 6-9; em caso de erro (cenário alternativo 1) o utilizador pode voltar a submeter. */
  async aoSubmeter(
    ficheiro: FicheiroSubmetido,
    instrumento: string,
    notasExecucao: string,
  ): Promise<void> {
    if (this.idProjeto === undefined) {
      this.vista.mostrarErro("Seleccione um projecto antes de submeter uma contribuição.");
      return;
    }
    try {
      await this.servico.submeter(this.idProjeto, ficheiro, instrumento, notasExecucao, this.idUtilizador);
      this.vista.mostrarEstado("Contribuição submetida. Fica pendente de avaliação.");
    } catch (erro) {
      this.vista.mostrarErro(mensagemDe(erro));
    }
  }

  /** Cenário alternativo 2. */
  aoCancelar(): void {
    this.vista.mostrarEstado("Submissão cancelada.");
  }
}
