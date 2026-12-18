import type { EstadoProjeto, PapelUtilizador, ProjetoMusical } from "../dominio/entidades";

/** «dto» Projecto apresentado a um membro, com o papel que nele tem. */
export interface ProjetoDTO {
  readonly id: number;
  readonly titulo: string;
  readonly estado: EstadoProjeto;
  readonly papel: PapelUtilizador;
}

export function criarProjetoDTO(p: ProjetoMusical, papel: PapelUtilizador): ProjetoDTO {
  return { id: p.getId(), titulo: p.getTitulo(), estado: p.getEstado(), papel };
}
