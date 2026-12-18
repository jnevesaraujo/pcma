import { Readable } from "stream";
import type { IArmazenamentoAudio, Intervalo } from "../../armazenamento";
import { ArmazenamentoIndisponivelErro } from "../../dominio/erros";
import { FalhaProgramavel } from "./FalhaProgramavel";

const indisponivel = () => new ArmazenamentoIndisponivelErro("Serviço de armazenamento indisponível.");

/** Stub de armazenamento (8.5.1): guarda em memória e permite forçar falhas (R12). */
export class ArmazenamentoMemoria implements IArmazenamentoAudio {
  readonly ficheiros = new Map<string, Buffer>();
  /** Chaves removidas por remover(), pela ordem de chamada. */
  readonly removidas: string[] = [];
  readonly falhaGuardar = new FalhaProgramavel(indisponivel);
  readonly falhaLer = new FalhaProgramavel(indisponivel);
  readonly falhaRemover = new FalhaProgramavel(indisponivel);

  async guardar(chave: string, dados: Buffer): Promise<void> {
    this.falhaGuardar.verificar();
    this.ficheiros.set(chave, Buffer.from(dados));
  }

  async obterStream(chave: string, intervalo?: Intervalo): Promise<Readable> {
    this.falhaLer.verificar();
    const dados = this.ficheiros.get(chave);
    if (dados === undefined) {
      throw new ArmazenamentoIndisponivelErro(`Ficheiro inexistente: ${chave}.`);
    }
    const parte = intervalo === undefined ? dados : dados.subarray(intervalo.inicio, intervalo.fim);
    return Readable.from([parte]);
  }

  async remover(chave: string): Promise<void> {
    this.falhaRemover.verificar();
    this.removidas.push(chave);
    this.ficheiros.delete(chave);
  }
}

/** Lê um stream até ao fim. */
export async function lerStream(stream: Readable): Promise<Buffer> {
  const partes: Buffer[] = [];
  for await (const parte of stream) {
    partes.push(Buffer.from(parte));
  }
  return Buffer.concat(partes);
}
