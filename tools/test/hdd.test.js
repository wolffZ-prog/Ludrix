'use strict';
// Escrita em disco: buffer de download e gravação de JSON só quando o conteúdo muda.
// Usa o código compilado em dist/. Rodar: npm run build && node --test tools/test/hdd.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const { bufWriter } = require(path.join(ROOT, 'dist', 'main', 'bufwrite.js'));
const util = require(path.join(ROOT, 'dist', 'main', 'util.js'));

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-hdd-'));

test('buffer grava todos os pedaços na ordem, depois do flush', () => {
    const dir = tmp();
    const f = path.join(dir, 'x.bin');
    const fd = fs.openSync(f, 'w');
    const w = bufWriter(fd);
    const parts = [Buffer.from('abc'), Buffer.alloc(5 * 1024 * 1024, 7), Buffer.from('fim')];
    for (const p of parts) w.write(p);
    w.flush();
    fs.closeSync(fd);
    const all = Buffer.concat(parts);
    assert.equal(fs.statSync(f).size, all.length);
    assert.ok(fs.readFileSync(f).equals(all));
});

test('buffer não grava nada antes do limite nem sem flush', () => {
    const dir = tmp();
    const f = path.join(dir, 'y.bin');
    const fd = fs.openSync(f, 'w');
    const w = bufWriter(fd);
    w.write(Buffer.from('pequeno'));
    assert.equal(fs.statSync(f).size, 0);
    w.flush();
    fs.closeSync(fd);
    assert.equal(fs.readFileSync(f, 'utf8'), 'pequeno');
});

test('writeJson não regrava quando o conteúdo é igual', () => {
    const dir = tmp();
    const f = path.join(dir, 'config.json');
    util.writeJson(f, { a: 1 });
    const before = fs.statSync(f).mtimeMs;
    const later = new Date(Date.now() + 5000);
    fs.utimesSync(f, later, later);
    util.writeJson(f, { a: 1 });
    assert.ok(Math.abs(fs.statSync(f).mtimeMs - later.getTime()) < 2, 'arquivo foi regravado sem mudança');
    assert.ok(before);
    assert.equal(fs.existsSync(f + '.bak'), false, 'não deve criar .bak sem mudança');
});

test('writeJson grava mudança e guarda .bak da versão anterior', () => {
    const dir = tmp();
    const f = path.join(dir, 'library.json');
    util.writeJson(f, { a: 1 });
    util.writeJson(f, { a: 2 });
    assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), { a: 2 });
    assert.deepEqual(JSON.parse(fs.readFileSync(f + '.bak', 'utf8')), { a: 1 });
});

test('writeJson regrava se o arquivo foi alterado por fora', () => {
    const dir = tmp();
    const f = path.join(dir, 'config.json');
    util.writeJson(f, { a: 1 });
    fs.writeFileSync(f, '{"a":9}', 'utf8');
    util.writeJson(f, { a: 1 });
    assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), { a: 1 });
});

test('writeTextIfChanged cria a pasta, não regrava texto igual e não deixa .tmp', () => {
    const { writeTextIfChanged } = require(path.join(ROOT, 'dist', 'main', 'util.js'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-wtc-'));
    const f = path.join(dir, 'sub', 'a.json');
    assert.equal(writeTextIfChanged(f, '{"a":1}'), true);
    assert.equal(fs.readFileSync(f, 'utf8'), '{"a":1}');
    const m1 = fs.statSync(f).mtimeMs;
    assert.equal(writeTextIfChanged(f, '{"a":1}'), false);
    assert.ok(Math.abs(fs.statSync(f).mtimeMs - m1) < 2, 'regravou texto igual');
    assert.equal(writeTextIfChanged(f, '{"a":2}'), true);
    assert.equal(fs.readFileSync(f, 'utf8'), '{"a":2}');
    assert.deepEqual(fs.readdirSync(path.dirname(f)).filter((n) => n.endsWith('.tmp')), []);
});
