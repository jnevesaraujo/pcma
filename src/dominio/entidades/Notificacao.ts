import type { Contribuicao } from "./Contribuicao";
import type { Utilizador } from "./Utilizador";

export interface DadosNotificacao {
  readonly id?: number;
  readonly destinatario: Utilizador;
  readonly contribuicao: Contribuicao;
  readonly mensagem: string;
  readonly dataHora?: Date;
  readonly lida?: boolean;
}

/** «entity» Notificação do resultado de uma avaliação, dirigida ao autor da contribuição (RD13). */
export class Notificacao {
  private id: number;
  private readonly mensagem: string;
  private readonly dataHora: Date;
  private lida: boolean;
  private readonly destinatario: Utilizador;
  private readonly contribuicao: Contribuicao;

  constructor(dados: DadosNotificacao) {
    this.id = dados.id ?? 0;
    this.mensagem = dados.mensagem;
    this.dataHora = dados.dataHora ?? new Date();
    this.lida = dados.lida ?? false;
    this.destinatario = dados.destinatario;
    this.contribuicao = dados.contribuicao;
  }

  getId(): number {
    return this.id;
  }

  getMensagem(): string {
    return this.mensagem;
  }

  getDataHora(): Date {
    return this.dataHora;
  }

  isLida(): boolean {
    return this.lida;
  }

  getDestinatario(): Utilizador {
    return this.destinatario;
  }

  getContribuicao(): Contribuicao {
    return this.contribuicao;
  }

  /** Identidade atribuída pela persistência. */
  atribuirId(id: number): void {
    this.id = id;
  }

  marcarLida(): void {
    this.lida = true;
  }
}
