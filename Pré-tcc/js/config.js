// Dados que aparecem no site. Altere aqui.
var CONFIG = {
  nomeLoja: "ShoppShark",
  telefone: "(45) 98434-3883",
  email: "cacau19530@gmail.com",
  frase1: "1° Regra: Sua privacidade é garantia da casa.",
  frase2: "2° Regra: Nosso objeitivo é te deixar satisfeito.",
  frase3: "3° Regra: Nós sempre damos nosso máximo para te deixar feliz!"
};

// Preenche todo elemento que tenha data-config="nome"
document.title = CONFIG.nomeLoja;
Array.prototype.forEach.call(document.querySelectorAll("[data-config]"), function (el) {
  el.textContent = CONFIG[el.getAttribute("data-config")];
});
