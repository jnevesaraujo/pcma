/**
 * «entity» Utilizador.
 * A palavra-passe (R16) fica para a iteração de autenticação: nesta iteração
 * os casos de utilização partem da pré-condição "sessão iniciada".
 */
export class Utilizador {
  constructor(
    private readonly id: number,
    private readonly nome: string,
    private readonly email: string,
  ) {}

  getId(): number {
    return this.id;
  }

  getNome(): string {
    return this.nome;
  }

  getEmail(): string {
    return this.email;
  }
}
