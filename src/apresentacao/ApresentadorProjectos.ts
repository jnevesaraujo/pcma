import type { IServicoProjectos } from "../dominio/servicos";
import type { IVistaProjectos } from "./IVistaProjectos";
import { mensagemDe } from "./mensagemDeErro";

/** «presenter» de Seleccionar Projecto (Diagrama 7) e do UC08 (Diagrama 32). */
export class ApresentadorProjectos {
  private idProjetoPorConcluir: number | undefined;

  constructor(
    private readonly vista: IVistaProjectos,
    private readonly servico: IServicoProjectos,
    private readonly idUtilizador: number,
  ) {}

  async aoListar(): Promise<void> {
    try {
      this.vista.mostrarProjectos(await this.servico.listar(this.idUtilizador));
    } catch (erro) {
      this.vista.mostrarErro(mensagemDe(erro));
    }
  }

  async aoSeleccionar(idProjeto: number): Promise<void> {
    try {
      this.vista.mostrarProjecto(await this.servico.seleccionar(idProjeto, this.idUtilizador));
    } catch (erro) {
      this.vista.mostrarErro(mensagemDe(erro));
    }
  }

  /** UC08 passos 3-4: solicita confirmação. */
  aoConcluir(idProjeto: number): void {
    this.idProjetoPorConcluir = idProjeto;
    this.vista.pedirConfirmacao("Pretende concluir o projecto? As contribuições pendentes serão rejeitadas.");
  }

  /** UC08 passos 5-7; o erro de registo corresponde ao cenário alternativo 2. */
  async aoConfirmarConclusao(): Promise<void> {
    const idProjeto = this.idProjetoPorConcluir;
    if (idProjeto === undefined) {
      return;
    }
    this.idProjetoPorConcluir = undefined;
    try {
      await this.servico.concluir(idProjeto, this.idUtilizador);
      this.vista.mostrarEstado("Projecto concluído.");
    } catch (erro) {
      this.vista.mostrarErro(mensagemDe(erro));
    }
  }

  /** UC08 cenário alternativo 1. */
  aoCancelarConclusao(): void {
    this.idProjetoPorConcluir = undefined;
    this.vista.mostrarEstado("Conclusão cancelada. O projecto mantém-se em colaboração.");
  }
}
