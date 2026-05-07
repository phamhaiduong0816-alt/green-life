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

$fullName = trim((string)($input['fullName'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$message = trim((string)($input['message'] ?? ''));

if ($fullName === '' || mb_strlen($fullName) < 2) badRequest('fullName is required');
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) badRequest('email is invalid');
if ($message === '' || mb_strlen($message) < 10) badRequest('message must be at least 10 chars');

$stmt = db()->prepare(
  'INSERT INTO contact_messages (full_name, email, message) VALUES (:full_name, :email, :message)'
);

$stmt->execute([
  ':full_name' => $fullName,
  ':email' => $email,
  ':message' => $message,
]);

echo json_encode(['ok' => true, 'id' => (int)db()->lastInsertId()], JSON_UNESCAPED_UNICODE);

