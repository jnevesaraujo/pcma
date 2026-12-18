/** Vista passiva do UC04 (padrão MVP). */
export interface IVistaContribuicao {
  mostrarEstado(msg: string): void;
  mostrarErro(msg: string): void;
}
