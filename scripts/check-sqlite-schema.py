#!/usr/bin/env python3
"""Verify the app's SQLite database after a native smoke launch.

Usage: check-sqlite-schema.py DIRECTORY
DIRECTORY holds namazimi-kildim.db and optionally its -wal/-shm files. They are
copied first so the running app's files are never modified. Only the schema
is inspected; no record content is printed.
"""
import pathlib
import shutil
import sqlite3
import sys
import tempfile

NAME = "namazimi-kildim.db"
EXPECTED_VERSION = 1
EXPECTED_TABLES = {"prayer_records", "preferences", "schema_version"}

source = pathlib.Path(sys.argv[1])
if not (source / NAME).is_file():
    sys.exit(f"SQLite database {NAME} not found in {source}")

with tempfile.TemporaryDirectory() as tmp:
    for suffix in ("", "-wal", "-shm"):
        path = source / f"{NAME}{suffix}"
        if path.is_file():
            shutil.copy(path, pathlib.Path(tmp) / path.name)
    db = sqlite3.connect(pathlib.Path(tmp) / NAME)
    tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
    version = db.execute("SELECT version FROM schema_version WHERE id = 1").fetchone()
    db.close()

missing = EXPECTED_TABLES - tables
if missing:
    sys.exit(f"Missing tables: {sorted(missing)}")
if version is None or version[0] != EXPECTED_VERSION:
    sys.exit(f"Unexpected schema version: {version}")
print(f"SQLite schema OK: version {version[0]}, tables {sorted(tables)}")
