<?php
require __DIR__ . "/config.php";
exige_dono(); // so o proprietario logado enxerga os pedidos

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    exige_ajax();
    $d = corpo_json();
    if (($d["acao"] ?? "") === "lidas") {
        atualiza_pedidos(function (&$lista) {
            foreach ($lista as $k => $p) $lista[$k]["lida"] = true;
        });
    }
    resposta(["ok" => true]);
}

$lista = array_reverse(atualiza_pedidos(function (&$lista) { return $lista; }));
foreach ($lista as $k => $p) unset($lista[$k]["token"]); // o codigo do cliente nao sai do servidor
$naoLidas = count(array_filter($lista, function ($p) { return empty($p["lida"]); }));
resposta(["ok" => true, "pedidos" => $lista, "naoLidas" => $naoLidas]);
