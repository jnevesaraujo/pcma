import { EstadoContribuicao } from "../../dominio/entidades";
import {
  ArmazenamentoIndisponivelErro,
  DadosInvalidosErro,
  EstadoInvalidoErro,
  FicheiroInvalidoErro,
  NaoEncontradoErro,
  PermissaoNegadaErro,
  RegistoFalhadoErro,
} from "../../dominio/erros";
import { ServicoContribuicoes, ValidadorFicheiro } from "../../dominio/servicos";
import { Cenario, ficheiroValido, ID_PROJETO, MB } from "../stubs/cenario";

function criarServico(c: Cenario): ServicoContribuicoes {
  return new ServicoContribuicoes(c.repoProjectos, c.repoContribuicoes, c.armazenamento, new ValidadorFicheiro());
}

/** Quantidade de ficheiros guardados: só a faixa guia, no início. */
const FICHEIROS_INICIAIS = 1;

/**
 * UC04 Submeter Contribuição (Diagrama 8, sequência 8.3.4, algoritmo 8.3.6).
 * Casos CT04.1 a CT04.7 da arquitectura de teste (8.5) e extras de permissão e dados.
 */
describe("UC04 Submeter Contribuição", () => {
  let c: Cenario;
  let servico: ServicoContribuicoes;
  const idColaborador = () => c.u.colaborador.getId();

  beforeEach(() => {
    c = new Cenario();
    servico = criarServico(c);
  });

  it("CT04.1: WAV de 10 MB, colaborador, projecto em colaboração → contribuição pendente registada; ficheiro guardado", async () => {
    const dto = await servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "Take 1", idColaborador());

    expect(dto.estado).toBe(EstadoContribuicao.PENDENTE); // R2.1
    expect(dto.id).toBeGreaterThan(0);
    expect(dto.idAutor).toBe(idColaborador());
    expect(dto.instrumento).toBe("Guitarra");

    const registadas = c.bd.contribuicoesDoProjeto(ID_PROJETO);
    expect(registadas).toHaveLength(1);
    expect(registadas[0]!.getId()).toBe(dto.id);
    expect(registadas[0]!.getEstado()).toBe(EstadoContribuicao.PENDENTE);

    const chave = registadas[0]!.getChave();
    expect(c.armazenamento.ficheiros.get(chave)!.toString()).toBe("audio-da-guitarra");
    expect(chave).toMatch(/^projetos\/10\/.+\.wav$/);
  });

  it("CT04.2: ficheiro de 100 MB + 1 byte → FicheiroInvalidoErro; nada guardado nem registado (R3.2)", async () => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido({ tamanhoBytes: 100 * MB + 1 }), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(FicheiroInvalidoErro);

    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
  });

  it("CT04.3: formato não admitido → FicheiroInvalidoErro (R3.1)", async () => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido({ formato: "OGG" }), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(FicheiroInvalidoErro);

    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
  });

  it("CT04.4: projecto concluído → EstadoInvalidoErro (R4, RD6)", async () => {
    await c.concluirProjeto();
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(EstadoInvalidoErro);

    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
  });

  it("CT04.5: o armazenamento falha → ArmazenamentoIndisponivelErro; nada registado (R12)", async () => {
    c.armazenamento.falhaGuardar.provocar();
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(ArmazenamentoIndisponivelErro);

    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
  });

  it("CT04.6: o registo falha → RegistoFalhadoErro; ficheiro removido (compensação, R12)", async () => {
    c.repoContribuicoes.falha.provocar();
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(RegistoFalhadoErro);

    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
    expect(c.armazenamento.removidas).toHaveLength(1);
    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS); // sem ficheiro órfão
    expect(c.armazenamento.ficheiros.has(c.armazenamento.removidas[0]!)).toBe(false);
  });

  it("CT04.6 (variante): qualquer falha do repositório dispara a compensação e preserva a causa", async () => {
    const causa = new Error("ligação perdida");
    c.repoContribuicoes.falha.provocar(causa);
    const erro = await servico
      .submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador())
      .catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(RegistoFalhadoErro);
    expect((erro as RegistoFalhadoErro).cause).toBe(causa);
    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
  });

  it("CT04.6 (variante): se a remoção compensatória também falhar, prevalece o RegistoFalhadoErro", async () => {
    c.repoContribuicoes.falha.provocar();
    c.armazenamento.falhaRemover.provocar();
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(RegistoFalhadoErro);
  });

  it("CT04.7: ouvinte → PermissaoNegadaErro (R5.1)", async () => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", c.u.ouvinte.getId()),
    ).rejects.toBeInstanceOf(PermissaoNegadaErro);

    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)).toHaveLength(0);
  });

  it("quem não é membro → PermissaoNegadaErro (R5)", async () => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", c.u.estranho.getId()),
    ).rejects.toBeInstanceOf(PermissaoNegadaErro);
  });

  it("o criador pode submeter e a contribuição segue o mesmo processo (R5.3, R6)", async () => {
    const dto = await servico.submeter(ID_PROJETO, ficheiroValido(), "Voz", "", c.u.criador.getId());
    expect(dto.estado).toBe(EstadoContribuicao.PENDENTE);
    expect(dto.nomeAutor).toBe(c.u.criador.getNome());
  });

  it("a permissão precede o estado (8.3.4): ouvinte num projecto concluído → PermissaoNegadaErro", async () => {
    await c.concluirProjeto();
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", c.u.ouvinte.getId()),
    ).rejects.toBeInstanceOf(PermissaoNegadaErro);
  });

  it("projecto inexistente → NaoEncontradoErro", async () => {
    await expect(
      servico.submeter(999, ficheiroValido(), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(NaoEncontradoErro);
  });

  it.each(["", "   "])("instrumento em falta (%p) → DadosInvalidosErro; nada guardado", async (instrumento) => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido(), instrumento, "", idColaborador()),
    ).rejects.toBeInstanceOf(DadosInvalidosErro);
    expect(c.armazenamento.ficheiros.size).toBe(FICHEIROS_INICIAIS);
  });

  it("cenário alternativo 1: após um ficheiro inválido, nova submissão com outro ficheiro é aceite", async () => {
    await expect(
      servico.submeter(ID_PROJETO, ficheiroValido({ formato: "OGG" }), "Guitarra", "", idColaborador()),
    ).rejects.toBeInstanceOf(FicheiroInvalidoErro);

    const dto = await servico.submeter(ID_PROJETO, ficheiroValido({ formato: "mp3" }), "Guitarra", "", idColaborador());
    expect(dto.estado).toBe(EstadoContribuicao.PENDENTE);
    expect(c.bd.contribuicoesDoProjeto(ID_PROJETO)[0]!.getFormato()).toBe("MP3");
  });

  it("duas submissões do mesmo colaborador originam contribuições e chaves distintas", async () => {
    const a = await servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador());
    const b = await servico.submeter(ID_PROJETO, ficheiroValido(), "Guitarra", "", idColaborador());
    expect(a.id).not.toBe(b.id);
    const chaves = c.bd.contribuicoesDoProjeto(ID_PROJETO).map((x) => x.getChave());
    expect(new Set(chaves).size).toBe(2);
  });
});
