/** «dto» Ficheiro de áudio recebido do cliente (UC04 passo 6, UC01 passo 3). */
export interface FicheiroSubmetido {
  readonly nome: string;
  /** "WAV" ou "MP3" (R3.1). */
  readonly formato: string;
  /** Tamanho declarado em bytes (R3.2). */
  readonly tamanhoBytes: number;
  /** Segundos, determinados no cliente (Web Audio API). */
  readonly duracao: number;
  readonly dados: Buffer;
}
