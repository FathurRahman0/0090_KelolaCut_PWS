// Smoke test dokumentasi, chatbot, dan routing tanpa database sungguhan.
const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_DATABASE = 'test';
process.env.JWT_SECRET = 'test-only-secret';
process.env.JWT_REFRESH_SECRET = 'test-only-refresh-secret';
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-only-gemini-key';

let databaseCalls = 0;
const dbPath = require.resolve('../config/db');
require.cache[dbPath] = {
    id: dbPath, filename: dbPath, loaded: true,
    exports: async () => { databaseCalls++; }
};

const app = require('../index');
const apiRouter = require('../routes/api');

// Endpoint yang boleh diakses tanpa token
const PUBLIC_PATHS = ['/auth/register', '/auth/login', '/auth/refresh'];

test('Chatbot UI, Swagger, OpenAPI, JWT, role, dan kecocokan operasi dengan router', async () => {
    const server = app.listen(0, '127.0.0.1');
    try {
        await new Promise((resolve, reject) => {
            server.once('listening', resolve);
            server.once('error', reject);
        });
        const base = `http://127.0.0.1:${server.address().port}`;

        // Halaman utama chatbot & dokumentasi bisa dibuka tanpa login dan tanpa database
        const home = await fetch(base + '/');
        assert.equal(home.status, 200);
        assert.match(await home.text(), /KelolaCut/);

        const docs = await fetch(base + '/api-docs');
        assert.equal(docs.status, 200);
        assert.match(await docs.text(), /SwaggerUIBundle/);

        const response = await fetch(base + '/openapi.json');
        assert.equal(response.status, 200);
        const spec = await response.json();
        assert.equal(spec.openapi, '3.0.3');
        assert.equal(spec.servers[0].url, '/api');
        assert.equal(databaseCalls, 0);

        // Setiap route di router harus terdokumentasi, dan sebaliknya
        const actual = apiRouter.stack.filter(l => l.route).flatMap(l =>
            Object.keys(l.route.methods).map(m => `${m} ${l.route.path.replace(/:(\w+)/g, '{$1}')}`));
        const documented = Object.entries(spec.paths).flatMap(([p, ops]) =>
            Object.keys(ops).map(m => `${m} ${p}`));
        assert.deepEqual(documented.sort(), actual.sort());
        assert.equal(documented.length, 43);

        // Hanya register, login, dan refresh yang tanpa keamanan
        for (const [path, ops] of Object.entries(spec.paths)) {
            for (const op of Object.values(ops)) {
                assert.deepEqual(op.security, PUBLIC_PATHS.includes(path) ? [] : [{ bearerAuth: [] }], path);
            }
        }

        // Semua $ref harus menunjuk ke schema yang ada
        const verifyRefs = (v) => {
            if (!v || typeof v !== 'object') return;
            if (v.$ref) assert.ok(spec.components.schemas[v.$ref.split('/').pop()], v.$ref);
            for (const child of Object.values(v)) verifyRefs(child);
        };
        verifyRefs(spec);

        // Tanpa token -> 401
        const noToken = await fetch(base + '/api/barbers');
        assert.equal(noToken.status, 401);
        assert.equal((await noToken.json()).message, 'Authorization token tidak ditemukan.');
        assert.equal(databaseCalls, 1);

        // Token valid tetapi bukan owner -> 403 (role)
        const kasir = jwt.sign({ id_user: 1, email: 'k@x.com', role: 'kasir' }, process.env.JWT_SECRET);
        const forbidden = await fetch(base + '/api/dashboard', { headers: { Authorization: `Bearer ${kasir}` } });
        assert.equal(forbidden.status, 403);

        // Validasi input kosong -> 400
        const login = await fetch(base + '/api/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
        });
        assert.equal(login.status, 400);

        // Validasi payload chatbot kosong -> 400
        const emptyChat = await fetch(base + '/api/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
        });
        assert.equal(emptyChat.status, 400);
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
});