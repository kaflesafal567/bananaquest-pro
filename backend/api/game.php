<?php
declare(strict_types=1);

// 1. Start Session
session_start();

// 2. CORS & Headers (MUST MATCH auth.php EXACTLY)
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . ($_SERVER['HTTP_ORIGIN'] ?? '*'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 3. Database Connection
$pdo = new PDO("mysql:host=localhost;port=3307;dbname=bananaquest_pro;charset=utf8mb4", "root", "");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// 4. Security Check
if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "message" => "Authentication required.", "errors" => []]);
    exit;
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$userId = $_SESSION['user_id'];

// 5. Route the actions
switch ($action) {
    case 'puzzle':
        if ($method !== 'GET') {
            echo json_encode(["success" => false, "message" => "Method not allowed."]);
            exit;
        }

        // Optional: reset match session if frontend signals a fresh start
        if (isset($_GET['fresh']) && $_GET['fresh'] === '1') {
            $_SESSION['match'] = [
                'score'      => 0,
                'correct'    => 0,
                'wrong'      => 0,
                'streak'     => 0,
                'max_streak' => 0
            ];
            $_SESSION['puzzles'] = [];
        }

        $ctx = stream_context_create(['http' => ['timeout' => 5, 'ignore_errors' => true]]);
        $raw = @file_get_contents('https://marcconrad.com/uob/banana/api.php?out=json', false, $ctx);

        if ($raw === false) {
            echo json_encode(["success" => false, "message" => "Puzzle service unreachable."]);
            exit;
        }

        $puzzle = json_decode($raw, true);
        if (!isset($puzzle['question'], $puzzle['solution'])) {
            echo json_encode(["success" => false, "message" => "Invalid puzzle data."]);
            exit;
        }

        // Save solution in session
        $token = hash('sha256', uniqid('', true));
        if (!isset($_SESSION['puzzles'])) $_SESSION['puzzles'] = [];
        $_SESSION['puzzles'][$token] = [
            'solution' => (int)$puzzle['solution'],
            'time'     => time()
        ];

        echo json_encode([
            "success" => true,
            "data" => [
                "question" => $puzzle['question'],
                "token"    => $token
            ]
        ]);
        exit;

    case 'answer':
        if ($method !== 'POST') {
            echo json_encode(["success" => false, "message" => "Method not allowed."]);
            exit;
        }

        $body  = json_decode(file_get_contents('php://input'), true);
        $token = (string)($body['token'] ?? '');
        $guess = filter_var($body['answer'] ?? null, FILTER_VALIDATE_INT);

        if (!isset($_SESSION['puzzles'][$token])) {
            echo json_encode(["success" => false, "message" => "Puzzle expired."]);
            exit;
        }

        $solution = (int)$_SESSION['puzzles'][$token]['solution'];
        unset($_SESSION['puzzles'][$token]); // prevent replaying

        $correct = ($guess === $solution);

        if (!isset($_SESSION['match'])) {
            $_SESSION['match'] = [
                'score'      => 0,
                'correct'    => 0,
                'wrong'      => 0,
                'streak'     => 0,
                'max_streak' => 0
            ];
        }

        $m = &$_SESSION['match'];
        if (!isset($m['max_streak'])) {
            $m['max_streak'] = $m['streak'];
        }

        if ($correct) {
            $m['correct']++;
            $m['streak']++;
            if ($m['streak'] > $m['max_streak']) {
                $m['max_streak'] = $m['streak'];
            }
            $m['score'] += 10;
        } else {
            $m['wrong']++;
            $m['streak'] = 0;
        }

        echo json_encode([
            "success" => true,
            "data" => [
                "correct"  => $correct,
                "solution" => $solution,
                "match"    => $m
            ]
        ]);
        exit;

    case 'finish':
        if ($method !== 'POST') {
            echo json_encode(["success" => false, "message" => "Method not allowed."]);
            exit;
        }

        if (!isset($_SESSION['match'])) {
            echo json_encode(["success" => false, "message" => "No active match."]);
            exit;
        }

        $m = $_SESSION['match'];
        unset($_SESSION['match']);

        $attempts  = $m['correct'] + $m['wrong'];
        $accuracy  = $attempts > 0 ? (int)round($m['correct'] / $attempts * 100) : 0;
        $peakStreak = max((int)($m['streak'] ?? 0), (int)($m['max_streak'] ?? 0));

        // Initialize an array to hold newly unlocked achievements
        $newAchievements = [];

        // Save to Database
        $pdo->beginTransaction();
        try {
            // 1. Insert Match Record
            $pdo->prepare('INSERT INTO matches (user_id, score, correct_count, wrong_count, accuracy) VALUES (?, ?, ?, ?, ?)')
                ->execute([$userId, $m['score'], $m['correct'], $m['wrong'], $accuracy]);

            // 2. Update User Aggregate Stats (using peakStreak so mid-match streaks are saved)
            $pdo->prepare('UPDATE users SET total_matches = total_matches + 1, total_correct = total_correct + ?, total_attempts = total_attempts + ?, total_points = total_points + ?, best_streak = GREATEST(best_streak, ?), best_score = GREATEST(best_score, ?) WHERE id = ?')
                ->execute([$m['correct'], $attempts, $m['score'], $peakStreak, $m['score'], $userId]);

        
            // 3. ACHIEVEMENT ENGINE (Runs before commit)
            

            // Fetch updated user stats from DB
            $stmt = $pdo->prepare("SELECT total_correct, best_streak, best_score FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            $userStats = $stmt->fetch(PDO::FETCH_ASSOC);

            // Define rules (checks both current match peak and overall career stats)
            $rules = [
                'ach-1' => $m['correct'] >= 1 || (int)$userStats['total_correct'] >= 1,
                'ach-2' => $peakStreak >= 3 || (int)$userStats['best_streak'] >= 3,
                'ach-3' => $m['score'] >= 50 || (int)$userStats['best_score'] >= 50,
                'ach-4' => (int)$userStats['total_correct'] >= 10
            ];

            // Check and save new achievements
            foreach ($rules as $achId => $earned) {
                if ($earned) {
                    $check = $pdo->prepare("SELECT 1 FROM user_achievements WHERE user_id = ? AND achievement_id = ?");
                    $check->execute([$userId, $achId]);

                    if (!$check->fetch()) {
                        $pdo->prepare("INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)")
                            ->execute([$userId, $achId]);
                        $newAchievements[] = $achId;
                    }
                }
            }

            // 4. Commit all changes to the database
            $pdo->commit();

        } catch (Throwable $e) {
            $pdo->rollBack();
            echo json_encode(["success" => false, "message" => "Could not save match data."]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "data" => [
                "finalScore"      => $m['score'],
                "correct"         => $m['correct'],
                "wrong"           => $m['wrong'],
                "accuracy"        => $accuracy,
                "bestStreak"      => $peakStreak,
                "newAchievements" => $newAchievements
            ]
        ]);
        exit;

    default:
        echo json_encode(["success" => false, "message" => "Unknown action."]);
        exit;
}
?>