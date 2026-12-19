/**
 * Cliente Bootstrap 5 ligado à API REST em TypeScript (src/servidor.ts).
 * Toda a lógica de negócio, validação e persistência reside nos serviços
 * do domínio em Node.js. O utilizador é escolhido no selector, simulando
 * uma sessão iniciada (autenticação fora do âmbito, R16).
 */
(() => {
  const estado = {
    idUtilizador: 1,
    idProjetoSelecionado: null,
    idContribuicaoARejeitar: null,
    projetos: [],
  };

  const $ = (id) => document.getElementById(id);
  const ui = {
    areaMensagens: $("areaMensagens"),
    selectUtilizador: $("selectUtilizador"),
    listaProjetos: $("listaProjetos"),
    detalheProjeto: $("detalheProjeto"),
    projTitulo: $("projTitulo"),
    projEstado: $("projEstado"),
    projPapel: $("projPapel"),
    btnConcluirProjeto: $("btnConcluirProjeto"),
    avisoConcluido: $("avisoConcluido"),
    formSubmissao: $("formSubmissao"),
    inputFicheiro: $("inputFicheiro"),
    inputInstrumento: $("inputInstrumento"),
    inputNotas: $("inputNotas"),
    btnSubmeter: $("btnSubmeter"),
    btnCancelarSubmissao: $("btnCancelarSubmissao"),
    btnAtualizarPendentes: $("btnAtualizarPendentes"),
    tabelaPendentes: $("tabelaPendentes"),
    painelPreEscuta: $("painelPreEscuta"),
    listaStreams: $("listaStreams"),
    textoConfirmacao: $("textoConfirmacao"),
    btnConfirmarConclusao: $("btnConfirmarConclusao"),
    btnCancelarConclusao: $("btnCancelarConclusao"),
    inputJustificacao: $("inputJustificacao"),
    erroRejeicao: $("erroRejeicao"),
    btnConfirmarRejeicao: $("btnConfirmarRejeicao"),
    btnCancelarRejeicao: $("btnCancelarRejeicao"),
    btnNotificacoes: $("btnNotificacoes"),
    badgeNotificacoes: $("badgeNotificacoes"),
    listaNotificacoes: $("listaNotificacoes"),
  };

  const modalConclusao = new bootstrap.Modal($("modalConfirmarConclusao"));
  const modalRejeitar = new bootstrap.Modal($("modalRejeitar"));

  // Criação de elementos sem innerHTML: o conteúdo vindo do servidor nunca é interpretado como HTML
  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function linhaMensagem(tabela, texto, classe) {
    tabela.replaceChildren();
    const tr = el("tr");
    const td = el("td", `text-center ${classe}`, texto);
    td.colSpan = 6;
    tr.appendChild(td);
    tabela.appendChild(tr);
  }

  function mostrarAlerta(msg, tipo) {
    const alerta = el("div", `alert alert-${tipo} alert-dismissible fade show`);
    alerta.setAttribute("role", "alert");
    alerta.append(msg);
    const fechar = el("button", "btn-close");
    fechar.type = "button";
    fechar.setAttribute("data-bs-dismiss", "alert");
    alerta.appendChild(fechar);
    ui.areaMensagens.replaceChildren(alerta);
  }

  const mostrarEstado = (msg) => mostrarAlerta(msg, "success");
  const mostrarErro = (msg) => mostrarAlerta(msg, "danger");

  async function api(url, opcoes = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...opcoes,
    });
    let dados = {};
    try {
      dados = await res.json();
    } catch {
      // resposta sem corpo JSON
    }
    if (!res.ok) {
      throw new Error(dados.erro || "Erro na comunicação com o servidor.");
    }
    return dados;
  }

  const concluido = (p) => p && p.estado === "CONCLUIDO";
  const textoEstado = (p) => (concluido(p) ? "concluído" : "em colaboração");

  function projetoAtual() {
    return estado.projetos.find((p) => p.id === estado.idProjetoSelecionado);
  }

  function renderizarProjetos() {
    ui.listaProjetos.replaceChildren();
    if (!estado.projetos.length) {
      ui.listaProjetos.appendChild(el("div", "list-group-item text-muted small", "Sem projectos associados."));
      return;
    }
    for (const p of estado.projetos) {
      const btn = el(
        "button",
        `list-group-item list-group-item-action d-flex justify-content-between align-items-center ${p.id === estado.idProjetoSelecionado ? "active" : ""}`,
      );
      btn.type = "button";
      btn.append(el("span", "", p.titulo), el("span", "badge bg-secondary", textoEstado(p)));
      btn.onclick = () => {
        estado.idProjetoSelecionado = p.id;
        renderizarProjetos();
        renderizarDetalheProjeto(p);
        void carregarPendentes();
      };
      ui.listaProjetos.appendChild(btn);
    }
  }

  function renderizarDetalheProjeto(p) {
    if (!p) {
      ui.detalheProjeto.classList.add("d-none");
      actualizarSubmissao(null);
      return;
    }
    ui.detalheProjeto.classList.remove("d-none");
    ui.projTitulo.textContent = p.titulo;
    ui.projEstado.textContent = textoEstado(p);
    ui.projEstado.className = `badge ${concluido(p) ? "bg-secondary" : "bg-success"}`;
    ui.projPapel.textContent = p.papel ? p.papel.toLowerCase() : "—";
    ui.btnConcluirProjeto.classList.toggle("d-none", !(p.papel === "CRIADOR" && !concluido(p)));
    ui.avisoConcluido.classList.toggle("d-none", !concluido(p));
    actualizarSubmissao(p);
  }

  // R4: um projecto concluído não aceita contribuições
  function actualizarSubmissao(p) {
    const bloqueado = !!concluido(p);
    for (const campo of [ui.inputFicheiro, ui.inputInstrumento, ui.inputNotas, ui.btnSubmeter]) {
      campo.disabled = bloqueado;
    }
  }

  async function carregarProjetos() {
    try {
      const projetos = await api(`/api/projetos?idUtilizador=${estado.idUtilizador}`);
      estado.projetos = projetos;
      if (!projetos.some((p) => p.id === estado.idProjetoSelecionado)) {
        estado.idProjetoSelecionado = projetos.length ? projetos[0].id : null;
      }
      renderizarProjetos();
      renderizarDetalheProjeto(projetoAtual());
    } catch (erro) {
      mostrarErro(erro.message);
    }
  }

  async function carregarPendentes() {
    ui.painelPreEscuta.classList.add("d-none");
    const p = projetoAtual();
    if (!p) {
      linhaMensagem(ui.tabelaPendentes, "Seleccione um projecto.", "text-muted");
      return;
    }
    try {
      const pendentes = await api(`/api/projetos/${p.id}/pendentes?idActor=${estado.idUtilizador}`);
      if (!pendentes.length) {
        linhaMensagem(ui.tabelaPendentes, "Sem contribuições pendentes.", "text-muted");
        return;
      }
      ui.tabelaPendentes.replaceChildren();
      for (const c of pendentes) {
        const tr = el("tr");
        tr.append(
          el("td", "", String(c.id)),
          el("td", "", c.nomeAutor),
          el("td", "", c.instrumento),
          el("td", "", String(c.duracao)),
          el("td", "", c.notasExecucao || "—"),
        );
        const acoes = el("td", "text-end text-nowrap");
        for (const [acao, classe, texto] of [
          ["preouvir", "btn-outline-secondary me-1", "Pré-ouvir"],
          ["aprovar", "btn-success me-1", "Aprovar"],
          ["rejeitar", "btn-danger", "Rejeitar"],
        ]) {
          const b = el("button", `btn btn-sm ${classe}`, texto);
          b.dataset.acao = acao;
          b.dataset.id = String(c.id);
          acoes.appendChild(b);
        }
        tr.appendChild(acoes);
        ui.tabelaPendentes.appendChild(tr);
      }
    } catch (erro) {
      // Ex.: PermissaoNegadaErro (R5) para quem não é criador do projecto
      linhaMensagem(ui.tabelaPendentes, erro.message, "text-danger");
    }
  }

  function formatarDataHora(valor) {
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return "";
    const dois = (n) => String(n).padStart(2, "0");
    return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
  }

  async function carregarNotificacoes() {
    try {
      const lista = await api(`/api/notificacoes?idUtilizador=${estado.idUtilizador}`);
      const naoLidas = lista.filter((n) => !n.lida).length;
      ui.badgeNotificacoes.textContent = naoLidas;
      ui.badgeNotificacoes.classList.toggle("d-none", naoLidas === 0);
      ui.listaNotificacoes.replaceChildren();
      if (!lista.length) {
        ui.listaNotificacoes.appendChild(el("li", "list-group-item text-muted small", "Sem notificações."));
        return;
      }
      for (const n of lista) {
        const li = el("li", "list-group-item small");
        li.append(el("div", "text-muted", formatarDataHora(n.dataHora)), el("div", "", n.mensagem));
        ui.listaNotificacoes.appendChild(li);
      }
    } catch (erro) {
      mostrarErro(erro.message);
    }
  }

  function lerFicheiroBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const resultado = String(reader.result || "");
        resolve(resultado.includes(",") ? resultado.split(",")[1] : resultado);
      };
      reader.onerror = () => reject(new Error("Não foi possível ler o ficheiro."));
      reader.readAsDataURL(file);
    });
  }

  // Duração real do áudio. Tenta, por ordem: elemento <audio>, cabeçalho WAV e descodificação Web Audio.
  function duracaoPorElementoAudio(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const audio = new Audio();
      const terminar = () => {
        clearTimeout(limite);
        audio.removeAttribute("src");
        URL.revokeObjectURL(url);
      };
      const limite = setTimeout(() => {
        terminar();
        reject(new Error("tempo excedido"));
      }, 8000);
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const d = audio.duration;
        terminar();
        Number.isFinite(d) && d > 0 ? resolve(d) : reject(new Error("duração inválida"));
      };
      audio.onerror = () => {
        terminar();
        reject(new Error("formato não suportado"));
      };
      audio.src = url;
      audio.load();
    });
  }

  async function duracaoPorCabecalhoWav(file) {
    const v = new DataView(await file.slice(0, 1024 * 1024).arrayBuffer());
    const txt = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
    if (v.byteLength < 12 || txt(0) !== "RIFF" || txt(8) !== "WAVE") throw new Error("não é WAV");
    let byteRate = 0;
    let pos = 12;
    while (pos + 8 <= v.byteLength) {
      const id = txt(pos);
      const tam = v.getUint32(pos + 4, true);
      if (id === "fmt ") {
        byteRate = v.getUint32(pos + 16, true);
      } else if (id === "data") {
        const disponivel = file.size - (pos + 8);
        const bytes = tam === 0 || tam > disponivel ? disponivel : tam;
        if (!byteRate) throw new Error("cabeçalho WAV incompleto");
        return bytes / byteRate;
      }
      pos += 8 + tam + (tam % 2);
    }
    throw new Error("cabeçalho WAV incompleto");
  }

  async function duracaoPorWebAudio(file) {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) throw new Error("Web Audio indisponível");
    const ctx = new Contexto();
    try {
      const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
      return buffer.duration;
    } finally {
      void ctx.close();
    }
  }

  async function lerDuracao(file) {
    for (const metodo of [duracaoPorElementoAudio, duracaoPorCabecalhoWav, duracaoPorWebAudio]) {
      try {
        const d = await metodo(file);
        if (Number.isFinite(d) && d > 0) return Math.max(1, Math.round(d));
      } catch {
        // tenta o método seguinte
      }
    }
    throw new Error("Não foi possível ler a duração do ficheiro de áudio.");
  }

  async function actualizarTudo() {
    await carregarProjetos();
    await carregarPendentes();
    await carregarNotificacoes();
  }

  // Eventos
  ui.selectUtilizador.addEventListener("change", async () => {
    estado.idUtilizador = Number(ui.selectUtilizador.value);
    ui.areaMensagens.replaceChildren();
    await actualizarTudo();
  });

  ui.btnNotificacoes.addEventListener("click", carregarNotificacoes);

  ui.btnConcluirProjeto.addEventListener("click", () => {
    ui.textoConfirmacao.textContent = "Pretende concluir o projecto? As contribuições pendentes serão rejeitadas.";
    modalConclusao.show();
  });

  ui.btnConfirmarConclusao.addEventListener("click", async () => {
    const p = projetoAtual();
    if (!p) return;
    try {
      const res = await api(`/api/projetos/${p.id}/concluir`, {
        method: "POST",
        body: JSON.stringify({ idActor: estado.idUtilizador }),
      });
      await actualizarTudo();
      mostrarEstado(res.mensagem);
    } catch (erro) {
      mostrarErro(erro.message);
    }
  });

  ui.btnCancelarConclusao.addEventListener("click", () => {
    mostrarEstado("Conclusão cancelada. O projecto mantém-se em colaboração.");
  });

  ui.formSubmissao.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = projetoAtual();
    if (!p) {
      mostrarErro("Seleccione um projecto antes de submeter uma contribuição.");
      return;
    }
    const file = ui.inputFicheiro.files[0];
    if (!file) {
      mostrarErro("Seleccione um ficheiro de áudio.");
      return;
    }
    const ext = file.name.includes(".") ? file.name.split(".").pop().toUpperCase() : "";
    try {
      const [dadosBase64, duracao] = await Promise.all([lerFicheiroBase64(file), lerDuracao(file)]);
      await api(`/api/projetos/${p.id}/contribuicoes`, {
        method: "POST",
        body: JSON.stringify({
          nome: file.name,
          formato: ext,
          duracao,
          dadosBase64,
          instrumento: ui.inputInstrumento.value.trim(),
          notasExecucao: ui.inputNotas.value.trim(),
          idAutor: estado.idUtilizador,
        }),
      });
      ui.formSubmissao.reset();
      mostrarEstado("Contribuição submetida. Fica pendente de avaliação.");
      await carregarPendentes();
    } catch (erro) {
      mostrarErro(erro.message);
    }
  });

  ui.btnCancelarSubmissao.addEventListener("click", () => {
    ui.formSubmissao.reset();
    mostrarEstado("Submissão cancelada.");
  });

  ui.btnAtualizarPendentes.addEventListener("click", carregarPendentes);

  ui.tabelaPendentes.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-acao]");
    if (!btn) return;
    const id = Number(btn.dataset.id);

    try {
      if (btn.dataset.acao === "preouvir") {
        const res = await api(`/api/contribuicoes/${id}/pre-ouvir?idActor=${estado.idUtilizador}`);
        ui.listaStreams.replaceChildren(...res.ordem.map((item, i) => el("div", "", `${i + 1}. ${item}`)));
        ui.painelPreEscuta.classList.remove("d-none");
      } else if (btn.dataset.acao === "aprovar") {
        const res = await api(`/api/contribuicoes/${id}/aprovar`, {
          method: "POST",
          body: JSON.stringify({ idActor: estado.idUtilizador }),
        });
        await carregarPendentes();
        await carregarNotificacoes();
        mostrarEstado(res.mensagem);
      } else if (btn.dataset.acao === "rejeitar") {
        estado.idContribuicaoARejeitar = id;
        ui.inputJustificacao.value = "";
        ui.erroRejeicao.classList.add("d-none");
        modalRejeitar.show();
      }
    } catch (erro) {
      mostrarErro(erro.message);
    }
  });

  ui.btnConfirmarRejeicao.addEventListener("click", async () => {
    try {
      const res = await api(`/api/contribuicoes/${estado.idContribuicaoARejeitar}/rejeitar`, {
        method: "POST",
        body: JSON.stringify({
          idActor: estado.idUtilizador,
          justificacao: ui.inputJustificacao.value.trim(),
        }),
      });
      modalRejeitar.hide();
      await carregarPendentes();
      await carregarNotificacoes();
      mostrarEstado(res.mensagem);
    } catch (erro) {
      // R7: o erro aparece dentro do modal, que se mantém aberto
      ui.erroRejeicao.textContent = erro.message;
      ui.erroRejeicao.classList.remove("d-none");
    }
  });

  ui.btnCancelarRejeicao.addEventListener("click", () => {
    mostrarEstado("Avaliação cancelada. A contribuição mantém-se pendente.");
  });

  void actualizarTudo();
})();