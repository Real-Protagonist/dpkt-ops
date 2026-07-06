<?php
$senhas = [
  'u001' => ['admin',       'Admi@112233'],
  'u002' => ['operador.a',  'Oper@112233'],
  'u003' => ['operador.b',  'Oper@112233'],
  'u004' => ['supervisor',  'Super@112233'],
  'u005' => ['op.terminal', 'Term@112233'],
];
foreach ($senhas as $id => [$user, $senha]) {
    $h = password_hash($senha, PASSWORD_BCRYPT, ['cost' => 12]);
    echo "$id|$user|$h\n";
}
