<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';

const SESSION_LIFETIME = 60 * 60 * 24 * 7;  // 7 days

/** Get real client IP (handles proxies). */
function client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $key) {
        if (!empty($_SERVER[$key])) {
            $ip = explode(',', $_SERVER[$key])[0];
            $ip = trim($ip);
            if (filter_var($ip, FILTER_VALIDATE_IP)) return $ip;
        }
    }
    return '0.0.0.0';
}

/**
 * Create a server-side session and set an HttpOnly cookie.
 * The cookie holds a random token; only its SHA-256 hash is stored in DB.
 */
function create_session(int $userId): string
{
    $token = bin2hex(random_bytes(32));           // 64-char hex
    $hash  = hash('sha256', $token);
    $expires = date('Y-m-d H:i:s', time() + SESSION_LIFETIME);

    $pdo = Database::getConnection();
    $stmt = $pdo->prepare(
        'INSERT INTO sessions (token, user_id, ip_address, user_agent, expires_at)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $hash,
        $userId,
        client_ip(),
        substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255),
        $expires,
    ]);

    setcookie('bq_session', $token, [
        'expires'  => time() + SESSION_LIFETIME,
        'path'     => '/',
        'secure'   => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,       // JS cannot read it
        'samesite' => 'Strict',   // CSRF protection
    ]);

    return $token;
}

/** Validate the session cookie; returns user row or null. */
function current_user(): ?array
{
    $token = $_COOKIE['bq_session'] ?? '';
    if ($token === '') return null;

    $pdo = Database::getConnection();
    $stmt = $pdo->prepare(
        'SELECT u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > NOW()
         LIMIT 1'
    );
    $stmt->execute([hash('sha256', $token)]);
    $user = $stmt->fetch();
    return $user ?: null;
}

/** Require authentication; exits with 401 otherwise. */
function require_auth(): array
{
    $user = current_user();
    if (!$user) json_error('Authentication required.', 401);
    return $user;
}

/** Destroy the current session. */
function destroy_session(): void
{
    $token = $_COOKIE['bq_session'] ?? '';
    if ($token !== '') {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM sessions WHERE token = ?');
        $stmt->execute([hash('sha256', $token)]);
    }
    setcookie('bq_session', '', ['expires' => time() - 3600, 'path' => '/']);
}

/** Basic CSRF protection using Origin header. */
function assert_same_origin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return; // same-origin requests may omit it
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if (!str_contains($origin, $host)) {
        json_error('Cross-origin request rejected.', 403);
    }
}