import type { IServicoAvaliacao } from "../dominio/servicos";
import type { IVistaAvaliacao } from "./IVistaAvaliacao";
import { mensagemDe } from "./mensagemDeErro";

/** «presenter» do UC03. */
export class ApresentadorAvaliacao {
  constructor(
    private readonly vista: IVistaAvaliacao,
    private readonly servico: IServicoAvaliacao,
    private readonly idUtilizador: number,
  ) {}

  /** Passo 3. */
  async aoAbrir(idProjeto: number): Promise<void> {
    await this.executar(async () => {
      this.vista.mostrarPendentes(await this.servico.listarPendentes(idProjeto, this.idUtilizador));
    });
  }

  /** Passos 4-5. */
  async aoPreOuvir(idContribuicao: number): Promise<void> {
    await this.executar(async () => {
      this.vista.reproduzir(await this.servico.preOuvir(idContribuicao, this.idUtilizador));
    });
  }

  /** Passos 6-8. */
  async aoAprovar(idContribuicao: number): Promise<void> {
    await this.executar(async () => {
      await this.servico.aprovar(idContribuicao, this.idUtilizador);
      this.vista.mostrarEstado("Contribuição aprovada.");
    });
  }

  /** Cenário alternativo 1: a justificação é obrigatória (R7). */
  async aoRejeitar(idContribuicao: number, justificacao: string): Promise<void> {
    await this.executar(async () => {
      await this.servico.rejeitar(idContribuicao, this.idUtilizador, justificacao);
      this.vista.mostrarEstado("Contribuição rejeitada.");
    });
  }

  /** Cenário alternativo 2: a contribuição mantém-se pendente. */
  aoCancelar(): void {
    this.vista.mostrarEstado("Avaliação cancelada. A contribuição mantém-se pendente.");
  }

  private async executar(accao: () => Promise<void>): Promise<void> {
    try {
      await accao();
    } catch (erro) {
      this.vista.mostrarErro(mensagemDe(erro));
    }
  }
}
