import { EstadoContribuicao } from "../../dominio/entidades";
import {
  DadosInvalidosErro,
  EstadoInvalidoErro,
  NaoEncontradoErro,
  PermissaoNegadaErro,
  RegistoFalhadoErro,
} from "../../dominio/erros";
import { EventoAvaliacao, IObservadorAvaliacao, ServicoAvaliacao } from "../../dominio/servicos";
import { ArmazenamentoIndisponivelErro } from "../../dominio/erros";
import { lerStream } from "../stubs/ArmazenamentoMemoria";
import { Cenario, CHAVE_FAIXA_GUIA, ID_PROJETO } from "../stubs/cenario";

class ObservadorGravador implements IObservadorAvaliacao {
  readonly eventos: EventoAvaliacao[] = [];

  async contribuicaoAvaliada(ev: EventoAvaliacao): Promise<void> {
    this.eventos.push(ev);
  }
}

class ObservadorQueFalha implements IObservadorAvaliacao {
  async contribuicaoAvaliada(): Promise<void> {
    throw new Error("observador avariado");
  }
}

/** UC03 Avaliar Contribuição (Diagrama 10): mecanismo de Avaliação, State e Observer. */
describe("UC03 Avaliar Contribuição", () => {
  let c: Cenario;
  let servico: ServicoAvaliacao;
  let observador: ObservadorGravador;
  const criador = () => c.u.criador.getId();

  beforeEach(() => {
    c = new Cenario();
    servico = new ServicoAvaliacao(c.repoProjectos, c.repoContribuicoes, c.armazenamento);
    observador = new ObservadorGravador();
    servico.subscrever(observador);
  });

  describe("listar pendentes e pré-escuta (passos 3 a 5)", () => {
    it("lista apenas as contribuições pendentes do projecto", async () => {
      const p1 = await c.semear(EstadoContribuicao.PENDENTE, c.u.colaborador, "Guitarra");
      const p2 = await c.semear(EstadoContribuicao.PENDENTE, c.u.outroColaborador, "Baixo");
      await c.semear(EstadoContribuicao.APROVADA);
      await c.semear(EstadoContribuicao.REJEITADA);

      const lista = await servico.listarPendentes(ID_PROJETO, criador());

      expect(lista.map((x) => x.id)).toEqual([p1, p2]);
      expect(lista.every((x) => x.estado === EstadoContribuicao.PENDENTE)).toBe(true);
      expect(lista[1]!.nomeAutor).toBe(c.u.outroColaborador.getNome());
    });

    it("projecto inexistente → NaoEncontradoErro", async () => {
      await expect(servico.listarPendentes(999, criador())).rejects.toBeInstanceOf(NaoEncontradoErro);
    });

    it("sem contribuições pendentes devolve lista vazia", async () => {
      expect(await servico.listarPendentes(ID_PROJETO, criador())).toEqual([]);
    });

    it("pré-escuta: streams da faixa guia, das aprovadas e da contribuição, por esta ordem (R9)", async () => {
      const aprovada = await c.semear(EstadoContribuicao.APROVADA, c.u.colaborador, "Baixo");
      await c.semear(EstadoContribuicao.REJEITADA); // não entra na mistura
      const pendente = await c.semear(EstadoContribuicao.PENDENTE, c.u.outroColaborador, "Guitarra");

      const streams = await servico.preOuvir(pendente, criador());

      const chaveAprovada = c.bd.contribuicoesDoProjeto(ID_PROJETO).find((x) => x.getId() === aprovada)!.getChave();
      const chavePendente = c.bd.contribuicoesDoProjeto(ID_PROJETO).find((x) => x.getId() === pendente)!.getChave();
      const conteudos = await Promise.all(streams.map(lerStream));
      expect(conteudos.map((b) => b.toString())).toEqual([
        "audio-da-guia",
        c.conteudoDe(chaveAprovada).toString(),
        c.conteudoDe(chavePendente).toString(),
      ]);
      expect(c.armazenamento.ficheiros.has(CHAVE_FAIXA_GUIA)).toBe(true);
    });

    it("pré-escuta de uma contribuição que já não está pendente → EstadoInvalidoErro", async () => {
      const aprovada = await c.semear(EstadoContribuicao.APROVADA);
      await expect(servico.preOuvir(aprovada, criador())).rejects.toBeInstanceOf(EstadoInvalidoErro);
    });

    it("o armazenamento indisponível na pré-escuta → ArmazenamentoIndisponivelErro", async () => {
      const pendente = await c.semear(EstadoContribuicao.PENDENTE);
      c.armazenamento.falhaLer.provocar();
      await expect(servico.preOuvir(pendente, criador())).rejects.toBeInstanceOf(ArmazenamentoIndisponivelErro);
    });

    it.each(["colaborador", "ouvinte", "estranho"] as const)(
      "%s não pode listar nem pré-ouvir (R5.3)",
      async (quem) => {
        const pendente = await c.semear(EstadoContribuicao.PENDENTE, c.u.outroColaborador);
        const id = c.u[quem].getId();
        await expect(servico.listarPendentes(ID_PROJETO, id)).rejects.toBeInstanceOf(PermissaoNegadaErro);
        await expect(servico.preOuvir(pendente, id)).rejects.toBeInstanceOf(PermissaoNegadaErro);
      },
    );
  });

  describe("aprovar (cenário principal, passos 6 a 8)", () => {
    it("regista a contribuição como aprovada e integra-a na mistura (R9)", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);

      await servico.aprovar(id, criador());

      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.APROVADA);
      const projeto = (await c.repoProjectos.obter(ID_PROJETO))!;
      expect(projeto.getContribuicoesAprovadas().map((x) => x.getId())).toEqual([id]);
      expect(projeto.getContribuicoesPendentes()).toHaveLength(0);
    });

    it("publica o evento de avaliação com a contribuição aprovada (extensão UC07)", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);
      await servico.aprovar(id, criador());

      expect(observador.eventos).toHaveLength(1);
      expect(observador.eventos[0]!.contribuicao.getId()).toBe(id);
      expect(observador.eventos[0]!.contribuicao.getEstado()).toBe(EstadoContribuicao.APROVADA);
    });

    it("o criador pode avaliar uma contribuição sua (R6)", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE, c.u.criador);
      await servico.aprovar(id, criador());
      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.APROVADA);
    });
  });

  describe("rejeitar (cenário alternativo 1)", () => {
    it("regista a contribuição como rejeitada e associa-lhe a justificação (R7)", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);

      await servico.rejeitar(id, criador(), "Fora de tempo");

      const guardada = (await c.repoContribuicoes.obter(id))!;
      expect(guardada.getEstado()).toBe(EstadoContribuicao.REJEITADA);
      expect(guardada.getJustificacao()).toBe("Fora de tempo");
      expect(observador.eventos).toHaveLength(1);
      expect(observador.eventos[0]!.contribuicao.getJustificacao()).toBe("Fora de tempo");
    });

    it.each(["", "   "])("justificação em falta (%p) → DadosInvalidosErro; mantém-se pendente e ninguém é notificado", async (j) => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);

      await expect(servico.rejeitar(id, criador(), j)).rejects.toBeInstanceOf(DadosInvalidosErro);

      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.PENDENTE);
      expect(observador.eventos).toHaveLength(0);
    });
  });

  describe("tabela de transição (8.5)", () => {
    it.each([
      ["aprovar", EstadoContribuicao.APROVADA],
      ["aprovar", EstadoContribuicao.REJEITADA],
      ["rejeitar", EstadoContribuicao.APROVADA],
      ["rejeitar", EstadoContribuicao.REJEITADA],
    ] as const)("%s (criador) em %s → EstadoInvalidoErro (R2.2); sem evento nem alteração", async (accao, estado) => {
      const id = await c.semear(estado);
      const antes = (await c.repoContribuicoes.obter(id))!;

      const pedido =
        accao === "aprovar" ? servico.aprovar(id, criador()) : servico.rejeitar(id, criador(), "Nova justificação");

      await expect(pedido).rejects.toBeInstanceOf(EstadoInvalidoErro);
      const depois = (await c.repoContribuicoes.obter(id))!;
      expect(depois.getEstado()).toBe(estado);
      expect(depois.getJustificacao()).toBe(antes.getJustificacao());
      expect(observador.eventos).toHaveLength(0);
    });

    it.each([
      ["aprovar", EstadoContribuicao.PENDENTE],
      ["aprovar", EstadoContribuicao.APROVADA],
      ["aprovar", EstadoContribuicao.REJEITADA],
      ["rejeitar", EstadoContribuicao.PENDENTE],
      ["rejeitar", EstadoContribuicao.APROVADA],
      ["rejeitar", EstadoContribuicao.REJEITADA],
    ] as const)(
      "%s (não criador) em %s → PermissaoNegadaErro: a permissão precede o estado (8.3.4)",
      async (accao, estado) => {
        const id = await c.semear(estado);
        const idColaborador = c.u.colaborador.getId();

        const pedido =
          accao === "aprovar" ? servico.aprovar(id, idColaborador) : servico.rejeitar(id, idColaborador, "Justificação");

        await expect(pedido).rejects.toBeInstanceOf(PermissaoNegadaErro);
        expect(await c.estadoDe(id)).toBe(estado);
        expect(observador.eventos).toHaveLength(0);
      },
    );

    it.each(["ouvinte", "estranho"] as const)("%s também não pode aprovar nem rejeitar (R5.3)", async (quem) => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);
      await expect(servico.aprovar(id, c.u[quem].getId())).rejects.toBeInstanceOf(PermissaoNegadaErro);
      await expect(servico.rejeitar(id, c.u[quem].getId(), "x")).rejects.toBeInstanceOf(PermissaoNegadaErro);
      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.PENDENTE);
    });

    it("contribuição inexistente → NaoEncontradoErro", async () => {
      await expect(servico.aprovar(999, criador())).rejects.toBeInstanceOf(NaoEncontradoErro);
    });

    it("depois de concluído o projecto, as pendentes estão rejeitadas e já não podem ser aprovadas (R4, RD14)", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);
      await c.concluirProjeto();
      await expect(servico.aprovar(id, criador())).rejects.toBeInstanceOf(EstadoInvalidoErro);
    });
  });

  describe("falhas e observadores", () => {
    it("falha ao registar a avaliação → RegistoFalhadoErro; contribuição continua pendente e ninguém é notificado", async () => {
      const id = await c.semear(EstadoContribuicao.PENDENTE);
      c.repoContribuicoes.falha.provocar();

      await expect(servico.aprovar(id, criador())).rejects.toBeInstanceOf(RegistoFalhadoErro);

      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.PENDENTE);
      expect(observador.eventos).toHaveLength(0);
    });

    it("uma falha num observador não reverte a avaliação nem impede os restantes observadores", async () => {
      const falhas: unknown[] = [];
      const comTolerancia = new ServicoAvaliacao(c.repoProjectos, c.repoContribuicoes, c.armazenamento, (e) =>
        falhas.push(e),
      );
      const depois = new ObservadorGravador();
      comTolerancia.subscrever(new ObservadorQueFalha());
      comTolerancia.subscrever(depois);
      const id = await c.semear(EstadoContribuicao.PENDENTE);

      await expect(comTolerancia.aprovar(id, criador())).resolves.toBeUndefined();

      expect(await c.estadoDe(id)).toBe(EstadoContribuicao.APROVADA);
      expect(falhas).toHaveLength(1);
      expect(depois.eventos).toHaveLength(1);
    });

    it("sem observador configurado, a falha é ignorada por omissão", async () => {
      const semHandler = new ServicoAvaliacao(c.repoProjectos, c.repoContribuicoes, c.armazenamento);
      semHandler.subscrever(new ObservadorQueFalha());
      const id = await c.semear(EstadoContribuicao.PENDENTE);
      await expect(semHandler.aprovar(id, criador())).resolves.toBeUndefined();
    });

    it("subscrever duas vezes o mesmo observador não duplica a notificação; cancelar remove-o", async () => {
      servico.subscrever(observador);
      const a = await c.semear(EstadoContribuicao.PENDENTE);
      await servico.aprovar(a, criador());
      expect(observador.eventos).toHaveLength(1);

      servico.cancelar(observador);
      servico.cancelar(observador); // cancelar quem não está subscrito é inócuo
      const b = await c.semear(EstadoContribuicao.PENDENTE);
      await servico.aprovar(b, criador());
      expect(observador.eventos).toHaveLength(1);
    });
  });
});
