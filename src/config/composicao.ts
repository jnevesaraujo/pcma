import {
  ApresentadorAvaliacao,
  ApresentadorContribuicao,
  ApresentadorProjectos,
  IVistaAvaliacao,
  IVistaContribuicao,
  IVistaProjectos,
} from "../apresentacao";
import type { IArmazenamentoAudio } from "../armazenamento";
import type {
  IRepositorioContribuicoes,
  IRepositorioNotificacoes,
  IRepositorioProjectos,
} from "../dados";
import {
  ICanalNotificacao,
  ServicoAvaliacao,
  ServicoContribuicoes,
  ServicoNotificacao,
  ServicoProjectos,
  ValidadorFicheiro,
} from "../dominio/servicos";

/** Implementações concretas das interfaces requeridas pelo domínio (PostgreSQL, S3, email ou stubs). */
export interface Infraestrutura {
  readonly repoProjectos: IRepositorioProjectos;
  readonly repoContribuicoes: IRepositorioContribuicoes;
  readonly repoNotificacoes: IRepositorioNotificacoes;
  readonly armazenamento: IArmazenamentoAudio;
  readonly canal: ICanalNotificacao;
}

export interface Servicos {
  readonly projectos: ServicoProjectos;
  readonly contribuicoes: ServicoContribuicoes;
  readonly avaliacao: ServicoAvaliacao;
  readonly notificacao: ServicoNotificacao;
}

/** Raiz de composição (8.4.1): único local onde se instanciam as classes concretas e se injectam as dependências. */
export class ComposicaoAplicacao {
  private servicosConfigurados: Servicos | undefined;

  constructor(
    private readonly infra: Infraestrutura,
    private readonly aoFalharObservador: (erro: unknown) => void = () => {},
  ) {}

  configurar(): void {
    const { repoProjectos, repoContribuicoes, repoNotificacoes, armazenamento, canal } = this.infra;

    const projectos = new ServicoProjectos(repoProjectos);
    const contribuicoes = new ServicoContribuicoes(
      repoProjectos,
      repoContribuicoes,
      armazenamento,
      new ValidadorFicheiro(),
    );
    const avaliacao = new ServicoAvaliacao(
      repoProjectos,
      repoContribuicoes,
      armazenamento,
      this.aoFalharObservador,
    );
    const notificacao = new ServicoNotificacao(repoNotificacoes, canal);
    avaliacao.subscrever(notificacao); // Observer: Avaliação → Notificação (7.1.4)

    this.servicosConfigurados = { projectos, contribuicoes, avaliacao, notificacao };
  }

  get servicos(): Servicos {
    if (this.servicosConfigurados === undefined) {
      throw new Error("A composição não foi configurada: invocar configurar() primeiro.");
    }
    return this.servicosConfigurados;
  }

  criarApresentadorProjectos(vista: IVistaProjectos, idUtilizador: number): ApresentadorProjectos {
    return new ApresentadorProjectos(vista, this.servicos.projectos, idUtilizador);
  }

  criarApresentadorContribuicao(
    vista: IVistaContribuicao,
    idUtilizador: number,
  ): ApresentadorContribuicao {
    return new ApresentadorContribuicao(vista, this.servicos.contribuicoes, idUtilizador);
  }

  criarApresentadorAvaliacao(vista: IVistaAvaliacao, idUtilizador: number): ApresentadorAvaliacao {
    return new ApresentadorAvaliacao(vista, this.servicos.avaliacao, idUtilizador);
  }
}
