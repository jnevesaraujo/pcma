import express, { NextFunction, Request, Response } from "express";
import path from "path";
import { ComposicaoAplicacao } from "./config/composicao";
import { ErroDominio } from "./dominio/erros";
import { EstadoContribuicao } from "./dominio/entidades";
import { Cenario } from "./teste/stubs/cenario";

const app = express();
const PORTA = Number(process.env.PORT ?? 3000);

// Nota: os identificadores de utilizador (idUtilizador, idActor, idAutor) são enviados pelo cliente
// e aceites tal como chegam; a autenticação (R16) está fora do âmbito desta iteração.
// O limite cobre 100 MB em base64 (~133 MB) mais os restantes campos.
app.use(express.json({ limit: "140mb" }));
app.use(express.static(path.join(__dirname, "../public")));

// Composição da aplicação com os stubs em memória existentes
const cenario = new Cenario();
const composicao = new ComposicaoAplicacao(cenario.infra);
composicao.configurar();

// Semear uma contribuição pendente inicial para facilitar a demonstração do UC03
void cenario.semear(EstadoContribuicao.PENDENTE, cenario.u.colaborador, "Guitarra");

function tratarErro(res: Response, erro: unknown): void {
  if (erro instanceof ErroDominio) {
    res.status(400).json({ erro: erro.mensagem });
    return;
  }
  res.status(500).json({ erro: "Erro interno do servidor." });
}

// Listar projectos do utilizador (Seleccionar Projecto)
app.get("/api/projetos", async (req: Request, res: Response) => {
  try {
    const idUtilizador = Number(req.query.idUtilizador);
    const projetos = await composicao.servicos.projectos.listar(idUtilizador);
    res.json(projetos);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Seleccionar projecto específico
app.get("/api/projetos/:id", async (req: Request, res: Response) => {
  try {
    const idProjeto = Number(req.params.id);
    const idUtilizador = Number(req.query.idUtilizador);
    const projeto = await composicao.servicos.projectos.seleccionar(idProjeto, idUtilizador);
    res.json(projeto);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Concluir projecto (UC08)
app.post("/api/projetos/:id/concluir", async (req: Request, res: Response) => {
  try {
    const idProjeto = Number(req.params.id);
    const idActor = Number(req.body.idActor);
    await composicao.servicos.projectos.concluir(idProjeto, idActor);
    res.json({ mensagem: "Projecto concluído." });
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Submeter contribuição (UC04)
app.post("/api/projetos/:id/contribuicoes", async (req: Request, res: Response) => {
  try {
    const idProjeto = Number(req.params.id);
    const { nome, formato, duracao, dadosBase64, instrumento, notasExecucao, idAutor } = req.body;
    const dados = dadosBase64 ? Buffer.from(String(dadosBase64), "base64") : Buffer.alloc(0);

    const contribuicao = await composicao.servicos.contribuicoes.submeter(
      idProjeto,
      {
        nome: String(nome ?? ""),
        formato: String(formato ?? ""),
        // O tamanho é o dos dados recebidos, não o declarado pelo cliente (R3)
        tamanhoBytes: dados.length,
        duracao: Number(duracao ?? 0),
        dados,
      },
      String(instrumento ?? ""),
      String(notasExecucao ?? ""),
      Number(idAutor),
    );
    res.status(201).json(contribuicao);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Listar contribuições pendentes (UC03)
app.get("/api/projetos/:id/pendentes", async (req: Request, res: Response) => {
  try {
    const idProjeto = Number(req.params.id);
    const idActor = Number(req.query.idActor);
    const pendentes = await composicao.servicos.avaliacao.listarPendentes(idProjeto, idActor);
    res.json(pendentes);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Pré-ouvir streams (UC03)
app.get("/api/contribuicoes/:id/pre-ouvir", async (req: Request, res: Response) => {
  try {
    const idContribuicao = Number(req.params.id);
    const idActor = Number(req.query.idActor);
    const streams = await composicao.servicos.avaliacao.preOuvir(idContribuicao, idActor);

    // Devolve o número de streams e a ordem esperada (faixa guia + aprovadas + pendente)
    const ordem = streams.map((_, indice) => {
      if (indice === 0) return "Faixa guia";
      if (indice === streams.length - 1) return "Contribuição pendente";
      return `Contribuição aprovada #${indice}`;
    });
    res.json({ totalStreams: streams.length, ordem });
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Aprovar contribuição (UC03)
app.post("/api/contribuicoes/:id/aprovar", async (req: Request, res: Response) => {
  try {
    const idContribuicao = Number(req.params.id);
    const idActor = Number(req.body.idActor);
    await composicao.servicos.avaliacao.aprovar(idContribuicao, idActor);
    res.json({ mensagem: "Contribuição aprovada." });
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Rejeitar contribuição (UC03)
app.post("/api/contribuicoes/:id/rejeitar", async (req: Request, res: Response) => {
  try {
    const idContribuicao = Number(req.params.id);
    const { idActor, justificacao } = req.body;
    await composicao.servicos.avaliacao.rejeitar(idContribuicao, Number(idActor), String(justificacao ?? ""));
    res.json({ mensagem: "Contribuição rejeitada." });
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Listar notificações do utilizador (UC07)
app.get("/api/notificacoes", async (req: Request, res: Response) => {
  try {
    const idUtilizador = Number(req.query.idUtilizador);
    const notificacoes = await cenario.repoNotificacoes.listarPorDestinatario(idUtilizador);
    res.json(
      notificacoes.map((n) => ({
        id: n.getId(),
        mensagem: n.getMensagem(),
        dataHora: n.getDataHora(),
        lida: n.isLida(),
      })),
    );
  } catch (erro) {
    tratarErro(res, erro);
  }
});

// Erros do processamento do pedido (corpo demasiado grande, JSON inválido) devolvidos em JSON
app.use((erro: { type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (erro?.type === "entity.too.large") {
    res.status(413).json({ erro: "O ficheiro excede o tamanho máximo permitido (100 MB)." });
    return;
  }
  if (erro?.type === "entity.parse.failed") {
    res.status(400).json({ erro: "Pedido inválido." });
    return;
  }
  next(erro);
});

app.listen(PORTA, () => {
  console.log(`Servidor disponível em http://localhost:${PORTA}`);
});
