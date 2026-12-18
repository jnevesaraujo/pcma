import { FicheiroInvalidoErro } from "../../dominio/erros";
import { ValidadorFicheiro } from "../../dominio/servicos";
import { ficheiroValido, MB } from "../stubs/cenario";

/** Unidade: ValidadorFicheiro (R3). Caixa fechada com valores-limite. */
describe("ValidadorFicheiro (R3)", () => {
  const validador = new ValidadorFicheiro();

  it.each(["WAV", "MP3", "wav", "mp3"])("aceita o formato %s (R3.1)", (formato) => {
    expect(() => validador.validar(ficheiroValido({ formato }))).not.toThrow();
  });

  it.each(["OGG", "FLAC", "PDF", ""])("rejeita o formato %p (R3.1)", (formato) => {
    expect(() => validador.validar(ficheiroValido({ formato }))).toThrow(FicheiroInvalidoErro);
  });

  it("aceita exactamente 100 MB (R3.2)", () => {
    expect(() => validador.validar(ficheiroValido({ tamanhoBytes: 100 * MB }))).not.toThrow();
  });

  it("rejeita 100 MB + 1 byte (R3.2)", () => {
    expect(() => validador.validar(ficheiroValido({ tamanhoBytes: 100 * MB + 1 }))).toThrow(
      FicheiroInvalidoErro,
    );
  });

  it("indica o limite na mensagem de erro", () => {
    expect(() => validador.validar(ficheiroValido({ tamanhoBytes: 101 * MB }))).toThrow(/100 MB/);
  });

  it("admite parametrização de formatos e tamanho máximo", () => {
    const outro = new ValidadorFicheiro(new Set(["FLAC"]), 1 * MB);
    expect(() => outro.validar(ficheiroValido({ formato: "FLAC", tamanhoBytes: 1 * MB }))).not.toThrow();
    expect(() => outro.validar(ficheiroValido({ formato: "WAV", tamanhoBytes: 1 * MB }))).toThrow(
      FicheiroInvalidoErro,
    );
  });
});
