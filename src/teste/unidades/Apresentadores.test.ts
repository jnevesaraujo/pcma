import { Readable } from "stream";
import { ApresentadorAvaliacao, ApresentadorContribuicao, ApresentadorProjectos } from "../../apresentacao";
import { EstadoContribuicao, EstadoProjeto, PapelUtilizador } from "../../dominio/entidades";
import {
  DadosInvalidosErro,
  FicheiroInvalidoErro,
  PermissaoNegadaErro,
  RegistoFalhadoErro,
} from "../../dominio/erros";
import type { IServicoAvaliacao, IServicoContribuicoes, IServicoProjectos } from "../../dominio/servicos";
import type { ContribuicaoDTO } from "../../transversal";
import { ficheiroValido } from "../stubs/cenario";
import {
  VistaAvaliacaoSimulada,
  VistaContribuicaoSimulada,
  VistaProjectosSimulada,
} from "../stubs/VistasSimuladas";

const dto: ContribuicaoDTO = {
  id: 1,
  idProjeto: 10,
  idAutor: 2,
  nomeAutor: "Bruno",
  instrumento: "Guitarra",
  notasExecucao: "",
  estado: EstadoContribuicao.PENDENTE,
  dataSubmissao: new Date(),
  duracao: 10,
};

/**
 * Apresentadores testados sem browser (simulador de interface) e com stubs de
 * serviços de domínio (8.5.1). Cobrem as mensagens e os cenários alternativos.
 */
describe("ApresentadorContribuicao (UC04)", () => {
  let vista: VistaContribuicaoSimulada;
  let servico: jest.Mocked<IServicoContribuicoes>;
  let apresentador: ApresentadorContribuicao;

  beforeEach(() => {
    vista = new VistaContribuicaoSimulada();
    servico = { submeter: jest.fn() };
    apresentador = new ApresentadorContribuicao(vista, servico, 2);
  });

  it("submissão com sucesso: chama o serviço com o projecto e o autor e confirma", async () => {
    servico.submeter.mockResolvedValue(dto);
    apresentador.definirProjecto(10);
    const f = ficheiroValido();

    await apresentador.aoSubmeter(f, "Guitarra", "Take 1");

    expect(servico.submeter).toHaveBeenCalledWith(10, f, "Guitarra", "Take 1", 2);
    expect(vista.estados).toEqual(["Contribuição submetida. Fica pendente de avaliação."]);
    expect(vista.erros).toEqual([]);
  });

  it("cenário alternativo 1: ficheiro inválido mostra o erro e permite nova submissão", async () => {
    servico.submeter
      .mockRejectedValueOnce(new FicheiroInvalidoErro("Formato não admitido."))
      .mockResolvedValueOnce(dto);
    apresentador.definirProjecto(10);

    await apresentador.aoSubmeter(ficheiroValido({ formato: "OGG" }), "Guitarra", "");
    await apresentador.aoSubmeter(ficheiroValido(), "Guitarra", "");

    expect(vista.erros).toEqual(["Formato não admitido."]);
    expect(vista.estados).toHaveLength(1);
  });

  it("cenário alternativo 2: cancelar descarta e informa", () => {
    apresentador.aoCancelar();
    expect(vista.estados).toEqual(["Submissão cancelada."]);
    expect(servico.submeter).not.toHaveBeenCalled();
  });

  it("sem projecto seleccionado não chama o serviço", async () => {
    await apresentador.aoSubmeter(ficheiroValido(), "Guitarra", "");
    expect(servico.submeter).not.toHaveBeenCalled();
    expect(vista.erros).toEqual(["Seleccione um projecto antes de submeter uma contribuição."]);
  });

  it("converte a excepção de permissão em mensagem", async () => {
    servico.submeter.mockRejectedValue(new PermissaoNegadaErro("Só o criador e os colaboradores podem submeter contribuições."));
    apresentador.definirProjecto(10);
    await apresentador.aoSubmeter(ficheiroValido(), "Guitarra", "");
    expect(vista.erros).toEqual(["Só o criador e os colaboradores podem submeter contribuições."]);
  });

  it("um erro que não é de domínio é um defeito e propaga-se", async () => {
    servico.submeter.mockRejectedValue(new TypeError("defeito"));
    apresentador.definirProjecto(10);
    await expect(apresentador.aoSubmeter(ficheiroValido(), "Guitarra", "")).rejects.toThrow(TypeError);
    expect(vista.erros).toEqual([]);
  });
});

describe("ApresentadorAvaliacao (UC03)", () => {
  let vista: VistaAvaliacaoSimulada;
  let servico: jest.Mocked<IServicoAvaliacao>;
  let apresentador: ApresentadorAvaliacao;

  beforeEach(() => {
    vista = new VistaAvaliacaoSimulada();
    servico = { listarPendentes: jest.fn(), preOuvir: jest.fn(), aprovar: jest.fn(), rejeitar: jest.fn() };
    apresentador = new ApresentadorAvaliacao(vista, servico, 1);
  });

  it("abrir apresenta as contribuições pendentes (passo 3)", async () => {
    servico.listarPendentes.mockResolvedValue([dto]);
    await apresentador.aoAbrir(10);
    expect(servico.listarPendentes).toHaveBeenCalledWith(10, 1);
    expect(vista.pendentes).toEqual([dto]);
  });

  it("pré-escuta entrega os streams à vista (passos 4-5)", async () => {
    const streams = [Readable.from(["a"]), Readable.from(["b"])];
    servico.preOuvir.mockResolvedValue(streams);
    await apresentador.aoPreOuvir(1);
    expect(servico.preOuvir).toHaveBeenCalledWith(1, 1);
    expect(vista.reproduzidos).toBe(streams);
  });

  it("aprovar confirma a aprovação (passos 6-8)", async () => {
    servico.aprovar.mockResolvedValue();
    await apresentador.aoAprovar(1);
    expect(servico.aprovar).toHaveBeenCalledWith(1, 1);
    expect(vista.estados).toEqual(["Contribuição aprovada."]);
  });

  it("rejeitar com justificação confirma a rejeição (alternativo 1)", async () => {
    servico.rejeitar.mockResolvedValue();
    await apresentador.aoRejeitar(1, "Fora de tom");
    expect(servico.rejeitar).toHaveBeenCalledWith(1, 1, "Fora de tom");
    expect(vista.estados).toEqual(["Contribuição rejeitada."]);
  });

  it("rejeitar sem justificação mostra o erro e não confirma (R7)", async () => {
    servico.rejeitar.mockRejectedValue(new DadosInvalidosErro("A justificação é obrigatória para rejeitar uma contribuição."));
    await apresentador.aoRejeitar(1, "");
    expect(vista.erros).toEqual(["A justificação é obrigatória para rejeitar uma contribuição."]);
    expect(vista.estados).toEqual([]);
  });

  it("cancelar mantém a contribuição pendente (alternativo 2)", () => {
    apresentador.aoCancelar();
    expect(vista.estados).toEqual(["Avaliação cancelada. A contribuição mantém-se pendente."]);
    expect(servico.aprovar).not.toHaveBeenCalled();
    expect(servico.rejeitar).not.toHaveBeenCalled();
  });

  it("converte a excepção de permissão em mensagem", async () => {
    servico.listarPendentes.mockRejectedValue(new PermissaoNegadaErro("Só o criador do projecto pode avaliar contribuições."));
    await apresentador.aoAbrir(10);
    expect(vista.erros).toEqual(["Só o criador do projecto pode avaliar contribuições."]);
  });
});

describe("ApresentadorProjectos (Seleccionar Projecto e UC08)", () => {
  let vista: VistaProjectosSimulada;
  let servico: jest.Mocked<IServicoProjectos>;
  let apresentador: ApresentadorProjectos;
  const projeto = { id: 10, titulo: "Álbum", estado: EstadoProjeto.EM_COLABORACAO, papel: PapelUtilizador.CRIADOR };

  beforeEach(() => {
    vista = new VistaProjectosSimulada();
    servico = { listar: jest.fn(), seleccionar: jest.fn(), concluir: jest.fn() };
    apresentador = new ApresentadorProjectos(vista, servico, 1);
  });

  it("listar e seleccionar apresentam o resultado (Diagrama 7)", async () => {
    servico.listar.mockResolvedValue([projeto]);
    servico.seleccionar.mockResolvedValue(projeto);
    await apresentador.aoListar();
    await apresentador.aoSeleccionar(10);
    expect(vista.projectos).toEqual([projeto]);
    expect(vista.projecto).toEqual(projeto);
    expect(servico.seleccionar).toHaveBeenCalledWith(10, 1);
  });

  it("erros de listar e de seleccionar são convertidos em mensagens", async () => {
    servico.listar.mockRejectedValue(new PermissaoNegadaErro("sem acesso"));
    servico.seleccionar.mockRejectedValue(new PermissaoNegadaErro("não é membro"));
    await apresentador.aoListar();
    await apresentador.aoSeleccionar(10);
    expect(vista.erros).toEqual(["sem acesso", "não é membro"]);
  });

  it("UC08: pede confirmação e só conclui depois de confirmada (passos 3-7)", async () => {
    servico.concluir.mockResolvedValue();

    apresentador.aoConcluir(10);
    expect(vista.confirmacoes).toHaveLength(1);
    expect(servico.concluir).not.toHaveBeenCalled();

    await apresentador.aoConfirmarConclusao();
    expect(servico.concluir).toHaveBeenCalledWith(10, 1);
    expect(vista.estados).toEqual(["Projecto concluído."]);
  });

  it("UC08 alternativo 1: cancelar mantém o projecto em colaboração e anula o pedido", async () => {
    apresentador.aoConcluir(10);
    apresentador.aoCancelarConclusao();
    await apresentador.aoConfirmarConclusao(); // sem pedido pendente: sem efeito

    expect(servico.concluir).not.toHaveBeenCalled();
    expect(vista.estados).toEqual(["Conclusão cancelada. O projecto mantém-se em colaboração."]);
  });

  it("UC08 alternativo 2: erro de registo é mostrado ao criador", async () => {
    servico.concluir.mockRejectedValue(new RegistoFalhadoErro("Não foi possível registar a alteração."));
    apresentador.aoConcluir(10);
    await apresentador.aoConfirmarConclusao();
    expect(vista.erros).toEqual(["Não foi possível registar a alteração."]);
    expect(vista.estados).toEqual([]);
  });

  it("confirmar sem ter pedido a conclusão não faz nada", async () => {
    await apresentador.aoConfirmarConclusao();
    expect(servico.concluir).not.toHaveBeenCalled();
    expect(vista.estados).toEqual([]);
  });
});
