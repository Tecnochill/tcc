<?php
require __DIR__ . "/config.php";
exige_ajax();

$d = corpo_json();
$id = (int)($d["id"] ?? 0);
$token = (string)($d["token"] ?? "");

$resultado = atualiza_pedidos(function (&$lista) use ($id, $token) {
    foreach ($lista as $k => $p) {
        if ((int)$p["id"] !== $id) continue;
        // so quem fez o pedido (e tem o codigo dele) pode cancelar
        if (empty($p["token"]) || !hash_equals($p["token"], $token)) return "negado";
        if (($p["status"] ?? "enviado") === "cancelado") return "ja";
        $lista[$k]["status"] = "cancelado";
        $lista[$k]["canceladoEm"] = date("c");
        $lista[$k]["lida"] = false; // volta a aparecer como nova no sininho
        return "ok";
    }
    return "nao";
});

if ($resultado === "negado") resposta(["ok" => false, "erro" => "Nao autorizado"], 403);
if ($resultado === "nao")    resposta(["ok" => false, "erro" => "Pedido nao encontrado"], 404);
resposta(["ok" => true]);
