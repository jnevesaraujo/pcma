import { ErroDominio } from "../dominio/erros";

/**
 * Converte uma excepção de domínio em mensagem para o utilizador (8.3.3).
 * Qualquer outro erro é um defeito e propaga-se.
 */
export function mensagemDe(erro: unknown): string {
  if (erro instanceof ErroDominio) {
    return erro.mensagem;
  }
  throw erro;
}
