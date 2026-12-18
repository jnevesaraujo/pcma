import { DadosFicheiro, FicheiroAudio } from "./FicheiroAudio";
import type { Utilizador } from "./Utilizador";

/** «entity» Faixa guia: carregada na criação do projecto e única (RD3). */
export class FaixaGuia extends FicheiroAudio {
  private readonly descricao: string;

  constructor(id: number, autor: Utilizador, ficheiro: DadosFicheiro, descricao: string) {
    super(id, autor, ficheiro);
    this.descricao = descricao;
  }

  getDescricao(): string {
    return this.descricao;
  }
}
