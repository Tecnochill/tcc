<?php
require __DIR__ . "/config.php";
exige_ajax();
session_unset();
session_destroy();
resposta(["ok" => true]);
