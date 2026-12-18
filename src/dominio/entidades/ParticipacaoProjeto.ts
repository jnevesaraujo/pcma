import type { PapelUtilizador } from "./enums";
import type { Utilizador } from "./Utilizador";

/** «entity» Classe associativa entre Utilizador e ProjetoMusical (RD2). */
export class ParticipacaoProjeto {
  constructor(
    private readonly utilizador: Utilizador,
    private readonly papel: PapelUtilizador,
    private readonly dataAdesao: Date = new Date(),
  ) {}

  getUtilizador(): Utilizador {
    return this.utilizador;
  }

  getPapel(): PapelUtilizador {
    return this.papel;
  }

  getDataAdesao(): Date {
    return this.dataAdesao;
  }
}
