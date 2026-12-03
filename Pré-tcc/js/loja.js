(function () {
  var usuario = JSON.parse(localStorage.getItem("usuario") || "null");
  if (!usuario) { location.href = "index.html"; return; }

  function $(id) { return document.getElementById(id); }
  function limpar(t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  // ---------- Avatar ----------
  function pintarAvatar(el) {
    el.textContent = usuario.nome.charAt(0).toUpperCase();
  }
  pintarAvatar($("avatar-topo"));
  pintarAvatar($("avatar-perfil"));

  // ---------- Cartao de produto ----------
  function cartao(p) {
    var d = document.createElement("article");
    d.className = "produto";

    var img = document.createElement("div");
    img.className = "produto-img";
    if (p.imagem) { img.style.backgroundImage = "url(" + p.imagem + ")"; }
    else { img.textContent = "Imagem do produto"; }
    d.appendChild(img);

    var nome = document.createElement("h3");
    nome.textContent = p.nome;
    d.appendChild(nome);

    var desc = document.createElement("p");
    desc.className = "produto-desc";
    desc.textContent = p.descricao;
    d.appendChild(desc);

    var preco = document.createElement("p");
    preco.className = "preco";
    preco.textContent = p.preco;
    d.appendChild(preco);

    var b = document.createElement("button");
    b.className = "btn pequeno";
    b.type = "button";
    b.textContent = "Adicionar ao carrinho";
    b.addEventListener("click", function () { abrirModal(p); });
    d.appendChild(b);
    return d;
  }
  function desenhar(grade, lista) {
    grade.innerHTML = "";
    lista.forEach(function (p) { grade.appendChild(cartao(p)); });
  }

  // ---------- Destaques: os que combinam com os gostos vem primeiro ----------
  var gostou = function (p) { return usuario.gostos.indexOf(p.categoria) >= 0; };
  var ordenados = DESTAQUES.filter(gostou).concat(DESTAQUES.filter(function (p) { return !gostou(p); }));
  desenhar($("grade-destaques"), ordenados);
  $("hero-sub").textContent = "Olá, " + usuario.nome + ". Aqui estão alguns projetos preparados especialmente para você.";

  // ---------- Procurar ----------
  // Procurar mostra os destaques e o catalogo juntos (sem repetir o mesmo nome)
  var TODOS = DESTAQUES.concat(CATALOGO.filter(function (p) {
    return !DESTAQUES.some(function (d) { return d.nome === p.nome; });
  }));
  var filtroCat = "";
  function buscar() {
    var termos = limpar($("busca").value).split(/\s+/).filter(Boolean);
    var achados = TODOS.filter(function (p) {
      if (filtroCat && p.categoria !== filtroCat) return false;
      var texto = limpar(p.nome + " " + p.descricao + " " + p.categoria + " " + p.palavras);
      return termos.every(function (t) { return texto.indexOf(t) >= 0; });
    });
    desenhar($("grade-procurar"), achados);
    $("contagem").textContent = achados.length ? achados.length + " projeto(s) encontrado(s)" : "Nenhum projeto encontrado. Tente outra palavra ou limpe o filtro.";
  }
  $("form-busca").addEventListener("submit", function (e) { e.preventDefault(); buscar(); });
  $("busca").addEventListener("input", buscar);

  var filtros = $("filtros");
  ["Todos"].concat(CATEGORIAS).forEach(function (c, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (i === 0 ? " on" : "");
    b.textContent = c;
    b.addEventListener("click", function () {
      filtroCat = i === 0 ? "" : c;
      Array.prototype.forEach.call(filtros.children, function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      buscar();
    });
    filtros.appendChild(b);
  });
  buscar();

  // ---------- Perfil ----------
  $("perfil-nome").textContent = usuario.nome;
  $("perfil-email").textContent = usuario.email;
  var escolhidos = usuario.gostos.slice();
  CATEGORIAS.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (escolhidos.indexOf(c) >= 0 ? " on" : "");
    b.textContent = c;
    b.addEventListener("click", function () {
      b.classList.toggle("on");
      var i = escolhidos.indexOf(c);
      if (i >= 0) escolhidos.splice(i, 1); else escolhidos.push(c);
    });
    $("perfil-gostos").appendChild(b);
  });
  $("salvar-gostos").addEventListener("click", function () {
    if (!escolhidos.length) { $("perfil-msg").textContent = "Escolha pelo menos um gosto."; return; }
    usuario.gostos = escolhidos.slice();
    localStorage.setItem("usuario", JSON.stringify(usuario));
    $("perfil-msg").textContent = "Gostos salvos. Eles já valem para os destaques.";
  });
  $("sair").addEventListener("click", function () {
    localStorage.removeItem("usuario");
    localStorage.removeItem("carrinho");
    var voltar = function () { location.href = "index.html"; };
    fetch("php/logout.php", { method: "POST", headers: { "X-Requested-With": "fetch" } }).then(voltar, voltar);
  });

  // ---------- Carrinho ----------
  var CORES = ["Azul", "Preto", "Vermelho", "Amarelo", "Branco", "Personalizado"];
  var itens = [];
  try { itens = JSON.parse(localStorage.getItem("carrinho") || "[]"); } catch (e) { itens = []; }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function precoNum(s) { var n = parseFloat(String(s).replace(/[^\d,]/g, "").replace(",", ".")); return isNaN(n) ? 0 : n; }
  function moeda(n) { return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  function atualizarContador() {
    var n = 0;
    itens.forEach(function (i) { n += i.qtd; });
    $("qtd").textContent = n;
  }
  function salvarCarrinho() { localStorage.setItem("carrinho", JSON.stringify(itens)); atualizarContador(); }
  function preencherCores(sel, atual) {
    sel.innerHTML = "";
    CORES.forEach(function (c) {
      var o = el("option", "", c);
      o.value = c;
      if (c === atual) o.selected = true;
      sel.appendChild(o);
    });
  }
  atualizarContador();

  // Janela para escolher quantidade e cor
  var produtoAtual = null;
  function abrirModal(p) {
    produtoAtual = p;
    $("modal-nome").textContent = p.nome;
    $("item-qtd").value = 1;
    preencherCores($("item-cor"), CORES[0]);
    $("item-obs").value = "";
    $("item-obs-area").classList.add("oculto");
    $("erro-item").textContent = "";
    $("modal-item").showModal();
  }
  $("item-cor").addEventListener("change", function () {
    $("item-obs-area").classList.toggle("oculto", $("item-cor").value !== "Personalizado");
  });
  $("cancelar-item").addEventListener("click", function () { $("modal-item").close(); });
  $("form-item").addEventListener("submit", function (e) {
    e.preventDefault();
    var qtd = parseInt($("item-qtd").value, 10);
    var cor = $("item-cor").value;
    var obs = $("item-obs").value.trim();
    if (!(qtd >= 1 && qtd <= 99)) { $("erro-item").textContent = "A quantidade deve ser de 1 a 99."; return; }
    if (cor === "Personalizado" && !obs) { $("erro-item").textContent = "Descreva a cor e como quer a pintura."; return; }
    itens.push({ nome: produtoAtual.nome, preco: produtoAtual.preco, imagem: produtoAtual.imagem, qtd: qtd, cor: cor, obs: cor === "Personalizado" ? obs : "" });
    salvarCarrinho();
    $("msg-compras").textContent = "";
    $("modal-item").close();
  });

  // ---------- Suas compras ----------
  function desenharCompras() {
    var lista = $("lista-compras");
    lista.innerHTML = "";
    $("total-caixa").classList.toggle("oculto", !itens.length);
    if (!itens.length) {
      lista.appendChild(el("p", "dica", "Seu carrinho está vazio. Adicione projetos nas abas Destaques ou Procurar."));
      return;
    }
    var total = 0;
    itens.forEach(function (it, idx) {
      total += precoNum(it.preco) * it.qtd;
      var card = el("article", "item-compra");
      var img = el("div", "item-img");
      if (it.imagem) { img.style.backgroundImage = "url(" + it.imagem + ")"; img.classList.add("com"); }
      card.appendChild(img);

      var info = el("div", "item-info");
      info.appendChild(el("h3", "", it.nome));
      info.appendChild(el("p", "dica", "Preço unitário: " + it.preco));

      var campos = el("div", "item-campos");
      var q = el("div");
      q.appendChild(el("label", "", "Quantidade"));
      var inq = el("input");
      inq.type = "number"; inq.min = 1; inq.max = 99; inq.value = it.qtd;
      inq.setAttribute("aria-label", "Quantidade de " + it.nome);
      inq.addEventListener("change", function () {
        var v = parseInt(inq.value, 10);
        it.qtd = (v >= 1 && v <= 99) ? v : 1;
        salvarCarrinho(); desenharCompras();
      });
      q.appendChild(inq);
      campos.appendChild(q);

      var c = el("div");
      c.appendChild(el("label", "", "Cor"));
      var sel = el("select");
      sel.setAttribute("aria-label", "Cor de " + it.nome);
      preencherCores(sel, it.cor);
      sel.addEventListener("change", function () {
        it.cor = sel.value;
        if (it.cor !== "Personalizado") it.obs = "";
        salvarCarrinho(); desenharCompras();
      });
      c.appendChild(sel);
      campos.appendChild(c);

      if (it.cor === "Personalizado") {
        var o = el("div", "obs");
        o.appendChild(el("label", "", "Descreva a cor e como quer que seja pintado"));
        var ta = el("textarea");
        ta.rows = 3; ta.maxLength = 300; ta.value = it.obs || "";
        ta.setAttribute("aria-label", "Pintura personalizada de " + it.nome);
        ta.addEventListener("input", function () { it.obs = ta.value; salvarCarrinho(); });
        o.appendChild(ta);
        campos.appendChild(o);
      }
      info.appendChild(campos);

      var rodape = el("div", "item-rodape");
      rodape.appendChild(el("b", "", "Subtotal: " + moeda(precoNum(it.preco) * it.qtd)));
      var rem = el("button", "btn-remover", "Remover");
      rem.type = "button";
      rem.addEventListener("click", function () { itens.splice(idx, 1); salvarCarrinho(); desenharCompras(); });
      rodape.appendChild(rem);
      info.appendChild(rodape);

      card.appendChild(info);
      lista.appendChild(card);
    });
    $("total-valor").textContent = moeda(total);
  }

  $("enviar-pedido").addEventListener("click", function () {
    var msg = $("msg-compras");
    var botao = $("enviar-pedido");
    if (!itens.length) return;
    for (var i = 0; i < itens.length; i++) {
      if (itens[i].cor === "Personalizado" && !itens[i].obs.trim()) {
        msg.textContent = "Descreva a pintura personalizada de: " + itens[i].nome + ".";
        return;
      }
    }
    botao.disabled = true;
    msg.textContent = "Enviando pedido...";
    var total = 0;
    itens.forEach(function (i) { total += precoNum(i.preco) * i.qtd; });
    fetch("php/pedido.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cliente: { nome: usuario.nome, email: usuario.email }, itens: itens })
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.erro || "erro");
        guardarEnviado({ id: r.id, token: r.token, data: new Date().toISOString(), total: total, status: "enviado",
          itens: itens.map(function (i) { return { nome: i.nome, qtd: i.qtd, cor: i.cor }; }) });
        itens = [];
        salvarCarrinho();
        desenharCompras();
        desenharEnviados();
        msg.textContent = "Pedido enviado com sucesso!";
      })
      .catch(function () {
        msg.textContent = "Não foi possível enviar o pedido. Abra o site pelo XAMPP (http://localhost/projeto-3d/) e confira se o Apache está ligado.";
      })
      .then(function () { botao.disabled = false; });
  });

  // ---------- Pedidos enviados (o cliente pode cancelar) ----------
  var chaveEnviados = "pedidos_" + String(usuario.email).toLowerCase();
  function lerEnviados() { try { return JSON.parse(localStorage.getItem(chaveEnviados) || "[]"); } catch (e) { return []; } }
  function gravarEnviados(l) { localStorage.setItem(chaveEnviados, JSON.stringify(l)); }
  function guardarEnviado(p) { var l = lerEnviados(); l.push(p); gravarEnviados(l); }
  function desenharEnviados() {
    var lista = $("lista-enviados");
    lista.innerHTML = "";
    var l = lerEnviados().slice().reverse();
    if (!l.length) { lista.appendChild(el("p", "dica", "Você ainda não enviou nenhum pedido.")); return; }
    l.forEach(function (p) {
      var cancelado = p.status === "cancelado";
      var card = el("article", "notif" + (cancelado ? " cancelado" : ""));
      card.appendChild(el("h3", "", cancelado ? "Pedido cancelado" : "Pedido enviado"));
      card.appendChild(el("p", "data", new Date(p.data).toLocaleString("pt-BR")));
      var ul = el("ul");
      p.itens.forEach(function (i) { ul.appendChild(el("li", "", i.qtd + " x " + i.nome + " - " + i.cor)); });
      card.appendChild(ul);
      card.appendChild(el("b", "", "Total: " + moeda(p.total)));
      if (!cancelado) {
        var b = el("button", "btn-remover", "Cancelar pedido");
        b.type = "button";
        b.addEventListener("click", function () { cancelarPedido(p, b); });
        var linha = el("div", "item-rodape");
        linha.appendChild(b);
        card.appendChild(linha);
      }
      lista.appendChild(card);
    });
  }
  function cancelarPedido(p, botao) {
    if (!window.confirm("Deseja mesmo cancelar este pedido?")) return;
    var msg = $("msg-enviados");
    botao.disabled = true;
    msg.textContent = "Cancelando pedido...";
    fetch("php/cancelar.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
      body: JSON.stringify({ id: p.id, token: p.token })
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.erro || "erro");
        var l = lerEnviados();
        l.forEach(function (x) { if (x.id === p.id && x.token === p.token) x.status = "cancelado"; });
        gravarEnviados(l);
        desenharEnviados();
        msg.textContent = "Pedido cancelado. O proprietário será avisado.";
      })
      .catch(function () {
        botao.disabled = false;
        msg.textContent = "Não foi possível cancelar o pedido. Confira se o Apache está ligado.";
      });
  }

  // ---------- Notificacoes (somente proprietario) ----------
  function sessaoExpirada() { localStorage.removeItem("usuario"); location.href = "index.html"; }
  function pedirNotif() {
    return fetch("php/notificacoes.php").then(function (r) {
      if (r.status === 401) { sessaoExpirada(); throw new Error("401"); }
      return r.json();
    });
  }
  function atualizarSino() {
    pedirNotif().then(function (d) {
      var n = d.naoLidas || 0;
      $("sino-n").textContent = n;
      $("sino-n").classList.toggle("oculto", n === 0);
    }).catch(function () {});
  }
  function carregarNotif() {
    var lista = $("lista-notif");
    pedirNotif().then(function (d) {
      lista.innerHTML = "";
      $("msg-notif").textContent = d.pedidos.length ? "" : "Nenhum pedido recebido ainda.";
      d.pedidos.forEach(function (p) {
        var cancel = p.status === "cancelado";
        var n = el("article", "notif" + (p.lida ? "" : " nova") + (cancel ? " cancelado" : ""));
        n.appendChild(el("h3", "", "Pedido #" + p.id + (cancel ? " - CANCELADO pelo cliente" : "")));
        n.appendChild(el("p", "data", "Enviado em " + new Date(p.data).toLocaleString("pt-BR") + (cancel ? " - cancelado em " + new Date(p.canceladoEm).toLocaleString("pt-BR") : "")));
        n.appendChild(el("p", "", "Cliente: " + p.cliente.nome + " (" + p.cliente.email + ")"));
        var ul = el("ul");
        p.itens.forEach(function (i) {
          var txt = i.qtd + " x " + i.nome + " - " + i.cor + " - " + i.preco;
          if (i.obs) txt += " - Pintura: " + i.obs;
          ul.appendChild(el("li", "", txt));
        });
        n.appendChild(ul);
        n.appendChild(el("b", "", "Total: " + moeda(p.total)));
        lista.appendChild(n);
      });
    }).catch(function () { $("msg-notif").textContent = "Não foi possível carregar os pedidos. Confira se o Apache está ligado."; });
  }
  if (usuario.dono) {
    $("sino").classList.remove("oculto");
    $("sino").addEventListener("click", function () { location.hash = "#notificacoes"; });
    $("marcar-lidas").addEventListener("click", function () {
      fetch("php/notificacoes.php", { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" }, body: JSON.stringify({ acao: "lidas" }) })
        .then(function () { carregarNotif(); atualizarSino(); });
    });
    atualizarSino();
    setInterval(atualizarSino, 15000);
  }

  // ---------- Abas pelo endereco (#destaques, #procurar, #perfil) ----------
  var ABAS = ["destaques", "procurar", "compras", "notificacoes", "perfil"];
  function mostrar() {
    var aba = location.hash.replace("#", "");
    if (ABAS.indexOf(aba) < 0) aba = "destaques";
    if (aba === "notificacoes" && !usuario.dono) aba = "destaques";
    ABAS.forEach(function (n) {
      $("aba-" + n).classList.toggle("oculto", n !== aba);
    });
    Array.prototype.forEach.call($("abas").children, function (a) {
      a.classList.toggle("ativa", a.getAttribute("data-aba") === aba);
    });
    if (aba === "compras") { desenharCompras(); desenharEnviados(); }
    if (aba === "notificacoes") carregarNotif();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", mostrar);
  mostrar();
})();
