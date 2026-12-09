<?php
declare(strict_types=1);

function json_response(array $payload, int $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_ok(array $data = [], string $message = 'OK') {
    json_response([
        'success' => true, 
        'message' => $message, 
        'data' => $data
    ]);
}

function json_error(string $message, int $status = 400, array $details = []) {
    json_response([
        'success' => false, 
        'message' => $message, 
        'errors' => $details
    ], $status);
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}