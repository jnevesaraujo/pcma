import { Contribuicao, EstadoContribuicao } from "../../dominio/entidades";
import { EstadoInvalidoErro, RegistoFalhadoErro } from "../../dominio/erros";
import { ServicoAvaliacao, ServicoNotificacao } from "../../dominio/servicos";
import { Cenario, ID_PROJETO, MB } from "../stubs/cenario";

/**
 * UC07 Notificar Colaborador (Diagrama 9): mecanismo de Notificação como
 * observador da avaliação (Observer), com o stub de canal (8.5.1).
 */
describe("UC07 Notificar Colaborador", () => {
  let c: Cenario;
  let avaliacao: ServicoAvaliacao;
  let notificacao: ServicoNotificacao;
  const criador = () => c.u.criador.getId();

  beforeEach(() => {
    c = new Cenario();
    avaliacao = new ServicoAvaliacao(c.repoProjectos, c.repoContribuicoes, c.armazenamento);
    notificacao = new ServicoNotificacao(c.repoNotificacoes, c.canal, () => new Date("2026-12-10T10:00:00Z"));
    avaliacao.subscrever(notificacao);
  });

  it("aprovação: o autor recebe a notificação na plataforma e por canal (R15, R15.1, RD13)", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE, c.u.colaborador, "Guitarra");

    await avaliacao.aprovar(id, criador());

    const recebidas = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());
    expect(recebidas).toHaveLength(1);
    expect(recebidas[0]!.getMensagem()).toBe("A sua contribuição (Guitarra) foi aprovada.");
    expect(recebidas[0]!.isLida()).toBe(false);
    expect(recebidas[0]!.getId()).toBeGreaterThan(0);
    expect(recebidas[0]!.getDataHora()).toEqual(new Date("2026-12-10T10:00:00Z"));
    expect(recebidas[0]!.getContribuicao().getId()).toBe(id);

    expect(c.canal.enviadas).toHaveLength(1);
    expect(c.canal.enviadas[0]!.getDestinatario().getId()).toBe(c.u.colaborador.getId());
  });

  it("rejeição: a notificação inclui a justificação (UC07 passo 2, R7)", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE, c.u.colaborador, "Baixo");

    await avaliacao.rejeitar(id, criador(), "Fora de tom");

    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());
    expect(n!.getMensagem()).toBe("A sua contribuição (Baixo) foi rejeitada. Justificação: Fora de tom");
  });

  it("só o autor é notificado: os restantes membros não recebem nada", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE, c.u.colaborador);
    await avaliacao.aprovar(id, criador());

    for (const outro of [c.u.criador, c.u.outroColaborador, c.u.ouvinte]) {
      expect(await c.repoNotificacoes.listarPorDestinatario(outro.getId())).toHaveLength(0);
    }
  });

  it("uma justificação longa é truncada ao limite da coluna (255 caracteres)", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE);

    await avaliacao.rejeitar(id, criador(), "x".repeat(400));

    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());
    expect(n!.getMensagem()).toHaveLength(255);
    expect(n!.getMensagem().endsWith("…")).toBe(true);
    // a justificação completa continua associada à contribuição (R7)
    expect((await c.repoContribuicoes.obter(id))!.getJustificacao()).toHaveLength(400);
  });

  it("a falha do canal (R15.1, opcional) não impede a notificação na plataforma (R15) nem a avaliação", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE);
    c.canal.falha.provocar();

    await expect(avaliacao.aprovar(id, criador())).resolves.toBeUndefined();

    expect(c.canal.enviadas).toHaveLength(0);
    expect(await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId())).toHaveLength(1);
    expect(await c.estadoDe(id)).toBe(EstadoContribuicao.APROVADA);
  });

  it("a falha ao registar a notificação propaga-se e o canal não é usado", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE);
    const contribuicao = (await c.repoContribuicoes.obter(id))!;
    contribuicao.aprovar();
    c.repoNotificacoes.falha.provocar();

    await expect(notificacao.contribuicaoAvaliada({ contribuicao })).rejects.toBeInstanceOf(RegistoFalhadoErro);
    expect(c.canal.enviadas).toHaveLength(0);
  });

  it("uma contribuição ainda não avaliada não origina notificação", async () => {
    const id = await c.semear(EstadoContribuicao.PENDENTE);
    const contribuicao = (await c.repoContribuicoes.obter(id))!;

    await expect(notificacao.contribuicaoAvaliada({ contribuicao })).rejects.toBeInstanceOf(EstadoInvalidoErro);
    expect(await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId())).toHaveLength(0);
    expect(c.canal.enviadas).toHaveLength(0);
  });

  it("a notificação pode ser marcada como lida", async () => {
    const contribuicao = new Contribuicao({
      idProjeto: ID_PROJETO,
      autor: c.u.colaborador,
      instrumento: "Voz",
      notasExecucao: "",
      ficheiro: { chaveArmazenamento: "k", duracao: 1, formato: "WAV", tamanho: MB },
      estado: EstadoContribuicao.APROVADA,
    });
    await notificacao.contribuicaoAvaliada({ contribuicao });
    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());

    n!.marcarLida();

    expect(n!.isLida()).toBe(true);
  });

  it("usa o relógio do sistema quando não é injectado", async () => {
    const porOmissao = new ServicoNotificacao(c.repoNotificacoes, c.canal);
    const id = await c.semear(EstadoContribuicao.APROVADA);
    const contribuicao = (await c.repoContribuicoes.obter(id))!;
    const antes = Date.now();

    await porOmissao.contribuicaoAvaliada({ contribuicao });

    const [n] = await c.repoNotificacoes.listarPorDestinatario(c.u.colaborador.getId());
    expect(n!.getDataHora().getTime()).toBeGreaterThanOrEqual(antes);
  });
});
