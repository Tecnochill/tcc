<?php
// Dados do proprietario. A senha NAO fica escrita aqui, apenas o "hash" dela.
const DONO_EMAIL  = "just.chill@gmail.com";
const DONO_HASH   = '$6$dMfO6001ljgOPvzO$IBDaXhbZqz1vG8.JLaFUHyyT5BfTVIxeTIIqmDWMRVXx9xYqx3hUrYxuHqFi6H8ycuJqaODhwAMZHaWfmgorn1';
const ARQ_PEDIDOS = __DIR__ . "/dados/pedidos.json";

session_set_cookie_params(["httponly" => true, "samesite" => "Lax", "path" => "/"]);
session_start();
header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");

function resposta($dados, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}
function corpo_json() {
    $d = json_decode(file_get_contents("php://input"), true);
    return is_array($d) ? $d : [];
}
// Os pedidos de alteracao precisam vir do nosso proprio JavaScript
function exige_ajax() {
    if (($_SERVER["HTTP_X_REQUESTED_WITH"] ?? "") !== "fetch") resposta(["ok" => false, "erro" => "Requisicao invalida"], 400);
}
function exige_dono() {
    if (empty($_SESSION["dono"])) resposta(["ok" => false, "erro" => "Nao autorizado"], 401);
}
function limpa($texto, $max) {
    return mb_substr(trim(strip_tags((string)$texto)), 0, $max);
}
function preco_num($texto) {
    return (float)str_replace(",", ".", preg_replace("/[^\d,]/", "", (string)$texto));
}
// Le, altera e grava o arquivo de pedidos de uma vez so (sem perder pedidos simultaneos)
function atualiza_pedidos($funcao) {
    $fp = fopen(ARQ_PEDIDOS, "c+");
    if (!$fp) resposta(["ok" => false, "erro" => "Nao foi possivel abrir o arquivo de pedidos"], 500);
    flock($fp, LOCK_EX);
    $lista = json_decode(stream_get_contents($fp), true);
    if (!is_array($lista)) $lista = [];
    $retorno = $funcao($lista);
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($lista, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $retorno;
}
