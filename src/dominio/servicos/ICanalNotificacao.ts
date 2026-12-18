import type { Notificacao } from "../entidades";

/** Canal de envio externo à plataforma (R15.1, email). Implementado por CanalEmail (Adapter). */
export interface ICanalNotificacao {
  enviar(notificacao: Notificacao): Promise<void>;
}
