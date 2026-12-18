import type { FicheiroSubmetido } from "../../transversal";
import { FicheiroInvalidoErro } from "../erros";

const MEGABYTE = 1024 * 1024;

/** Valida o formato e o tamanho dos ficheiros de áudio (R3, RD10). */
export class ValidadorFicheiro {
  constructor(
    private readonly formatosAdmitidos: ReadonlySet<string> = new Set(["WAV", "MP3"]), // R3.1
    private readonly tamanhoMaximo: number = 100 * MEGABYTE, // R3.2
  ) {}

  /** Lança FicheiroInvalidoErro se o formato ou o tamanho forem inadmissíveis. */
  validar(f: FicheiroSubmetido): void {
    if (!this.formatosAdmitidos.has(f.formato.toUpperCase())) {
      throw new FicheiroInvalidoErro(
        `Formato não admitido. Formatos admitidos: ${[...this.formatosAdmitidos].join(" ou ")}.`,
      );
    }
    if (f.tamanhoBytes > this.tamanhoMaximo) {
      throw new FicheiroInvalidoErro(
        `O ficheiro excede o tamanho máximo de ${Math.round(this.tamanhoMaximo / MEGABYTE)} MB.`,
      );
    }
  }
}
