import type { Infraestrutura } from "../../config/composicao";
import {
  Contribuicao,
  EstadoContribuicao,
  FaixaGuia,
  PapelUtilizador,
  ProjetoMusical,
  Utilizador,
} from "../../dominio/entidades";
import type { FicheiroSubmetido } from "../../transversal";
import { ArmazenamentoMemoria } from "./ArmazenamentoMemoria";
import { CanalNotificacaoMemoria } from "./CanalNotificacaoMemoria";
import {
  BaseDadosMemoria,
  RepositorioContribuicoesMemoria,
  RepositorioNotificacoesMemoria,
  RepositorioProjectosMemoria,
} from "./RepositoriosMemoria";

export const MB = 1024 * 1024;
export const ID_PROJETO = 10;
export const CHAVE_FAIXA_GUIA = "projetos/10/guia.wav";

export interface UtilizadoresDeTeste {
  readonly criador: Utilizador;
  readonly colaborador: Utilizador;
  readonly outroColaborador: Utilizador;
  readonly ouvinte: Utilizador;
  /** Não é membro do projecto. */
  readonly estranho: Utilizador;
}

export function criarUtilizadores(): UtilizadoresDeTeste {
  return {
    criador: new Utilizador(1, "Ana Criadora", "ana@exemplo.pt"),
    colaborador: new Utilizador(2, "Bruno Colaborador", "bruno@exemplo.pt"),
    outroColaborador: new Utilizador(5, "Eva Colaboradora", "eva@exemplo.pt"),
    ouvinte: new Utilizador(3, "Carla Ouvinte", "carla@exemplo.pt"),
    estranho: new Utilizador(4, "Diogo Estranho", "diogo@exemplo.pt"),
  };
}

/** Ficheiro de amostra: WAV de 10 MB (CT04.1). */
export function ficheiroValido(sobrepor: Partial<FicheiroSubmetido> = {}): FicheiroSubmetido {
  return {
    nome: "guitarra.wav",
    formato: "WAV",
    tamanhoBytes: 10 * MB,
    duracao: 120,
    dados: Buffer.from("audio-da-guitarra"),
    ...sobrepor,
  };
}

/**
 * Ambiente de teste: stubs partilhando uma base de dados em memória e um
 * projecto em colaboração (criador, dois colaboradores, um ouvinte) com a
 * faixa guia já guardada no armazenamento.
 */
export class Cenario {
  readonly u = criarUtilizadores();
  readonly bd = new BaseDadosMemoria();
  readonly repoProjectos = new RepositorioProjectosMemoria(this.bd);
  readonly repoContribuicoes = new RepositorioContribuicoesMemoria(this.bd);
  readonly repoNotificacoes = new RepositorioNotificacoesMemoria(this.bd);
  readonly armazenamento = new ArmazenamentoMemoria();
  readonly canal = new CanalNotificacaoMemoria();
  private contador = 0;

  constructor() {
    const guia = new FaixaGuia(
      900,
      this.u.criador,
      { chaveArmazenamento: CHAVE_FAIXA_GUIA, duracao: 180, formato: "WAV", tamanho: 5 * MB },
      "Bateria e baixo",
    );
    const projeto = new ProjetoMusical({
      id: ID_PROJETO,
      titulo: "Álbum de Inverno",
      descricao: "Disco colaborativo",
      bpm: 96,
      tonalidade: "Lá menor",
      criador: this.u.criador,
      faixaGuia: guia,
    });
    projeto.adicionarParticipacao(this.u.colaborador, PapelUtilizador.COLABORADOR);
    projeto.adicionarParticipacao(this.u.outroColaborador, PapelUtilizador.COLABORADOR);
    projeto.adicionarParticipacao(this.u.ouvinte, PapelUtilizador.OUVINTE);
    this.bd.guardarProjeto(projeto);
    this.armazenamento.ficheiros.set(CHAVE_FAIXA_GUIA, Buffer.from("audio-da-guia"));
  }

  get infra(): Infraestrutura {
    return {
      repoProjectos: this.repoProjectos,
      repoContribuicoes: this.repoContribuicoes,
      repoNotificacoes: this.repoNotificacoes,
      armazenamento: this.armazenamento,
      canal: this.canal,
    };
  }

  /** Conteúdo do ficheiro semeado para uma contribuição (para verificar os streams). */
  conteudoDe(chave: string): Buffer {
    return Buffer.from(`audio-de-${chave}`);
  }

  /** Cria no ambiente uma contribuição no estado indicado, com o ficheiro guardado. Devolve o seu id. */
  async semear(
    estado: EstadoContribuicao,
    autor: Utilizador = this.u.colaborador,
    instrumento = "Guitarra",
  ): Promise<number> {
    const chave = `projetos/${ID_PROJETO}/semente-${++this.contador}.wav`;
    this.armazenamento.ficheiros.set(chave, this.conteudoDe(chave));
    const contribuicao = new Contribuicao({
      idProjeto: ID_PROJETO,
      autor,
      instrumento,
      notasExecucao: "Take 1",
      ficheiro: { chaveArmazenamento: chave, duracao: 120, formato: "WAV", tamanho: 10 * MB },
    });
    const id = await this.repoContribuicoes.inserir(contribuicao);
    contribuicao.atribuirId(id);
    if (estado === EstadoContribuicao.APROVADA) {
      contribuicao.aprovar();
      await this.repoContribuicoes.actualizar(contribuicao);
    } else if (estado === EstadoContribuicao.REJEITADA) {
      contribuicao.rejeitar("Fora de tom");
      await this.repoContribuicoes.actualizar(contribuicao);
    }
    return id;
  }

  /** Coloca o projecto no estado Concluído (como o UC08). */
  async concluirProjeto(): Promise<void> {
    const projeto = (await this.repoProjectos.obter(ID_PROJETO))!;
    projeto.concluir(this.u.criador.getId());
    await this.repoProjectos.actualizar(projeto);
  }

  /** Estado persistido de uma contribuição. */
  async estadoDe(idContribuicao: number): Promise<EstadoContribuicao | undefined> {
    return (await this.repoContribuicoes.obter(idContribuicao))?.getEstado();
  }
}
