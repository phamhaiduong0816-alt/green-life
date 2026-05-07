<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');

$targetVnd = 20000000; // match frontend default

$totals = db()->query(
  "SELECT 
    COALESCE(SUM(amount_vnd),0) AS total_vnd,
    COALESCE(SUM(participants),0) AS participants,
    COALESCE(SUM(CASE WHEN purpose='tree' THEN 1 ELSE 0 END),0) AS count_tree,
    COALESCE(SUM(CASE WHEN purpose='sea' THEN 1 ELSE 0 END),0) AS count_sea,
    COALESCE(SUM(CASE WHEN purpose='recycle' THEN 1 ELSE 0 END),0) AS count_recycle,
    COALESCE(SUM(CASE WHEN purpose='animal' THEN 1 ELSE 0 END),0) AS count_animal
  FROM donations"
)->fetch();

// Compute reduced kg from donation totals (same mapping as frontend)
$reducedKg = ((float)$totals['total_vnd']) * 0.00002;

// Trees count approximation: map 1 donation (tree purpose) => +1 tree
// If you want different mapping, change later.
$trees = (int)$totals['count_tree'] + 320; // frontend seed values baseline

// For dashboard we also keep baseline CO2 and participants like frontend.
// In case you want DB-only, remove baseline.
$co2ReducedKg = (float)$reducedKg + 150;
$participants = (int)$totals['participants'] + 120;
$donationsVnd = (float)$totals['total_vnd'];

echo json_encode([
  'ok' => true,
  'targetVnd' => $targetVnd,
  'donate' => [
    'totalVnd' => $donationsVnd,
    'purposeCounts' => [
      'tree' => (int)$totals['count_tree'],
      'sea' => (int)$totals['count_sea'],
      'recycle' => (int)$totals['count_recycle'],
      'animal' => (int)$totals['count_animal'],
    ],
  ],
  'dashboard' => [
    'dashTrees' => $trees,
    'dashCo2ReducedKg' => $co2ReducedKg,
    'dashParticipants' => $participants,
    'dashDonationsVnd' => $donationsVnd,
  ]
], JSON_UNESCAPED_UNICODE);

