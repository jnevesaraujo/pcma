import type { ProjetoDTO } from "../../transversal";

/**
 * Nesta iteração só estão presentes as operações dos casos de utilização
 * implementados (Seleccionar Projecto e UC08). As restantes (criar,
 * adicionarColaborador, removerColaborador, comentar, obterAudio) acompanham UC01, UC02, UC05 e UC06.
 */
export interface IServicoProjectos {
  /** Seleccionar Projecto (Diagrama 7): projectos de que o utilizador é membro. */
  listar(idUtilizador: number): Promise<ProjetoDTO[]>;
  /** Seleccionar Projecto: acesso restrito aos membros (R5). */
  seleccionar(idProjeto: number, idUtilizador: number): Promise<ProjetoDTO>;
  /** UC08. */
  concluir(idProjeto: number, idActor: number): Promise<void>;
}
