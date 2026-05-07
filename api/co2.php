<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function badRequest(string $msg): void {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE);
  exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) badRequest('Invalid JSON');

$km = $input['km'] ?? null;
$hours = $input['hours'] ?? null;
$bags = $input['bags'] ?? null;
$kgTotal = $input['kgTotal'] ?? null;

foreach (['km'=>$km,'hours'=>$hours,'bags'=>$bags,'kgTotal'=>$kgTotal] as $k => $v) {
  if ($v === null || !is_numeric($v)) badRequest("{$k} is required and must be numeric");
}

$kmF = (float)$km;
$hoursF = (float)$hours;
$bagsF = (float)$bags;
$kgTotalF = (float)$kgTotal;

if ($kmF < 0 || $hoursF < 0 || $bagsF < 0 || $kgTotalF < 0) badRequest('values must be >= 0');

$stmt = db()->prepare(
  'INSERT INTO co2_calculations (km, hours, bags, kg_total) VALUES (:km, :hours, :bags, :kg_total)'
);

$stmt->execute([
  ':km' => $kmF,
  ':hours' => $hoursF,
  ':bags' => $bagsF,
  ':kg_total' => $kgTotalF,
]);

echo json_encode(['ok' => true, 'id' => (int)db()->lastInsertId()], JSON_UNESCAPED_UNICODE);

