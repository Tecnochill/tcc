<?php
require __DIR__ . "/config.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") resposta(["ok" => false, "erro" => "Metodo invalido"], 405);

$d = corpo_json();
$itens = [];
$total = 0;
foreach (array_slice($d["itens"] ?? [], 0, 50) as $i) {
    if (!is_array($i)) continue;
    $qtd = max(1, min(99, (int)($i["qtd"] ?? 1)));
    $preco = limpa($i["preco"] ?? "", 30);
    $total += preco_num($preco) * $qtd;
    $itens[] = [
        "nome"  => limpa($i["nome"] ?? "", 120),
        "preco" => $preco,
        "qtd"   => $qtd,
        "cor"   => limpa($i["cor"] ?? "", 30),
        "obs"   => limpa($i["obs"] ?? "", 300),
    ];
}
if (!$itens) resposta(["ok" => false, "erro" => "Pedido vazio"], 400);

$pedido = [
    "id"      => 0,
    "data"    => date("c"),
    "cliente" => [
        "nome"  => limpa($d["cliente"]["nome"] ?? "", 60),
        "email" => limpa($d["cliente"]["email"] ?? "", 100),
    ],
    "itens"   => $itens,
    "total"   => round($total, 2),
    "lida"    => false,
    "status"  => "enviado",
    "token"   => bin2hex(random_bytes(16)), // so quem fez o pedido recebe este codigo
];

$id = atualiza_pedidos(function (&$lista) use ($pedido) {
    $pedido["id"] = count($lista) + 1;
    $lista[] = $pedido;
    return $pedido["id"];
});
resposta(["ok" => true, "id" => $id, "token" => $pedido["token"]]);
