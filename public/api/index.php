<?php
declare(strict_types=1);

/**
 * API de Encaja. Un solo punto de entrada: index.php?r=<ruta>
 * Los datos (SQLite y fotos) van en la carpeta "encaja-datos", junto a public_html y
 * nunca dentro: así no se ven por web ni se pierden al publicar una versión nueva.
 * Sin public_html en la ruta (en desarrollo) se usa ./private.
 */

const SESSION_DAYS = 180;
const MAX_PHOTO = 6 * 1024 * 1024;
// Aprobado y descartado no se guardan: salen de los votos.
const STATUSES = ['candidato', 'comprado'];

final class ApiError extends Exception
{
}

ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');

try {
    main();
} catch (ApiError $e) {
    respond(['error' => $e->getMessage()], $e->getCode());
} catch (Throwable $e) {
    error_log('Encaja: ' . $e);
    respond(['error' => 'Algo ha fallado en el servidor. Inténtalo otra vez.'], 500);
}

function main(): void
{
    $route = (string) ($_GET['r'] ?? '');
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';

    // Una web ajena no puede enviar esta cabecera: corta los envíos falsificados.
    if ($post && ($_SERVER['HTTP_X_ENCAJA'] ?? '') !== '1') {
        fail('Petición no permitida.', 403);
    }
    if ($post && !$_POST && !$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 1_000_000) {
        fail('La foto pesa demasiado para el servidor.', 413);
    }

    $key = ($post ? 'POST ' : 'GET ') . $route;

    if (!hasUsers()) {
        if ($key === 'POST setup') {
            setup();
        }
        writeSetupCode();
        respond(['needsSetup' => true, 'codeFile' => basename(privateDir()) . '/codigo-de-instalacion.php']);
    }
    if ($key === 'POST login') {
        login();
    }

    $user = currentUser();
    if (!$user) {
        fail('Inicia sesión para continuar.', 401);
    }

    switch ($key) {
        case 'GET data':
            break;
        case 'GET photo':
            sendPhoto();
        case 'POST logout':
            run('DELETE FROM sessions WHERE token_hash = ?', [hash('sha256', (string) $_COOKIE['encaja'])]);
            sessionCookie('', 1);
            respond(['ok' => true]);
        case 'POST password':
            changePassword($user);
            break;
        case 'POST item':
            $id = saveItem($user);
            respond(snapshot($user) + ['savedId' => $id]);
        case 'POST item-delete':
            $item = findItem();
            run('DELETE FROM items WHERE id = ?', [$item['id']]);
            removePhoto($item['photo']);
            break;
        case 'POST status':
            $item = findItem();
            $status = text('status', 20);
            if (!in_array($status, STATUSES, true)) {
                fail('Estado no válido.');
            }
            run('UPDATE items SET status = ? WHERE id = ?', [$status, $item['id']]);
            break;
        case 'POST vote':
            $item = findItem();
            $value = text('value', 5);
            if (!in_array($value, ['1', '0', ''], true)) {
                fail('Voto no válido.');
            }
            run('DELETE FROM votes WHERE item_id = ? AND user_id = ?', [$item['id'], $user['id']]);
            if ($value !== '') { // Vacío: retira el voto.
                run('INSERT INTO votes (item_id, user_id, value) VALUES (?, ?, ?)', [$item['id'], $user['id'], (int) $value]);
            }
            break;
        case 'POST room':
            saveRoom();
            break;
        case 'POST room-delete':
            // Los muebles de esa habitación se quedan "sin habitación".
            run('DELETE FROM rooms WHERE id = ?', [(int) ($_POST['id'] ?? 0)]);
            break;
        default:
            fail('No encontrado.', 404);
    }
    respond(snapshot($user));
}

/* ---------- Datos ---------- */

function privateDir(): string
{
    static $dir = null;
    if ($dir === null) {
        $dir = getenv('ENCAJA_DATA') ?: defaultDir();
        if (!is_dir($dir . '/photos') && !@mkdir($dir . '/photos', 0700, true) && !is_dir($dir . '/photos')) {
            // Mejor parar que guardar las fotos donde la próxima actualización las borraría.
            error_log("Encaja: no se puede crear $dir");
            fail('El servidor no puede crear la carpeta «' . basename($dir) . '». Créala junto a public_html.', 500);
        }
    }
    return $dir;
}

function defaultDir(): string
{
    $position = strpos(__DIR__ . '/', '/public_html/');
    return $position === false ? __DIR__ . '/private' : substr(__DIR__, 0, $position) . '/encaja-datos';
}

function db(): PDO
{
    static $db = null;
    if ($db) {
        return $db;
    }
    // Nombre aleatorio: no se puede adivinar aunque el servidor ignorase .htaccess.
    $file = glob(privateDir() . '/encaja-*.sqlite')[0] ?? privateDir() . '/encaja-' . bin2hex(random_bytes(12)) . '.sqlite';
    $db = new PDO('sqlite:' . $file, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON');
    $db->exec(<<<SQL
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER, store TEXT NOT NULL DEFAULT '',
            url TEXT NOT NULL DEFAULT '', width REAL, depth REAL, height REAL, notes TEXT NOT NULL DEFAULT '',
            room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
            status TEXT NOT NULL DEFAULT 'candidato', photo TEXT NOT NULL,
            created_by INTEGER REFERENCES users(id), created_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS votes (
            item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            value INTEGER NOT NULL, PRIMARY KEY (item_id, user_id));
        SQL);
    return $db;
}

function run(string $sql, array $params = []): PDOStatement
{
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement;
}

function snapshot(array $user): array
{
    $votes = [];
    foreach (run('SELECT * FROM votes') as $v) {
        $votes[$v['item_id']][$v['user_id']] = (bool) $v['value'];
    }
    $items = run("SELECT id, name, price, store, url, width, depth, height, notes, room_id AS roomId,
        CASE status WHEN 'comprado' THEN 'comprado' ELSE 'candidato' END AS status, photo,
        created_by AS createdBy FROM items ORDER BY id DESC")->fetchAll();
    foreach ($items as &$item) {
        $item['votes'] = (object) ($votes[$item['id']] ?? []);
    }
    return [
        'me' => $user['id'],
        'users' => run('SELECT id, name FROM users ORDER BY id')->fetchAll(),
        'rooms' => run('SELECT id, name FROM rooms ORDER BY id')->fetchAll(),
        'items' => $items,
    ];
}

/* ---------- Acceso ---------- */

function hasUsers(): bool
{
    return (bool) run('SELECT 1 FROM users LIMIT 1')->fetchColumn();
}

/** El código vive en un .php que no imprime nada: solo se lee desde el hosting. */
function writeSetupCode(): string
{
    $file = privateDir() . '/codigo-de-instalacion.php';
    if (is_file($file) && preg_match('/CODIGO: (\w+)/', (string) file_get_contents($file), $m)) {
        return $m[1];
    }
    $code = strtoupper(bin2hex(random_bytes(5)));
    file_put_contents($file, "<?php exit; // CODIGO: $code\n", LOCK_EX);
    return $code;
}

function setup(): never
{
    throttle();
    if (!hash_equals(writeSetupCode(), strtoupper(text('code', 40)))) {
        recordFailure();
        fail('El código de instalación no es correcto.', 403);
    }
    $people = [];
    foreach ([1, 2] as $n) {
        $people[] = [
            username(text("username$n", 40)),
            required("name$n", 40, 'Falta un nombre.'),
            password((string) ($_POST["password$n"] ?? '')),
        ];
    }
    if ($people[0][0] === $people[1][0]) {
        fail('Los dos usuarios tienen que ser distintos.');
    }
    $db = db();
    $db->exec('BEGIN IMMEDIATE');
    if (hasUsers()) {
        $db->exec('ROLLBACK');
        fail('La app ya está configurada.', 409);
    }
    foreach ($people as $person) {
        run('INSERT INTO users (username, name, password) VALUES (?, ?, ?)', $person);
    }
    foreach (['Salón', 'Comedor', 'Dormitorio'] as $room) {
        run('INSERT INTO rooms (name) VALUES (?)', [$room]);
    }
    $db->exec('COMMIT');
    @unlink(privateDir() . '/codigo-de-instalacion.php');
    respond(['ok' => true]);
}

function login(): never
{
    throttle();
    $user = run('SELECT * FROM users WHERE username = ?', [mb_strtolower(text('username', 40))])->fetch();
    // Se comprueba siempre un hash para no revelar qué usuarios existen.
    $hash = $user['password'] ?? password_hash('x', PASSWORD_DEFAULT);
    if (!password_verify((string) ($_POST['password'] ?? ''), $hash) || !$user) {
        recordFailure();
        fail('Usuario o contraseña incorrectos.', 403);
    }
    run('DELETE FROM attempts WHERE ip = ?', [$_SERVER['REMOTE_ADDR'] ?? '']);
    run('DELETE FROM sessions WHERE expires < ?', [time()]);
    startSession((int) $user['id']);
    respond(snapshot($user));
}

function startSession(int $userId): void
{
    $token = bin2hex(random_bytes(32));
    $expires = time() + SESSION_DAYS * 86400;
    run('INSERT INTO sessions VALUES (?, ?, ?)', [hash('sha256', $token), $userId, $expires]);
    sessionCookie($token, $expires);
}

function currentUser(): ?array
{
    $token = $_COOKIE['encaja'] ?? '';
    if (!is_string($token) || $token === '') {
        return null;
    }
    return run('SELECT u.* FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ? AND s.expires > ?',
        [hash('sha256', $token), time()])->fetch() ?: null;
}

function sessionCookie(string $value, int $expires): void
{
    $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    setcookie('encaja', $value, ['expires' => $expires, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
}

function changePassword(array $user): void
{
    throttle();
    if (!password_verify((string) ($_POST['current'] ?? ''), $user['password'])) {
        recordFailure();
        fail('La contraseña actual no es correcta.', 403);
    }
    run('UPDATE users SET password = ? WHERE id = ?', [password((string) ($_POST['next'] ?? '')), $user['id']]);
    run('DELETE FROM sessions WHERE user_id = ?', [$user['id']]);
    startSession((int) $user['id']);
}

function throttle(): void
{
    run('DELETE FROM attempts WHERE at < ?', [time() - 900]);
    if (run('SELECT COUNT(*) FROM attempts WHERE ip = ?', [$_SERVER['REMOTE_ADDR'] ?? ''])->fetchColumn() >= 10) {
        fail('Demasiados intentos. Espera 15 minutos.', 429);
    }
}

function recordFailure(): void
{
    run('INSERT INTO attempts VALUES (?, ?)', [$_SERVER['REMOTE_ADDR'] ?? '', time()]);
}

function username(string $value): string
{
    $value = mb_strtolower($value);
    if (!preg_match('/^[a-z0-9._-]{2,40}$/', $value)) {
        fail('El usuario debe tener al menos 2 letras o números, sin espacios ni tildes.');
    }
    return $value;
}

function password(string $value): string
{
    if (mb_strlen($value) < 8 || strlen($value) > 72) {
        fail('La contraseña debe tener entre 8 y 72 caracteres.');
    }
    return password_hash($value, PASSWORD_DEFAULT);
}

/* ---------- Muebles ---------- */

function findItem(): array
{
    return run('SELECT * FROM items WHERE id = ?', [(int) ($_POST['id'] ?? 0)])->fetch()
        ?: fail('Ese mueble ya no existe.', 404);
}

function saveItem(array $user): int
{
    $old = ($_POST['id'] ?? '') !== '' ? findItem() : null;
    $url = text('url', 1000);
    if ($url !== '' && !preg_match('~^https?://[^\s]+$~i', $url)) {
        fail('El enlace debe empezar por https://');
    }
    $roomId = (int) ($_POST['roomId'] ?? 0);
    $data = [
        'name' => text('name', 80),
        'price' => number('price', 100_000_000, true),
        'store' => text('store', 80),
        'url' => $url,
        'width' => number('width', 10_000),
        'depth' => number('depth', 10_000),
        'height' => number('height', 10_000),
        'notes' => text('notes', 2000),
        'room_id' => run('SELECT id FROM rooms WHERE id = ?', [$roomId])->fetchColumn() ?: null,
    ];
    if ($data['name'] === '' && $url === '') {
        fail('Ponle un nombre o un enlace.');
    }
    $newPhoto = isset($_FILES['photo']) ? storePhoto() : null;
    if ($newPhoto) {
        $data['photo'] = $newPhoto;
    } elseif (!$old) {
        $data['photo'] = ''; // Sin foto: se puede añadir más tarde.
    }
    if ($old) {
        $set = implode(', ', array_map(fn ($column) => "$column = ?", array_keys($data)));
        run("UPDATE items SET $set WHERE id = ?", [...array_values($data), $old['id']]);
        if ($newPhoto) {
            removePhoto($old['photo']);
        }
        return (int) $old['id'];
    }
    $data += ['created_by' => $user['id'], 'created_at' => time()];
    run('INSERT INTO items (' . implode(', ', array_keys($data)) . ') VALUES (' . implode(', ', array_fill(0, count($data), '?')) . ')',
        array_values($data));
    return (int) db()->lastInsertId();
}

function saveRoom(): void
{
    $name = required('name', 30, 'Ponle un nombre a la habitación.');
    $id = (int) ($_POST['id'] ?? 0);
    if ($id) {
        run('UPDATE rooms SET name = ? WHERE id = ?', [$name, $id]);
    } else {
        run('INSERT INTO rooms (name) VALUES (?)', [$name]);
    }
}

/** La app manda la foto ya reducida (photo) y una miniatura (thumb), ambas JPEG. */
function storePhoto(): string
{
    foreach (['photo', 'thumb'] as $field) {
        $file = $_FILES[$field] ?? null;
        if (!$file || $file['error'] !== UPLOAD_ERR_OK || $file['size'] > MAX_PHOTO) {
            fail('No se ha podido subir la foto.');
        }
        if ((getimagesize($file['tmp_name'])[2] ?? null) !== IMAGETYPE_JPEG) {
            fail('La foto no tiene un formato válido.');
        }
    }
    $name = bin2hex(random_bytes(16));
    foreach (['photo' => '', 'thumb' => '-t'] as $field => $suffix) {
        if (!move_uploaded_file($_FILES[$field]['tmp_name'], privateDir() . "/photos/$name$suffix.jpg")) {
            throw new RuntimeException('No se puede guardar la foto');
        }
    }
    return $name;
}

function removePhoto(string $name): void
{
    if ($name === '') {
        return;
    }
    @unlink(privateDir() . "/photos/$name.jpg");
    @unlink(privateDir() . "/photos/$name-t.jpg");
}

function sendPhoto(): never
{
    $name = (string) ($_GET['f'] ?? '');
    $file = privateDir() . "/photos/$name.jpg";
    if (!preg_match('/^[a-f0-9]{32}(-t)?$/', $name) || !is_file($file)) {
        fail('No encontrado.', 404);
    }
    header('Content-Type: image/jpeg');
    header('Content-Length: ' . filesize($file));
    header('Cache-Control: private, max-age=31536000, immutable');
    readfile($file);
    exit;
}

/* ---------- Utilidades ---------- */

function text(string $key, int $max): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? mb_substr(trim($value), 0, $max) : '';
}

function required(string $key, int $max, string $message): string
{
    return text($key, $max) ?: fail($message);
}

function number(string $key, int $max, bool $integer = false): int|float|null
{
    $value = text($key, 20);
    if ($value === '') {
        return null;
    }
    if (!is_numeric($value) || $value < 0 || $value > $max) {
        fail('Revisa el precio y las medidas.');
    }
    return $integer ? (int) $value : (float) $value;
}

function fail(string $message, int $code = 400): never
{
    throw new ApiError($message, $code);
}

function respond(array $data, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
