import type { Notificacao } from "../../dominio/entidades";
import type { ICanalNotificacao } from "../../dominio/servicos";
import { FalhaProgramavel } from "./FalhaProgramavel";

/** Stub de canal (8.5.1): regista os envios para verificar a notificação (R15). */
export class CanalNotificacaoMemoria implements ICanalNotificacao {
  readonly enviadas: Notificacao[] = [];
  readonly falha = new FalhaProgramavel(() => new Error("Canal indisponível."));

  async enviar(notificacao: Notificacao): Promise<void> {
    this.falha.verificar();
    this.enviadas.push(notificacao);
  }
}
