import type { Readable } from "stream";
import type { IVistaAvaliacao, IVistaContribuicao, IVistaProjectos } from "../../apresentacao";
import type { ContribuicaoDTO, ProjetoDTO } from "../../transversal";

/**
 * Simuladores de interface (8.5.1): substituem as vistas e registam o que o
 * apresentador lhes pede, permitindo testar apresentadores sem browser.
 */
export class VistaContribuicaoSimulada implements IVistaContribuicao {
  readonly estados: string[] = [];
  readonly erros: string[] = [];

  mostrarEstado(msg: string): void {
    this.estados.push(msg);
  }

  mostrarErro(msg: string): void {
    this.erros.push(msg);
  }
}

export class VistaAvaliacaoSimulada implements IVistaAvaliacao {
  readonly estados: string[] = [];
  readonly erros: string[] = [];
  pendentes: readonly ContribuicaoDTO[] | undefined;
  reproduzidos: readonly Readable[] | undefined;

  mostrarPendentes(contribuicoes: readonly ContribuicaoDTO[]): void {
    this.pendentes = contribuicoes;
  }

  reproduzir(streams: readonly Readable[]): void {
    this.reproduzidos = streams;
  }

  mostrarEstado(msg: string): void {
    this.estados.push(msg);
  }

  mostrarErro(msg: string): void {
    this.erros.push(msg);
  }
}

export class VistaProjectosSimulada implements IVistaProjectos {
  readonly estados: string[] = [];
  readonly erros: string[] = [];
  readonly confirmacoes: string[] = [];
  projectos: readonly ProjetoDTO[] | undefined;
  projecto: ProjetoDTO | undefined;

  mostrarProjectos(projectos: readonly ProjetoDTO[]): void {
    this.projectos = projectos;
  }

  mostrarProjecto(projecto: ProjetoDTO): void {
    this.projecto = projecto;
  }

  pedirConfirmacao(msg: string): void {
    this.confirmacoes.push(msg);
  }

  mostrarEstado(msg: string): void {
    this.estados.push(msg);
  }

  mostrarErro(msg: string): void {
    this.erros.push(msg);
  }
}
