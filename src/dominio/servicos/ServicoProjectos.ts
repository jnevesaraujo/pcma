import type { IRepositorioProjectos } from "../../dados";
import { criarProjetoDTO, ProjetoDTO } from "../../transversal";
import type { ProjetoMusical } from "../entidades";
import { NaoEncontradoErro, PermissaoNegadaErro } from "../erros";
import type { IServicoProjectos } from "./IServicoProjectos";

/** Mecanismo de Projectos (7.1.1): Seleccionar Projecto e UC08. */
export class ServicoProjectos implements IServicoProjectos {
  constructor(private readonly repositorio: IRepositorioProjectos) {}

  async listar(idUtilizador: number): Promise<ProjetoDTO[]> {
    const projetos = await this.repositorio.listarPorUtilizador(idUtilizador);
    return projetos.map((p) => this.paraDTO(p, idUtilizador));
  }

  async seleccionar(idProjeto: number, idUtilizador: number): Promise<ProjetoDTO> {
    return this.paraDTO(await this.obter(idProjeto), idUtilizador);
  }

  /**
   * Sequência de 8.3.5: a regra está no agregado (ProjetoMusical.concluir);
   * o serviço obtém-no e persiste o resultado. Se o registo falhar, o
   * repositório lança RegistoFalhadoErro e o projecto mantém-se em colaboração.
   */
  async concluir(idProjeto: number, idActor: number): Promise<void> {
    const projeto = await this.obter(idProjeto);
    projeto.concluir(idActor);
    await this.repositorio.actualizar(projeto);
  }

  private async obter(idProjeto: number): Promise<ProjetoMusical> {
    const projeto = await this.repositorio.obter(idProjeto);
    if (projeto === undefined) {
      throw new NaoEncontradoErro("Projecto inexistente.");
    }
    return projeto;
  }

  private paraDTO(projeto: ProjetoMusical, idUtilizador: number): ProjetoDTO {
    const papel = projeto.papelDe(idUtilizador);
    if (papel === undefined) {
      throw new PermissaoNegadaErro("O acesso ao projecto é restrito aos seus membros."); // R5
    }
    return criarProjetoDTO(projeto, papel);
  }
}
