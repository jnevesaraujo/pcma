/**
 * Excepções de domínio (8.3.3). Cada serviço lança as excepções para as quais
 * não tem contexto de tratamento; o apresentador converte-as em mensagens.
 */
export abstract class ErroDominio extends Error {
  constructor(mensagem: string, opcoes?: ErrorOptions) {
    super(mensagem, opcoes);
    this.name = new.target.name;
  }

  get mensagem(): string {
    return this.message;
  }
}

/** Verificação de papel (R5). */
export class PermissaoNegadaErro extends ErroDominio {}

/** Operação em estado inadmissível (R4, R2.2, UC08). */
export class EstadoInvalidoErro extends ErroDominio {}

/** Formato ou tamanho inadmissível (R3). */
export class FicheiroInvalidoErro extends ErroDominio {}

/** Falha ao guardar ou ler o ficheiro (R12, alternativo do UC04). */
export class ArmazenamentoIndisponivelErro extends ErroDominio {}

/** Falha ao registar na base de dados (R12, UC08 alternativo 2). */
export class RegistoFalhadoErro extends ErroDominio {}

/** Dados em falta ou inválidos (justificação obrigatória R7, instrumento). Acrescentada na 5.ª iteração. */
export class DadosInvalidosErro extends ErroDominio {}

/** Identificador inexistente. Acrescentada na 5.ª iteração. */
export class NaoEncontradoErro extends ErroDominio {}
