import {
  EstadoContribuicao,
  EstadoProjeto,
  PapelUtilizador,
  ProjetoMusical,
} from "../../dominio/entidades";
import { JUSTIFICACAO_PROJECTO_CONCLUIDO } from "../../dominio/entidades";
import { EstadoInvalidoErro, PermissaoNegadaErro } from "../../dominio/erros";
import { Cenario, ID_PROJETO } from "../stubs/cenario";

async function projetoDoCenario(c: Cenario): Promise<ProjetoMusical> {
  return (await c.repoProjectos.obter(ID_PROJETO))!;
}

/** Unidade: agregado ProjetoMusical (RD1, RD2, RD6, RD11, RD14, R4, R5). */
describe("ProjetoMusical", () => {
  describe("participações e papéis (R5, RD1, RD2)", () => {
    it("o criador tem o papel de criador e o projecto nasce em colaboração (R4, RD1)", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      expect(p.papelDe(c.u.criador.getId())).toBe(PapelUtilizador.CRIADOR);
      expect(p.getEstado()).toBe(EstadoProjeto.EM_COLABORACAO);
      expect(p.aceitaContribuicoes()).toBe(true);
    });

    it("devolve o papel de cada membro e indefinido para quem não é membro", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      expect(p.papelDe(c.u.colaborador.getId())).toBe(PapelUtilizador.COLABORADOR);
      expect(p.papelDe(c.u.ouvinte.getId())).toBe(PapelUtilizador.OUVINTE);
      expect(p.papelDe(c.u.estranho.getId())).toBeUndefined();
      expect(p.utilizadorDe(c.u.colaborador.getId())).toBeDefined();
      expect(p.utilizadorDe(c.u.estranho.getId())).toBeUndefined();
    });

    it("um utilizador participa no máximo uma vez (RD2)", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      expect(() => p.adicionarParticipacao(c.u.colaborador, PapelUtilizador.OUVINTE)).toThrow(
        EstadoInvalidoErro,
      );
    });

    it("o projecto tem exactamente um criador (RD1)", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      expect(() => p.adicionarParticipacao(c.u.estranho, PapelUtilizador.CRIADOR)).toThrow(
        EstadoInvalidoErro,
      );
      expect(() => p.removerParticipacao(c.u.criador)).toThrow(EstadoInvalidoErro);
    });

    it("retirar um membro mantém as suas contribuições aprovadas (R13, RD11)", async () => {
      const c = new Cenario();
      await c.semear(EstadoContribuicao.APROVADA, c.u.colaborador);
      const p = await projetoDoCenario(c);
      p.removerParticipacao(c.u.colaborador);
      expect(p.papelDe(c.u.colaborador.getId())).toBeUndefined();
      expect(p.getContribuicoesAprovadas()).toHaveLength(1);
    });
  });

  describe("concluir (UC08, RD14)", () => {
    it("o criador conclui: estado Concluído e deixa de aceitar contribuições (R4)", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      p.concluir(c.u.criador.getId());
      expect(p.getEstado()).toBe(EstadoProjeto.CONCLUIDO);
      expect(p.aceitaContribuicoes()).toBe(false);
    });

    it("tabela de transição, 'projecto concluído': Pendente → Rejeitada; Aprovada e Rejeitada sem efeito", async () => {
      const c = new Cenario();
      const pendente = await c.semear(EstadoContribuicao.PENDENTE);
      const aprovada = await c.semear(EstadoContribuicao.APROVADA);
      const rejeitada = await c.semear(EstadoContribuicao.REJEITADA);
      const p = await projetoDoCenario(c);

      p.concluir(c.u.criador.getId());

      const estados = new Map(p.getContribuicoes().map((x) => [x.getId(), x]));
      expect(estados.get(pendente)!.getEstado()).toBe(EstadoContribuicao.REJEITADA);
      expect(estados.get(pendente)!.getJustificacao()).toBe(JUSTIFICACAO_PROJECTO_CONCLUIDO);
      expect(estados.get(aprovada)!.getEstado()).toBe(EstadoContribuicao.APROVADA);
      expect(estados.get(aprovada)!.getJustificacao()).toBeUndefined();
      expect(estados.get(rejeitada)!.getEstado()).toBe(EstadoContribuicao.REJEITADA);
      expect(estados.get(rejeitada)!.getJustificacao()).toBe("Fora de tom");
    });

    it.each(["colaborador", "ouvinte", "estranho"] as const)(
      "%s não pode concluir (R5.3): PermissaoNegadaErro e nada é alterado",
      async (quem) => {
        const c = new Cenario();
        const idPendente = await c.semear(EstadoContribuicao.PENDENTE);
        const p = await projetoDoCenario(c);
        expect(() => p.concluir(c.u[quem].getId())).toThrow(PermissaoNegadaErro);
        expect(p.getEstado()).toBe(EstadoProjeto.EM_COLABORACAO);
        expect(p.getContribuicoesPendentes().map((x) => x.getId())).toEqual([idPendente]);
      },
    );

    it("concluir um projecto já concluído → EstadoInvalidoErro", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      p.concluir(c.u.criador.getId());
      expect(() => p.concluir(c.u.criador.getId())).toThrow(EstadoInvalidoErro);
    });

    it("a permissão precede o estado (8.3.4): não-criador num projecto concluído → PermissaoNegadaErro", async () => {
      const c = new Cenario();
      const p = await projetoDoCenario(c);
      p.concluir(c.u.criador.getId());
      expect(() => p.concluir(c.u.colaborador.getId())).toThrow(PermissaoNegadaErro);
    });
  });
});
