<?php 
declare(strict_types=1);

/** 
 * Database connection with singleton pattern 
 * uses PDO with required statements only 
*/

final class Database 
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }

        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $name = getenv('DB_NAME') ?: 'bananaquest_pro';
        $user = getenv('DB_USER') ?: 'root';
        $pass = getenv('DB_PASS') ?: '';
        
        $dsn = "mysql:host={$host};port=3307;dbname={$name};charset=utf8mb4";

        self::$instance = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE               => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE    => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES      => false,  // real prepared statements
            PDO::ATTR_STRINGIFY_FETCHES     => false, 
        ]);

        return self::$instance;
    }

    private function __construct() {}
    private function __clone() {}
}