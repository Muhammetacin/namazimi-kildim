import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type {
  SqlParam,
  SqliteDriver,
  SqliteExecutor,
} from '../../src/infrastructure/storage/sqlite-storage';

let sqlJs: Promise<SqlJsStatic> | null = null;
const loadSqlJs = () => (sqlJs ??= initSqlJs());

/**
 * A tiny "file system" of SQLite database files backed by sql.js, used to
 * run the SQLite adapter against real SQLite semantics in Jest. Closing a
 * database writes its bytes back, so reopening behaves like an app restart.
 */
export type SqliteFiles = {
  open(name?: string): Promise<SqliteDriver & { raw: Database }>;
  files: Map<string, Uint8Array>;
};

function executor(db: Database): SqliteExecutor {
  return {
    async execAsync(source) {
      db.exec(source);
    },
    async runAsync(source, params: SqlParam[]) {
      db.run(source, params);
      return { changes: db.getRowsModified() };
    },
    async getAllAsync<T>(source: string, params: SqlParam[]) {
      const statement = db.prepare(source);
      try {
        statement.bind(params);
        const rows: T[] = [];
        while (statement.step()) rows.push(statement.getAsObject() as T);
        return rows;
      } finally {
        statement.free();
      }
    },
    async getFirstAsync<T>(source: string, params: SqlParam[]) {
      const rows = await this.getAllAsync<T>(source, params);
      return rows[0] ?? null;
    },
  };
}

export function createSqliteFiles(): SqliteFiles {
  const files = new Map<string, Uint8Array>();
  return {
    files,
    async open(name = 'test.db') {
      const SQL = await loadSqlJs();
      const db = new SQL.Database(files.get(name));
      const base = executor(db);
      let closed = false;
      return {
        ...base,
        raw: db,
        async withExclusiveTransactionAsync(task) {
          db.exec('BEGIN EXCLUSIVE');
          try {
            await task(base);
            db.exec('COMMIT');
          } catch (error) {
            db.exec('ROLLBACK');
            throw error;
          }
        },
        async closeAsync() {
          if (closed) return;
          closed = true;
          files.set(name, db.export());
          db.close();
        },
      };
    },
  };
}
