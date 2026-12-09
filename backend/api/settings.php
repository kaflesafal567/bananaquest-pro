<?php
declare(strict_types=1);

session_start();

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . ($_SERVER['HTTP_ORIGIN'] ?? '*'));
header("Access-Control-Allow-Credentials: true");

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "message" => "Authentication required."]);
    exit;
}

$pdo = new PDO("mysql:host=localhost;port=3307;dbname=bananaquest_pro;charset=utf8mb4", "root", "");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$userId = $_SESSION['user_id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare("SELECT sound_enabled, difficulty, duration_sec FROM user_settings WHERE user_id = ?");
    $stmt->execute([$userId]);
    $settings = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$settings) {
        $settings = ["sound_enabled" => 1, "difficulty" => "normal", "duration_sec" => 60];
    }
    
    echo json_encode(["success" => true, "data" => ["settings" => $settings]]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $sound = $input['sound'] ? 1 : 0;
    $diff = $input['difficulty'] ?? 'normal';
    $dur = $input['duration'] ?? 60;

    $stmt = $pdo->prepare("INSERT INTO user_settings (user_id, sound_enabled, difficulty, duration_sec) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE sound_enabled=?, difficulty=?, duration_sec=?");
    $stmt->execute([$userId, $sound, $diff, $dur, $sound, $diff, $dur]);

    echo json_encode(["success" => true, "message" => "Settings saved."]);
    exit;
}
?>