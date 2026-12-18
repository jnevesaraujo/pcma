import type {
  IRepositorioContribuicoes,
  IRepositorioNotificacoes,
  IRepositorioProjectos,
} from "../../dados";
import type { Contribuicao, Notificacao, ProjetoMusical } from "../../dominio/entidades";
import { RegistoFalhadoErro } from "../../dominio/erros";
import { clonar } from "./clonar";
import { FalhaProgramavel } from "./FalhaProgramavel";

/**
 * Base de dados em memória partilhada pelos stubs de repositório. O agregado
 * ProjetoMusical é a única fonte das contribuições, como acontece no esquema
 * físico (ficheiro_audio.projeto_id).
 */
export class BaseDadosMemoria {
  private readonly projetos = new Map<number, ProjetoMusical>();
  private readonly notificacoes: Notificacao[] = [];
  private sequenciaNotificacao = 0;

  /** Carrega dados de teste. */
  guardarProjeto(p: ProjetoMusical): void {
    this.projetos.set(p.getId(), clonar(p));
  }

  lerProjeto(id: number): ProjetoMusical | undefined {
    const p = this.projetos.get(id);
    return p === undefined ? undefined : clonar(p);
  }

  /** Contribuições persistidas de um projecto. */
  contribuicoesDoProjeto(idProjeto: number): Contribuicao[] {
    return [...(this.projetos.get(idProjeto)?.getContribuicoes() ?? [])].map(clonar);
  }

  projetosDoUtilizador(idUtilizador: number): ProjetoMusical[] {
    return [...this.projetos.values()]
      .filter((p) => p.papelDe(idUtilizador) !== undefined)
      .map(clonar);
  }

  projetoArmazenado(idProjeto: number): ProjetoMusical | undefined {
    return this.projetos.get(idProjeto);
  }

  contribuicaoArmazenada(id: number): Contribuicao | undefined {
    for (const p of this.projetos.values()) {
      const c = p.getContribuicoes().find((x) => x.getId() === id);
      if (c !== undefined) {
        return c;
      }
    }
    return undefined;
  }

  proximoIdContribuicao(): number {
    let maximo = 0;
    for (const p of this.projetos.values()) {
      for (const c of p.getContribuicoes()) {
        maximo = Math.max(maximo, c.getId());
      }
    }
    return maximo + 1;
  }

  proximoIdNotificacao(): number {
    return ++this.sequenciaNotificacao;
  }

  guardarNotificacao(n: Notificacao): void {
    this.notificacoes.push(clonar(n));
  }

  notificacoesDe(idDestinatario: number): Notificacao[] {
    return this.notificacoes.filter((n) => n.getDestinatario().getId() === idDestinatario).map(clonar);
  }
}

export class RepositorioProjectosMemoria implements IRepositorioProjectos {
  readonly falha = new FalhaProgramavel();

  constructor(private readonly bd: BaseDadosMemoria) {}

  async obter(id: number): Promise<ProjetoMusical | undefined> {
    return this.bd.lerProjeto(id);
  }

  async listarPorUtilizador(idUtilizador: number): Promise<ProjetoMusical[]> {
    return this.bd.projetosDoUtilizador(idUtilizador);
  }

  /** Transacção: se falhar, nada é alterado (nem o projecto nem as contribuições). */
  async actualizar(p: ProjetoMusical): Promise<void> {
    this.falha.verificar();
    this.bd.guardarProjeto(p);
  }
}

export class RepositorioContribuicoesMemoria implements IRepositorioContribuicoes {
  readonly falha = new FalhaProgramavel();

  constructor(private readonly bd: BaseDadosMemoria) {}

  async obter(id: number): Promise<Contribuicao | undefined> {
    const c = this.bd.contribuicaoArmazenada(id);
    return c === undefined ? undefined : clonar(c);
  }

  async inserir(c: Contribuicao): Promise<number> {
    this.falha.verificar();
    const projeto = this.bd.projetoArmazenado(c.getIdProjeto());
    if (projeto === undefined) {
      throw new RegistoFalhadoErro("Projecto inexistente (chave estrangeira).");
    }
    const id = this.bd.proximoIdContribuicao();
    const copia = clonar(c);
    copia.atribuirId(id);
    projeto.adicionarContribuicao(copia);
    return id;
  }

  async actualizar(c: Contribuicao): Promise<void> {
    this.falha.verificar();
    const armazenada = this.bd.contribuicaoArmazenada(c.getId());
    if (armazenada === undefined) {
      throw new RegistoFalhadoErro("Contribuição inexistente.");
    }
    Object.assign(armazenada, clonar(c));
  }
}

export class RepositorioNotificacoesMemoria implements IRepositorioNotificacoes {
  readonly falha = new FalhaProgramavel();

  constructor(private readonly bd: BaseDadosMemoria) {}

  async inserir(n: Notificacao): Promise<number> {
    this.falha.verificar();
    const id = this.bd.proximoIdNotificacao();
    const copia = clonar(n);
    copia.atribuirId(id);
    this.bd.guardarNotificacao(copia);
    return id;
  }

  async listarPorDestinatario(idUtilizador: number): Promise<Notificacao[]> {
    return this.bd.notificacoesDe(idUtilizador);
  }
}
