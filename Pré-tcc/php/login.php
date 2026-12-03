<?php
require __DIR__ . "/config.php";

$d = corpo_json();
$email = strtolower(trim((string)($d["email"] ?? "")));
$senha = (string)($d["senha"] ?? "");

$confere = hash_equals(DONO_EMAIL, $email) && hash_equals(DONO_HASH, crypt($senha, DONO_HASH));
if ($confere) {
    session_regenerate_id(true);
    $_SESSION["dono"] = true;
    resposta(["ok" => true, "dono" => true]);
}
usleep(400000); // pequena espera para dificultar tentativas em sequencia
resposta(["ok" => true, "dono" => false]);
