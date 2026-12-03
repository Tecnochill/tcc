(function () {
  if (localStorage.getItem("usuario")) { location.href = "loja.html"; return; }

  var dados = { email: "", nome: "", foto: "", gostos: [] };
  var passos = [document.getElementById("passo1"), document.getElementById("passo2"), document.getElementById("passo3")];
  var bolinhas = document.querySelectorAll("#passos span");

  function ir(n) {
    passos.forEach(function (p, i) { p.classList.toggle("oculto", i !== n); });
    bolinhas.forEach(function (b, i) { b.classList.toggle("on", i <= n); });
  }

  // Passo 1: e-mail e senha (a senha nao e guardada, e apenas um projeto escolar)
  passos[0].addEventListener("submit", function (e) {
    e.preventDefault();
    var email = document.getElementById("email").value.trim();
    var senha = document.getElementById("senha").value;
    var erro = document.getElementById("erro1");
    if (!/^\S+@\S+\.\S+$/.test(email)) { erro.textContent = "Digite um e-mail valido."; return; }
    if (senha.length < 4) { erro.textContent = "A senha precisa ter pelo menos 4 caracteres."; return; }
    erro.textContent = "";
    dados.email = email;
    // Pergunta ao PHP se e o proprietario. Se o PHP nao estiver rodando, segue como cliente.
    var botao = passos[0].querySelector("button");
    botao.disabled = true;
    fetch("php/login.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email, senha: senha }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r && r.dono) {
          localStorage.setItem("usuario", JSON.stringify({ email: email, nome: "Ágatha Carissimi Rigotti", foto: "", gostos: [], dono: true }));
          location.href = "loja.html";
        } else { ir(1); }
      })
      .catch(function () { ir(1); })
      .then(function () { botao.disabled = false; });
  });

  // Passo 2: nome
  passos[1].addEventListener("submit", function (e) {
    e.preventDefault();
    var nome = document.getElementById("nome").value.trim();
    if (nome.length < 2) { document.getElementById("erro2").textContent = "Digite seu nome."; return; }
    dados.nome = nome;
    ir(2);
  });

  // Passo 3: gostos
  var area = document.getElementById("gostos");
  CATEGORIAS.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = c;
    b.addEventListener("click", function () {
      b.classList.toggle("on");
      var i = dados.gostos.indexOf(c);
      if (i >= 0) dados.gostos.splice(i, 1); else dados.gostos.push(c);
    });
    area.appendChild(b);
  });
  passos[2].addEventListener("submit", function (e) {
    e.preventDefault();
    if (!dados.gostos.length) { document.getElementById("erro3").textContent = "Escolha pelo menos um gosto."; return; }
    localStorage.setItem("usuario", JSON.stringify(dados));
    location.href = "loja.html";
  });
})();
