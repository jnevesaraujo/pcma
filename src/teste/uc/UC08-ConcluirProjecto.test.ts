import { EstadoContribuicao, EstadoProjeto, JUSTIFICACAO_PROJECTO_CONCLUIDO, PapelUtilizador } from "../../dominio/entidades";
import {
  EstadoInvalidoErro,
  NaoEncontradoErro,
  PermissaoNegadaErro,
  RegistoFalhadoErro,
} from "../../dominio/erros";
import { ServicoProjectos } from "../../dominio/servicos";
import { Cenario, ID_PROJETO } from "../stubs/cenario";

/** UC08 Concluir Projecto (Diagrama 32, 8.3.5) e Seleccionar Projecto (Diagrama 7). */
describe("ServicoProjectos", () => {
  let c: Cenario;
  let servico: ServicoProjectos;

  beforeEach(() => {
    c = new Cenario();
    servico = new ServicoProjectos(c.repoProjectos);
  });

  describe("UC08 Concluir Projecto", () => {
    it("cenário principal: o projecto passa a concluído (R4)", async () => {
      await servico.concluir(ID_PROJETO, c.u.criador.getId());

      const projeto = (await c.repoProjectos.obter(ID_PROJETO))!;
      expect(projeto.getEstado()).toBe(EstadoProjeto.CONCLUIDO);
      expect(projeto.aceitaContribuicoes()).toBe(false);
    });

    it("as contribuições pendentes passam a rejeitadas com a justificação 'Projecto concluído' e as restantes mantêm-se (RD14)", async () => {
      const pendente1 = await c.semear(EstadoContribuicao.PENDENTE);
      const pendente2 = await c.semear(EstadoContribuicao.PENDENTE, c.u.outroColaborador);
      const aprovada = await c.semear(EstadoContribuicao.APROVADA);
      const rejeitada = await c.semear(EstadoContribuicao.REJEITADA);

      await servico.concluir(ID_PROJETO, c.u.criador.getId());

      for (const id of [pendente1, pendente2]) {
        const x = (await c.repoContribuicoes.obter(id))!;
        expect(x.getEstado()).toBe(EstadoContribuicao.REJEITADA);
        expect(x.getJustificacao()).toBe(JUSTIFICACAO_PROJECTO_CONCLUIDO);
      }
      expect(await c.estadoDe(aprovada)).toBe(EstadoContribuicao.APROVADA);
      const antiga = (await c.repoContribuicoes.obter(rejeitada))!;
      expect(antiga.getEstado()).toBe(EstadoContribuicao.REJEITADA);
      expect(antiga.getJustificacao()).toBe("Fora de tom");
    });

    it.each(["colaborador", "ouvinte", "estranho"] as const)(
      "%s não pode concluir (R5.3): PermissaoNegadaErro e o projecto mantém-se em colaboração",
      async (quem) => {
        const pendente = await c.semear(EstadoContribuicao.PENDENTE);

        await expect(servico.concluir(ID_PROJETO, c.u[quem].getId())).rejects.toBeInstanceOf(PermissaoNegadaErro);

        expect((await c.repoProjectos.obter(ID_PROJETO))!.getEstado()).toBe(EstadoProjeto.EM_COLABORACAO);
        expect(await c.estadoDe(pendente)).toBe(EstadoContribuicao.PENDENTE);
      },
    );

    it("concluir um projecto já concluído → EstadoInvalidoErro", async () => {
      await servico.concluir(ID_PROJETO, c.u.criador.getId());
      await expect(servico.concluir(ID_PROJETO, c.u.criador.getId())).rejects.toBeInstanceOf(EstadoInvalidoErro);
    });

    it("cenário alternativo 2: se o registo falhar → RegistoFalhadoErro; nada é alterado (projecto e contribuições)", async () => {
      const pendente = await c.semear(EstadoContribuicao.PENDENTE);
      c.repoProjectos.falha.provocar();

      await expect(servico.concluir(ID_PROJETO, c.u.criador.getId())).rejects.toBeInstanceOf(RegistoFalhadoErro);

      expect((await c.repoProjectos.obter(ID_PROJETO))!.getEstado()).toBe(EstadoProjeto.EM_COLABORACAO);
      expect(await c.estadoDe(pendente)).toBe(EstadoContribuicao.PENDENTE);

      // depois da falha, nova tentativa tem sucesso
      await servico.concluir(ID_PROJETO, c.u.criador.getId());
      expect((await c.repoProjectos.obter(ID_PROJETO))!.getEstado()).toBe(EstadoProjeto.CONCLUIDO);
    });

    it("projecto inexistente → NaoEncontradoErro", async () => {
      await expect(servico.concluir(999, c.u.criador.getId())).rejects.toBeInstanceOf(NaoEncontradoErro);
    });
  });

  describe("Seleccionar Projecto (Diagrama 7, R5)", () => {
    it("listar devolve os projectos de que o utilizador é membro, com o respectivo papel", async () => {
      const comoCriador = await servico.listar(c.u.criador.getId());
      const comoOuvinte = await servico.listar(c.u.ouvinte.getId());

      expect(comoCriador).toEqual([
        { id: ID_PROJETO, titulo: "Álbum de Inverno", estado: EstadoProjeto.EM_COLABORACAO, papel: PapelUtilizador.CRIADOR },
      ]);
      expect(comoOuvinte[0]!.papel).toBe(PapelUtilizador.OUVINTE);
    });

    it("quem não é membro de nenhum projecto recebe lista vazia", async () => {
      expect(await servico.listar(c.u.estranho.getId())).toEqual([]);
    });

    it("seleccionar devolve o projecto a um membro", async () => {
      const dto = await servico.seleccionar(ID_PROJETO, c.u.colaborador.getId());
      expect(dto.id).toBe(ID_PROJETO);
      expect(dto.papel).toBe(PapelUtilizador.COLABORADOR);
    });

    it("seleccionar por quem não é membro → PermissaoNegadaErro (R5)", async () => {
      await expect(servico.seleccionar(ID_PROJETO, c.u.estranho.getId())).rejects.toBeInstanceOf(PermissaoNegadaErro);
    });

    it("seleccionar um projecto inexistente → NaoEncontradoErro", async () => {
      await expect(servico.seleccionar(999, c.u.criador.getId())).rejects.toBeInstanceOf(NaoEncontradoErro);
    });
  });
});
