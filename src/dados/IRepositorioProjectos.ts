import type { ProjetoMusical } from "../dominio/entidades";

/**
 * «repository» do agregado ProjetoMusical. Devolve o agregado completo
 * (participações, faixa guia e contribuições). Nesta iteração só estão
 * presentes as operações usadas pelos UC implementados; inserir() acompanha o UC01.
 */
export interface IRepositorioProjectos {
  /** Indefinido se o projecto não existir. */
  obter(id: number): Promise<ProjetoMusical | undefined>;
  listarPorUtilizador(idUtilizador: number): Promise<ProjetoMusical[]>;
  /**
   * Persiste o estado do agregado, incluindo as contribuições, de forma atómica.
   * Lança RegistoFalhadoErro se não for possível registar.
   */
  actualizar(p: ProjetoMusical): Promise<void>;
}
