import { ComposicaoAplicacao } from "../../config/composicao";
import { EstadoContribuicao, EstadoProjeto } from "../../dominio/entidades";
import { EstadoInvalidoErro } from "../../dominio/erros";
import { lerStream } from "../stubs/ArmazenamentoMemoria";
import { Cenario, ficheiroValido, ID_PROJETO } from "../stubs/cenario";
import {
  VistaAvaliacaoSimulada,
  VistaContribuicaoSimulada,
  VistaProjectosSimulada,
} from "../stubs/VistasSimuladas";

/**
 * Integração (8.5): mecanismos reais ligados pela raiz de composição, com
 * stubs de repositórios, armazenamento e canal. Os casos de utilização guiam
 * os cenários (UC04 → UC03 → UC07; UC04 → UC08).
 */
describe("Integração dos mecanismos (composição da aplicação)", () => {
  let c: Cenario;
  let app: ComposicaoAplicacao;

  beforeEach(() => {
    c = new Cenario();
    app = new ComposicaoAplicacao(c.infra);
    app.configurar();
  });

  it("antes de configurar, os serviços não estão disponíveis", () => {
    const naoConfigurada = new ComposicaoAplicacao(c.infra);
    expect(() => naoConfigurada.servicos).toThrow(/configurar/);
  });

  it("UC04 → UC03 (aprovar) → UC07: do envio à notificação, com a faixa na mistura", async () => {
    const dto = await app.servicos.contribuicoes.submeter(
      ID_PROJETO, ficheiroValido(), "Guitarra", "Take 1", c.u.colaborador.getId());

    await app.servicos.avaliacao.aprovar(dto.id, c.u.criador.getId());

    expect(await c.estadoDe(dto.id)).toBe(EstadoContribuicao.APROVADA);
    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());
    expect(n!.getMensagem()).toBe("A sua contribuição (Guitarra) foi aprovada.");
    expect(c.canal.enviadas).toHaveLength(1);

    const projeto = (await c.repoProjectos.obter(ID_PROJETO))!;
    expect(projeto.getContribuicoesAprovadas().map((x) => x.getId())).toEqual([dto.id]);
  });

  it("UC04 → UC03 (rejeitar) → UC07: a justificação chega ao autor (R7)", async () => {
    const dto = await app.servicos.contribuicoes.submeter(
      ID_PROJETO, ficheiroValido(), "Baixo", "", c.u.outroColaborador.getId());

    await app.servicos.avaliacao.rejeitar(dto.id, c.u.criador.getId(), "Fora de tempo");

    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.outroColaborador.getId());
    expect(n!.getMensagem()).toContain("Fora de tempo");
    expect((await c.repoContribuicoes.obter(dto.id))!.getJustificacao()).toBe("Fora de tempo");
  });

  it("UC04 → UC08: concluir rejeita as pendentes; depois já não se submete nem aprova (R4, RD6, RD14)", async () => {
    const dto = await app.servicos.contribuicoes.submeter(
      ID_PROJETO, ficheiroValido(), "Guitarra", "", c.u.colaborador.getId());

    await app.servicos.projectos.concluir(ID_PROJETO, c.u.criador.getId());

    const guardada = (await c.repoContribuicoes.obter(dto.id))!;
    expect(guardada.getEstado()).toBe(EstadoContribuicao.REJEITADA);
    expect(guardada.getJustificacao()).toBe("Projecto concluído");
    await expect(
      app.servicos.contribuicoes.submeter(ID_PROJETO, ficheiroValido(), "Voz", "", c.u.colaborador.getId()),
    ).rejects.toBeInstanceOf(EstadoInvalidoErro);
    await expect(app.servicos.avaliacao.aprovar(dto.id, c.u.criador.getId())).rejects.toBeInstanceOf(
      EstadoInvalidoErro,
    );
  });

  it("utilizadores em simultâneo no mesmo projecto: submissões e avaliação concorrentes (R14, verificação funcional)", async () => {
    const pendente = await c.semear(EstadoContribuicao.PENDENTE, c.u.outroColaborador);

    const [a, b] = await Promise.all([
      app.servicos.contribuicoes.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", c.u.colaborador.getId()),
      app.servicos.contribuicoes.submeter(ID_PROJETO, ficheiroValido(), "Baixo", "", c.u.outroColaborador.getId()),
      app.servicos.avaliacao.aprovar(pendente, c.u.criador.getId()),
    ]);

    expect(new Set([pendente, a.id, b.id]).size).toBe(3);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(3);
    expect(await c.estadoDe(pendente)).toBe(EstadoContribuicao.APROVADA);
  });

  it("fluxo completo pelos apresentadores (MVP) com vistas simuladas", async () => {
    const vistaProjectos = new VistaProjectosSimulada();
    const vistaContribuicao = new VistaContribuicaoSimulada();
    const vistaAvaliacao = new VistaAvaliacaoSimulada();
    const colaborador = c.u.colaborador.getId();
    const criador = c.u.criador.getId();

    // colaborador: Seleccionar Projecto + UC04
    const projectosColab = app.criarApresentadorProjectos(vistaProjectos, colaborador);
    await projectosColab.aoListar();
    await projectosColab.aoSeleccionar(vistaProjectos.projectos![0]!.id);
    const submissao = app.criarApresentadorContribuicao(vistaContribuicao, colaborador);
    submissao.definirProjecto(vistaProjectos.projecto!.id);
    await submissao.aoSubmeter(ficheiroValido({ formato: "OGG" }), "Guitarra", "");
    await submissao.aoSubmeter(ficheiroValido(), "Guitarra", "Take 1");
    expect(vistaContribuicao.erros).toHaveLength(1);
    expect(vistaContribuicao.estados).toHaveLength(1);

    // criador: UC03 (listar, pré-ouvir, aprovar)
    const avaliacao = app.criarApresentadorAvaliacao(vistaAvaliacao, criador);
    await avaliacao.aoAbrir(ID_PROJETO);
    expect(vistaAvaliacao.pendentes).toHaveLength(1);
    const idPendente = vistaAvaliacao.pendentes![0]!.id;
    await avaliacao.aoPreOuvir(idPendente);
    const conteudos = await Promise.all(vistaAvaliacao.reproduzidos!.map(lerStream));
    expect(conteudos.map((b) => b.toString())).toEqual(["audio-da-guia", "audio-da-guitarra"]);
    await avaliacao.aoAprovar(idPendente);
    expect(vistaAvaliacao.estados).toEqual(["Contribuição aprovada."]);

    // UC07: o colaborador foi notificado
    expect(await c.repoNotificacoes.listarPorDestinatario(colaborador)).toHaveLength(1);

    // criador: UC08 com confirmação
    const vistaCriador = new VistaProjectosSimulada();
    const projectosCriador = app.criarApresentadorProjectos(vistaCriador, criador);
    projectosCriador.aoConcluir(ID_PROJETO);
    await projectosCriador.aoConfirmarConclusao();
    expect(vistaCriador.estados).toEqual(["Projecto concluído."]);
    expect((await c.repoProjectos.obter(ID_PROJETO))!.getEstado()).toBe(EstadoProjeto.CONCLUIDO);
  });
});
