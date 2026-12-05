#!/usr/bin/env node
// Кроссплатформенный запуск Python-инструментов (TD-03): на Windows есть `py`,
// на Linux/macOS — `python3`; пробуем кандидатов по порядку.
// Использование: node tools/py.mjs <script.py> [args...]
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
if (argv.length === 0) {
  console.error('Использование: node tools/py.mjs <script.py> [args...]');
  process.exit(1);
}
const [scriptArg, ...rest] = argv;
// путь к скрипту задаётся от корня репозитория (tools/ лежит на уровень ниже)
const script = fileURLToPath(new URL(`../${scriptArg}`, import.meta.url));
const candidates = [
  ['python3'],
  ['python'],
  ['py', '-3.14'],
  ['py'],
];

let lastError = null;
for (const cmd of candidates) {
  const res = spawnSync(cmd[0], [...cmd.slice(1), script, ...rest], { stdio: 'inherit' });
  if (res.error && res.error.code === 'ENOENT') { // интерпретатора нет — пробуем следующий
    lastError = cmd[0];
    continue;
  }
  process.exit(res.status ?? 1);
}

console.error(`Не удалось запустить ${scriptArg}: не найден ни один интерпретатор (пробовали: ${candidates.map(c => c[0]).join(', ')}; последняя ошибка: ${lastError}).`);
console.error('Установите Python 3 и убедитесь, что он доступен в PATH.');
process.exit(1);
