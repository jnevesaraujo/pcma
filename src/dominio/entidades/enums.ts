/** Papel de um utilizador num projecto (R5). */
export enum PapelUtilizador {
  CRIADOR = "CRIADOR",
  COLABORADOR = "COLABORADOR",
  OUVINTE = "OUVINTE",
}

/** Estado de um projecto (R4). */
export enum EstadoProjeto {
  EM_COLABORACAO = "EM_COLABORACAO",
  CONCLUIDO = "CONCLUIDO",
}

/** Estado de uma contribuição (R2). */
export enum EstadoContribuicao {
  PENDENTE = "PENDENTE",
  APROVADA = "APROVADA",
  REJEITADA = "REJEITADA",
}
