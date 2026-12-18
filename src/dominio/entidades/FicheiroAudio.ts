import type { Utilizador } from "./Utilizador";

/** Metadados de um ficheiro de áudio guardado no serviço de armazenamento. */
export interface DadosFicheiro {
  readonly chaveArmazenamento: string;
  /** Segundos. */
  readonly duracao: number;
  /** "WAV" ou "MP3" (R3.1). */
  readonly formato: string;
  /** Bytes (R3.2). */
  readonly tamanho: number;
}

/** «entity» abstracta: generalização de FaixaGuia e Contribuicao. */
export abstract class FicheiroAudio {
  protected id: number;
  protected readonly chaveArmazenamento: string;
  protected readonly duracao: number;
  protected readonly formato: string;
  protected readonly tamanho: number;
  protected readonly autor: Utilizador;

  protected constructor(id: number, autor: Utilizador, ficheiro: DadosFicheiro) {
    this.id = id;
    this.autor = autor;
    this.chaveArmazenamento = ficheiro.chaveArmazenamento;
    this.duracao = ficheiro.duracao;
    this.formato = ficheiro.formato;
    this.tamanho = ficheiro.tamanho;
  }

  getId(): number {
    return this.id;
  }

  getChave(): string {
    return this.chaveArmazenamento;
  }

  getAutor(): Utilizador {
    return this.autor;
  }

  getDuracao(): number {
    return this.duracao;
  }

  getFormato(): string {
    return this.formato;
  }

  getTamanho(): number {
    return this.tamanho;
  }

  /** Identidade atribuída pela persistência (0 enquanto não registado). */
  atribuirId(id: number): void {
    this.id = id;
  }
}
