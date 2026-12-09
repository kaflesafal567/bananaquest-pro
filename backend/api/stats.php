<?php
declare(strict_types=1);

session_start();

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . ($_SERVER['HTTP_ORIGIN'] ?? '*'));
header("Access-Control-Allow-Credentials: true");

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "message" => "Authentication required.", "errors"=>[]]);
    exit;
}

$pdo = new PDO("mysql:host=localhost;port=3307;dbname=bananaquest_pro;charset=utf8mb4", "root", "");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$action = $_GET['action'] ?? '';
$userId = $_SESSION['user_id'];

if ($action === 'summary') {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $accuracy = $user['total_attempts'] > 0 ? round(($user['total_correct'] / $user['total_attempts']) * 100) : 0;
    $user['accuracy'] = $accuracy;

    echo json_encode(["success" => true, "data" => ["stats" => $user]]);
    exit;
}

if ($action === 'history') {
    $stmt = $pdo->prepare("SELECT * FROM matches WHERE user_id = ? ORDER BY played_at DESC LIMIT 10");
    $stmt->execute([$userId]);
    $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(["success" => true, "data" => ["matches" => $matches]]);
    exit;
}


if ($action === 'achievements') {
    $stmt = $pdo->prepare("SELECT achievement_id FROM user_achievements WHERE user_id = ?");
    $stmt->execute([$userId]);
    $unlockedIds = $stmt->fetchAll(PDO::FETCH_COLUMN);

    $achievements = [];
    foreach (['ach-1', 'ach-2', 'ach-3', 'ach-4'] as $id) {
        $achievements[] = [
            "id" => $id, 
            "unlocked" => in_array($id, $unlockedIds)
        ];
    }
    echo json_encode(["success" => true, "data" => ["achievements" => $achievements]]);
    exit;
}

?>