import type { Readable } from "stream";

/** Intervalo de bytes para leitura parcial (pedidos Range, R10). */
export interface Intervalo {
  readonly inicio: number;
  readonly fim?: number;
}

/**
 * Interface do mecanismo de Armazenamento (7.1.5). O AdaptadorArmazenamento
 * (Adapter sobre o serviço externo S3) implementa-a; nos testes é um stub em memória.
 * Todas as operações lançam ArmazenamentoIndisponivelErro em caso de falha.
 */
export interface IArmazenamentoAudio {
  guardar(chave: string, dados: Buffer): Promise<void>;
  obterStream(chave: string, intervalo?: Intervalo): Promise<Readable>;
  remover(chave: string): Promise<void>;
}
