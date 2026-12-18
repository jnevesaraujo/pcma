/**
 * Cliente Bootstrap 5 ligado à API REST em TypeScript (src/servidor.ts).
 * Toda a lógica de negócio, validação e persistência reside nos serviços
 * do domínio em Node.js.
 */
(() => {
  const estado = {
    idUtilizador: 1,
    idProjetoSelecionado: null,
    idContribuicaoARejeitar: null,
    projetos: [],
  };

  const ui = {
    areaMensagens: document.getElementById("areaMensagens"),
    selectUtilizador: document.getElementById("selectUtilizador"),
    listaProjetos: document.getElementById("listaProjetos"),
    detalheProjeto: document.getElementById("detalheProjeto"),
    projTitulo: document.getElementById("projTitulo"),
    projEstado: document.getElementById("projEstado"),
    projPapel: document.getElementById("projPapel"),
    btnConcluirProjeto: document.getElementById("btnConcluirProjeto"),
    formSubmissao: document.getElementById("formSubmissao"),
    inputFicheiro: document.getElementById("inputFicheiro"),
    inputInstrumento: document.getElementById("inputInstrumento"),
    inputNotas: document.getElementById("inputNotas"),
    btnCancelarSubmissao: document.getElementById("btnCancelarSubmissao"),
    btnAtualizarPendentes: document.getElementById("btnAtualizarPendentes"),
    tabelaPendentes: document.getElementById("tabelaPendentes"),
    painelPreEscuta: document.getElementById("painelPreEscuta"),
    listaStreams: document.getElementById("listaStreams"),
    textoConfirmacao: document.getElementById("textoConfirmacao"),
    btnConfirmarConclusao: document.getElementById("btnConfirmarConclusao"),
    btnCancelarConclusao: document.getElementById("btnCancelarConclusao"),
    inputJustificacao: document.getElementById("inputJustificacao"),
    btnConfirmarRejeicao: document.getElementById("btnConfirmarRejeicao"),
    badgeNotificacoes: document.getElementById("badgeNotificacoes"),
    listaNotificacoes: document.getElementById("listaNotificacoes"),
  };

  const modalConclusao = new bootstrap.Modal(document.getElementById("modalConfirmarConclusao"));
  const modalRejeitar = new bootstrap.Modal(document.getElementById("modalRejeitar"));

  function mostrarEstado(msg) {
    ui.areaMensagens.innerHTML = `<div class="alert alert-success alert-dismissible fade show" role="alert">${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
  }

  function mostrarErro(msg) {
    ui.areaMensagens.innerHTML = `<div class="alert alert-danger alert-dismissible fade show" role="alert">${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
  }

  async function api(url, opcoes = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...opcoes,
    });
    const dados = await res.json();
    if (!res.ok) {
      throw new Error(dados.erro || "Erro na comunicação com o servidor.");
    }
    return dados;
  }

  function projetoAtual() {
    return estado.projetos.find((p) => p.id === estado.idProjetoSelecionado);
  }

  function renderizarProjetos() {
    ui.listaProjetos.innerHTML = "";
    if (!estado.projetos.length) {
      ui.listaProjetos.innerHTML = `<div class="list-group-item text-muted small">Sem projetos associados.</div>`;
      return;
    }
    for (const p of estado.projetos) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `list-group-item list-group-item-action d-flex justify-content-between align-items-center ${p.id === estado.idProjetoSelecionado ? "active" : ""}`;
      btn.innerHTML = `<span>${p.titulo}</span><span class="badge bg-secondary">${p.estado === "CONCLUIDO" ? "concluído" : "em colaboração"}</span>`;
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
      return;
    }
    ui.detalheProjeto.classList.remove("d-none");
    ui.projTitulo.textContent = p.titulo;
    ui.projEstado.textContent = p.estado === "CONCLUIDO" ? "concluído" : "em colaboração";
    ui.projEstado.className = `badge ${p.estado === "CONCLUIDO" ? "bg-secondary" : "bg-success"}`;
    ui.projPapel.textContent = p.papel ? p.papel.toLowerCase() : "—";
    ui.btnConcluirProjeto.classList.toggle("d-none", !(p.papel === "CRIADOR" && p.estado === "EM_COLABORACAO"));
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
      ui.tabelaPendentes.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Selecione um projeto.</td></tr>`;
      return;
    }
    try {
      const pendentes = await api(`/api/projetos/${p.id}/pendentes?idActor=${estado.idUtilizador}`);
      ui.tabelaPendentes.innerHTML = "";
      if (!pendentes.length) {
        ui.tabelaPendentes.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Sem contribuições pendentes.</td></tr>`;
        return;
      }
      for (const c of pendentes) {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${c.id}</td>
          <td>${c.nomeAutor}</td>
          <td>${c.instrumento}</td>
          <td>${c.duracao}</td>
          <td>${c.notasExecucao || "—"}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-secondary me-1" data-acao="preouvir" data-id="${c.id}">Pré-ouvir</button>
            <button class="btn btn-sm btn-success me-1" data-acao="aprovar" data-id="${c.id}">Aprovar</button>
            <button class="btn btn-sm btn-danger" data-acao="rejeitar" data-id="${c.id}">Rejeitar</button>
          </td>`;
        ui.tabelaPendentes.appendChild(tr);
      }
    } catch (erro) {
      ui.tabelaPendentes.innerHTML = `<tr><td colspan="6" class="text-center text-danger">${erro.message}</td></tr>`;
    }
  }

  async function carregarNotificacoes() {
    try {
      const lista = await api(`/api/notificacoes?idUtilizador=${estado.idUtilizador}`);
      const naoLidas = lista.filter((n) => !n.lida).length;
      ui.badgeNotificacoes.textContent = naoLidas;
      ui.badgeNotificacoes.classList.toggle("d-none", naoLidas === 0);
      ui.listaNotificacoes.innerHTML = lista.length
        ? lista.map((n) => `<li class="list-group-item small">${n.mensagem}</li>`).join("")
        : `<li class="list-group-item text-muted small">Sem notificações.</li>`;
    } catch (erro) {
      mostrarErro(erro.message);
    }
  }

  function lerFicheiroBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const resultado = String(reader.result || "");
        const base64 = resultado.includes(",") ? resultado.split(",")[1] : resultado;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error("Não foi possível ler o ficheiro."));
      reader.readAsDataURL(file);
    });
  }

  // Eventos
  ui.selectUtilizador.addEventListener("change", async () => {
    estado.idUtilizador = Number(ui.selectUtilizador.value);
    ui.areaMensagens.innerHTML = "";
    await carregarProjetos();
    await carregarPendentes();
    await carregarNotificacoes();
  });

  ui.btnConcluirProjeto.addEventListener("click", () => {
    ui.textoConfirmacao.textContent = "Pretende concluir o projeto? As contribuições pendentes serão rejeitadas.";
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
      await carregarProjetos();
      await carregarPendentes();
      mostrarEstado(res.mensagem);
    } catch (erro) {
      mostrarErro(erro.message);
    }
  });

  ui.btnCancelarConclusao.addEventListener("click", () => {
    mostrarEstado("Conclusão cancelada. O projeto mantém-se em colaboração.");
  });

  ui.formSubmissao.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = projetoAtual();
    if (!p) {
      mostrarErro("Selecione um projeto antes de submeter uma contribuição.");
      return;
    }
    const file = ui.inputFicheiro.files[0];
    if (!file) {
      mostrarErro("Selecione um ficheiro de áudio.");
      return;
    }
    const ext = file.name.includes(".") ? file.name.split(".").pop().toUpperCase() : "";
    try {
      const dadosBase64 = await lerFicheiroBase64(file);
      await api(`/api/projetos/${p.id}/contribuicoes`, {
        method: "POST",
        body: JSON.stringify({
          nome: file.name,
          formato: ext,
          tamanhoBytes: file.size,
          duracao: 120,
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
        ui.listaStreams.innerHTML = res.ordem.map((item, i) => `<div>${i + 1}. ${item}</div>`).join("");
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
      mostrarErro(erro.message);
    }
  });

  // Inicialização
  (async () => {
    await carregarProjetos();
    await carregarPendentes();
    await carregarNotificacoes();
  })();
})();
