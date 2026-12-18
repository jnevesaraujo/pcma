import { RegistoFalhadoErro } from "../../dominio/erros";

/**
 * Permite forçar a falha da próxima operação de um stub (R12: falhas de
 * armazenamento e de registo). A falha é consumida ao ser lançada.
 */
export class FalhaProgramavel {
  private erro: Error | undefined;

  constructor(private readonly erroPorOmissao: () => Error = () => new RegistoFalhadoErro("Falha simulada.")) {}

  provocar(erro: Error = this.erroPorOmissao()): void {
    this.erro = erro;
  }

  verificar(): void {
    if (this.erro !== undefined) {
      const erro = this.erro;
      this.erro = undefined;
      throw erro;
    }
  }
}
