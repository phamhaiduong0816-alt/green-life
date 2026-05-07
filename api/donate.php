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

$amount = $input['amount'] ?? null;
$purpose = (string)($input['purpose'] ?? 'tree');

$allowed = ['tree','sea','recycle','animal'];
if (!in_array($purpose, $allowed, true)) badRequest('Invalid purpose');

if (!is_numeric($amount)) badRequest('amount is required');
$amountVnd = (int)$amount;
if ($amountVnd < 0) badRequest('amount must be >= 0');

// participants: simulate 1 per donation request (frontend currently doesn't provide)
$participants = 1;

$stmt = db()->prepare(
  'INSERT INTO donations (amount_vnd, purpose, participants) VALUES (:amount_vnd, :purpose, :participants)'
);

$stmt->execute([
  ':amount_vnd' => $amountVnd,
  ':purpose' => $purpose,
  ':participants' => $participants,
]);

// Map donation => reduced CO2 for dashboard consistency
// Frontend used: reduced = amount * 0.00002
$reducedKg = $amountVnd * 0.00002;

echo json_encode([
  'ok' => true,
  'id' => (int)db()->lastInsertId(),
  'reducedKg' => $reducedKg,
], JSON_UNESCAPED_UNICODE);

