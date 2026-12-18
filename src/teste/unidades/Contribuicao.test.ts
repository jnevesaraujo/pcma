import { Contribuicao, EstadoContribuicao } from "../../dominio/entidades";
import { DadosInvalidosErro, EstadoInvalidoErro } from "../../dominio/erros";
import { criarUtilizadores, MB } from "../stubs/cenario";

const { colaborador } = criarUtilizadores();

function criar(estado?: EstadoContribuicao, justificacao?: string): Contribuicao {
  return new Contribuicao({
    id: 7,
    idProjeto: 10,
    autor: colaborador,
    instrumento: "Guitarra",
    notasExecucao: "Take 1",
    ficheiro: { chaveArmazenamento: "projetos/10/a.wav", duracao: 90, formato: "WAV", tamanho: 4 * MB },
    estado,
    justificacao,
  });
}

/**
 * Unidade: Contribuicao e padrão State. Teste baseado em estados: as linhas
 * "aprovar" e "rejeitar (Criador)" da tabela de transição (8.5). As linhas
 * com permissão e com "projecto concluído" são testadas ao nível do serviço
 * e do agregado.
 */
describe("Contribuicao: tabela de transição", () => {
  it("nasce pendente (R2.1)", () => {
    const c = new Contribuicao({
      idProjeto: 10,
      autor: colaborador,
      instrumento: "Baixo",
      notasExecucao: "",
      ficheiro: { chaveArmazenamento: "k", duracao: 1, formato: "MP3", tamanho: 1 },
    });
    expect(c.getEstado()).toBe(EstadoContribuicao.PENDENTE);
    expect(c.getId()).toBe(0);
    expect(c.getJustificacao()).toBeUndefined();
  });

  it("aprovar: Pendente → Aprovada", () => {
    const c = criar();
    c.aprovar();
    expect(c.getEstado()).toBe(EstadoContribuicao.APROVADA);
  });

  it("rejeitar: Pendente → Rejeitada, com justificação associada (R7)", () => {
    const c = criar();
    c.rejeitar("  Fora de tempo  ");
    expect(c.getEstado()).toBe(EstadoContribuicao.REJEITADA);
    expect(c.getJustificacao()).toBe("Fora de tempo");
  });

  it.each([EstadoContribuicao.APROVADA, EstadoContribuicao.REJEITADA])(
    "aprovar e rejeitar em %s → EstadoInvalidoErro, sem alterar o estado (R2.2)",
    (estado) => {
      const c = criar(estado, estado === EstadoContribuicao.REJEITADA ? "Fora de tom" : undefined);
      expect(() => c.aprovar()).toThrow(EstadoInvalidoErro);
      expect(() => c.rejeitar("Outra justificação")).toThrow(EstadoInvalidoErro);
      expect(c.getEstado()).toBe(estado);
      expect(c.getJustificacao()).toBe(estado === EstadoContribuicao.REJEITADA ? "Fora de tom" : undefined);
    },
  );

  it.each(["", "   ", "\n\t"])("rejeitar sem justificação (%p) → DadosInvalidosErro; mantém-se pendente (R7, RD8)", (j) => {
    const c = criar();
    expect(() => c.rejeitar(j)).toThrow(DadosInvalidosErro);
    expect(c.getEstado()).toBe(EstadoContribuicao.PENDENTE);
    expect(c.getJustificacao()).toBeUndefined();
  });

  it("expõe os dados do ficheiro e da submissão", () => {
    const c = criar();
    expect(c.getIdProjeto()).toBe(10);
    expect(c.getInstrumento()).toBe("Guitarra");
    expect(c.getNotasExecucao()).toBe("Take 1");
    expect(c.getChave()).toBe("projetos/10/a.wav");
    expect(c.getDuracao()).toBe(90);
    expect(c.getFormato()).toBe("WAV");
    expect(c.getTamanho()).toBe(4 * MB);
    expect(c.getAutor()).toBe(colaborador);
    expect(c.getDataSubmissao()).toBeInstanceOf(Date);
  });
});
