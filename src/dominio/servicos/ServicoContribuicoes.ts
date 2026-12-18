import { randomUUID } from "crypto";
import type { IArmazenamentoAudio } from "../../armazenamento";
import type { IRepositorioContribuicoes, IRepositorioProjectos } from "../../dados";
import { ContribuicaoDTO, criarContribuicaoDTO, FicheiroSubmetido } from "../../transversal";
import { Contribuicao, PapelUtilizador } from "../entidades";
import {
  DadosInvalidosErro,
  EstadoInvalidoErro,
  NaoEncontradoErro,
  PermissaoNegadaErro,
  RegistoFalhadoErro,
} from "../erros";
import type { IServicoContribuicoes } from "./IServicoContribuicoes";
import type { ValidadorFicheiro } from "./ValidadorFicheiro";

/** Mecanismo de Contribuição (7.1.2): realiza o UC04. */
export class ServicoContribuicoes implements IServicoContribuicoes {
  constructor(
    private readonly repoProjectos: IRepositorioProjectos,
    private readonly repoContribuicoes: IRepositorioContribuicoes,
    private readonly armazenamento: IArmazenamentoAudio,
    private readonly validador: ValidadorFicheiro,
  ) {}

  /**
   * Algoritmo de 8.3.6. O ficheiro é guardado antes do registo (R12); se o
   * registo falhar, o ficheiro é removido (compensação), para não ficar órfão.
   */
  async submeter(
    idProjeto: number,
    ficheiro: FicheiroSubmetido,
    instrumento: string,
    notasExecucao: string,
    idAutor: number,
  ): Promise<ContribuicaoDTO> {
    const projeto = await this.repoProjectos.obter(idProjeto);
    if (projeto === undefined) {
      throw new NaoEncontradoErro("Projecto inexistente.");
    }

    const papel = projeto.papelDe(idAutor);
    if (papel !== PapelUtilizador.CRIADOR && papel !== PapelUtilizador.COLABORADOR) {
      throw new PermissaoNegadaErro("Só o criador e os colaboradores podem submeter contribuições."); // R5.2, R5.3
    }
    if (!projeto.aceitaContribuicoes()) {
      throw new EstadoInvalidoErro("O projecto está concluído e já não aceita contribuições."); // R4
    }
    this.validador.validar(ficheiro); // R3
    if (instrumento.trim().length === 0) {
      throw new DadosInvalidosErro("Indique o instrumento da contribuição.");
    }

    const chave = this.gerarChave(idProjeto, ficheiro);
    await this.armazenamento.guardar(chave, ficheiro.dados); // pode lançar ArmazenamentoIndisponivelErro

    const contribuicao = new Contribuicao({
      idProjeto,
      autor: projeto.utilizadorDe(idAutor)!, // membro, verificado acima
      instrumento: instrumento.trim(),
      notasExecucao,
      ficheiro: {
        chaveArmazenamento: chave,
        duracao: ficheiro.duracao,
        formato: ficheiro.formato.toUpperCase(),
        tamanho: ficheiro.tamanhoBytes,
      },
    });

    try {
      const id = await this.repoContribuicoes.inserir(contribuicao); // só após o ficheiro estar guardado (R12)
      contribuicao.atribuirId(id);
    } catch (erro) {
      await this.compensar(chave);
      throw new RegistoFalhadoErro("Não foi possível registar a contribuição.", { cause: erro });
    }
    return criarContribuicaoDTO(contribuicao);
  }

  private gerarChave(idProjeto: number, ficheiro: FicheiroSubmetido): string {
    return `projetos/${idProjeto}/${randomUUID()}.${ficheiro.formato.toLowerCase()}`;
  }

  /**
   * Remove o ficheiro guardado. Se a remoção também falhar, o erro original
   * (de registo) prevalece e o ficheiro órfão fica para reconciliação posterior.
   */
  private async compensar(chave: string): Promise<void> {
    try {
      await this.armazenamento.remover(chave);
    } catch {
      // ficheiro órfão: assinalado na secção de limitações
    }
  }
}
