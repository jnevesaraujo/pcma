import type { Readable } from "stream";
import type { ContribuicaoDTO } from "../transversal";

/** Vista passiva do UC03 (padrão MVP). */
export interface IVistaAvaliacao {
  mostrarPendentes(contribuicoes: readonly ContribuicaoDTO[]): void;
  /** Streams a misturar no cliente com a Web Audio API (8.1.2). */
  reproduzir(streams: readonly Readable[]): void;
  mostrarEstado(msg: string): void;
  mostrarErro(msg: string): void;
}
