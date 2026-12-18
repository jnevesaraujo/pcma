import type { ProjetoDTO } from "../transversal";

/** Vista passiva de Seleccionar Projecto e UC08 (padrão MVP). */
export interface IVistaProjectos {
  mostrarProjectos(projectos: readonly ProjetoDTO[]): void;
  mostrarProjecto(projecto: ProjetoDTO): void;
  pedirConfirmacao(msg: string): void;
  mostrarEstado(msg: string): void;
  mostrarErro(msg: string): void;
}
