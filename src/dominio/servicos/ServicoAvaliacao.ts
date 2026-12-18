import type { Readable } from "stream";
import type { IArmazenamentoAudio } from "../../armazenamento";
import type { IRepositorioContribuicoes, IRepositorioProjectos } from "../../dados";
import { ContribuicaoDTO, criarContribuicaoDTO } from "../../transversal";
import { Contribuicao, EstadoContribuicao, PapelUtilizador, ProjetoMusical } from "../entidades";
import { EstadoInvalidoErro, NaoEncontradoErro, PermissaoNegadaErro } from "../erros";
import type {
  EventoAvaliacao,
  IObservadorAvaliacao,
  IServicoAvaliacao,
  ISujeitoAvaliacao,
} from "./IServicoAvaliacao";

/**
 * Mecanismo de Avaliação (7.1.3): realiza o UC03 e, enquanto sujeito (Observer),
 * publica o resultado para o UC07. A transição de estado é da Contribuicao (State).
 */
export class ServicoAvaliacao implements IServicoAvaliacao, ISujeitoAvaliacao {
  private readonly observadores: IObservadorAvaliacao[] = [];

  /**
   * @param aoFalharObservador chamado quando um observador falha. A avaliação já
   * está registada e não é revertida por uma falha na notificação.
   */
  constructor(
    private readonly repoProjectos: IRepositorioProjectos,
    private readonly repoContribuicoes: IRepositorioContribuicoes,
    private readonly armazenamento: IArmazenamentoAudio,
    private readonly aoFalharObservador: (erro: unknown) => void = () => {},
  ) {}

  subscrever(obs: IObservadorAvaliacao): void {
    if (!this.observadores.includes(obs)) {
      this.observadores.push(obs);
    }
  }

  cancelar(obs: IObservadorAvaliacao): void {
    const i = this.observadores.indexOf(obs);
    if (i >= 0) {
      this.observadores.splice(i, 1);
    }
  }

  async listarPendentes(idProjeto: number, idActor: number): Promise<ContribuicaoDTO[]> {
    const projeto = await this.obterComoCriador(idProjeto, idActor);
    return projeto.getContribuicoesPendentes().map(criarContribuicaoDTO);
  }

  async preOuvir(idContribuicao: number, idActor: number): Promise<Readable[]> {
    const { contribuicao, projeto } = await this.carregar(idContribuicao, idActor);
    if (contribuicao.getEstado() !== EstadoContribuicao.PENDENTE) {
      throw new EstadoInvalidoErro("Só uma contribuição pendente pode ser avaliada."); // R2.2
    }
    const chaves = [
      projeto.getFaixaGuia().getChave(),
      ...projeto.getContribuicoesAprovadas().map((c) => c.getChave()),
      contribuicao.getChave(),
    ];
    return Promise.all(chaves.map((chave) => this.armazenamento.obterStream(chave)));
  }

  async aprovar(idContribuicao: number, idActor: number): Promise<void> {
    const { contribuicao } = await this.carregar(idContribuicao, idActor);
    contribuicao.aprovar(); // estado = Aprovada: passa a integrar a mistura (R9)
    await this.repoContribuicoes.actualizar(contribuicao);
    await this.publicar({ contribuicao });
  }

  async rejeitar(idContribuicao: number, idActor: number, justificacao: string): Promise<void> {
    const { contribuicao } = await this.carregar(idContribuicao, idActor);
    contribuicao.rejeitar(justificacao); // justificação obrigatória (R7)
    await this.repoContribuicoes.actualizar(contribuicao);
    await this.publicar({ contribuicao });
  }

  /** A permissão (R5.3) é verificada antes do estado (8.3.4). */
  private async carregar(
    idContribuicao: number,
    idActor: number,
  ): Promise<{ contribuicao: Contribuicao; projeto: ProjetoMusical }> {
    const contribuicao = await this.repoContribuicoes.obter(idContribuicao);
    if (contribuicao === undefined) {
      throw new NaoEncontradoErro("Contribuição inexistente.");
    }
    const projeto = await this.obterComoCriador(contribuicao.getIdProjeto(), idActor);
    return { contribuicao, projeto };
  }

  private async obterComoCriador(idProjeto: number, idActor: number): Promise<ProjetoMusical> {
    const projeto = await this.repoProjectos.obter(idProjeto);
    if (projeto === undefined) {
      throw new NaoEncontradoErro("Projecto inexistente.");
    }
    if (projeto.papelDe(idActor) !== PapelUtilizador.CRIADOR) {
      throw new PermissaoNegadaErro("Só o criador do projecto pode avaliar contribuições.");
    }
    return projeto;
  }

  private async publicar(ev: EventoAvaliacao): Promise<void> {
    for (const obs of [...this.observadores]) {
      try {
        await obs.contribuicaoAvaliada(ev);
      } catch (erro) {
        this.aoFalharObservador(erro);
      }
    }
  }
}
