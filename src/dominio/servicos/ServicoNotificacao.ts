import type { IRepositorioNotificacoes } from "../../dados";
import { Contribuicao, EstadoContribuicao, Notificacao } from "../entidades";
import { EstadoInvalidoErro } from "../erros";
import type { ICanalNotificacao } from "./ICanalNotificacao";
import type { EventoAvaliacao, IObservadorAvaliacao } from "./IServicoAvaliacao";

/** Limite da coluna notificacao.mensagem (8.3.7). */
const TAMANHO_MAXIMO_MENSAGEM = 255;

/** Mecanismo de Notificação (7.1.4): realiza o UC07 como observador da avaliação (RD13). */
export class ServicoNotificacao implements IObservadorAvaliacao {
  constructor(
    private readonly repositorio: IRepositorioNotificacoes,
    private readonly canal: ICanalNotificacao,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async contribuicaoAvaliada(ev: EventoAvaliacao): Promise<void> {
    const contribuicao = ev.contribuicao;
    const notificacao = new Notificacao({
      destinatario: contribuicao.getAutor(),
      contribuicao,
      mensagem: this.compor(contribuicao),
      dataHora: this.agora(),
    });

    // Notificação dentro da plataforma (R15): a sua falha propaga-se.
    const id = await this.repositorio.inserir(notificacao);
    notificacao.atribuirId(id);

    // Envio por email (R15.1, opcional): a sua falha não afecta a notificação registada.
    try {
      await this.canal.enviar(notificacao);
    } catch {
      // a notificação continua disponível na plataforma
    }
  }

  private compor(c: Contribuicao): string {
    const instrumento = c.getInstrumento();
    switch (c.getEstado()) {
      case EstadoContribuicao.APROVADA:
        return `A sua contribuição (${instrumento}) foi aprovada.`;
      case EstadoContribuicao.REJEITADA:
        return truncar(
          `A sua contribuição (${instrumento}) foi rejeitada. Justificação: ${c.getJustificacao()}`,
          TAMANHO_MAXIMO_MENSAGEM,
        );
      default:
        throw new EstadoInvalidoErro("A contribuição ainda não foi avaliada.");
    }
  }
}

function truncar(texto: string, maximo: number): string {
  return texto.length <= maximo ? texto : `${texto.slice(0, maximo - 1)}…`;
}
