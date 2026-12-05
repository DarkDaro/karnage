#!/usr/bin/env python3
"""Пересчёт SHA256SUMS.txt для архивных снимков (TD-04).

Политика: манифест снимка обязан описывать фактическое содержимое этого
снимка. Если файлы внутри archive/<снимок>/ менялись легитимно (например,
чистка BOM 25.10.2026), манифест перегенерируется этим инструментом —
само содержимое снимка не правится.

Использование: python3 tools/write_archive_sums.py [--check]
    без флага      — перезаписать все SHA256SUMS.txt;
    --check        — только сообщить, какие манифесты устарели (код 1, если есть).

Формат строки совпадает с sha256sum: `<sha256>  <путь>` (два пробела),
пути — с прямыми слэшами, отсортированы по возрастанию; сам SHA256SUMS.txt
в манифест не входит.
"""

from __future__ import annotations

import argparse
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARCHIVE = ROOT / "archive"
SUMS_NAME = "SHA256SUMS.txt"


def compute(snapshot: Path) -> list[str]:
    lines = []
    for path in sorted(snapshot.rglob("*")):
        if not path.is_file() or path.name == SUMS_NAME:
            continue
        rel = path.relative_to(snapshot).as_posix()
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        lines.append(f"{digest}  {rel}")
    return lines


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="не перезаписывать, только проверить")
    options = parser.parse_args()

    if not ARCHIVE.is_dir():
        print("archive/ не найден — нечего проверять")
        return 0

    stale: list[str] = []
    for sums in sorted(ARCHIVE.rglob(SUMS_NAME)):
        snapshot = sums.parent
        actual = "\n".join(compute(snapshot)) + "\n"
        current = sums.read_bytes().decode("utf-8")
        if current == actual:
            print(f"ok       {sums.relative_to(ROOT)}")
        elif options.check:
            stale.append(str(sums.relative_to(ROOT)))
        else:
            sums.write_bytes(actual.encode("utf-8"))
            print(f"rewrite  {sums.relative_to(ROOT)}")

    if options.check and stale:
        print("устарели:", ", ".join(stale))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
