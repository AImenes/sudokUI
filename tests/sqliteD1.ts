/**
 * A database for the tests that is the real thing: SQLite (node:sqlite,
 * which Node carries), behind the slice of D1's binding the Worker uses
 * (worker/daily.ts, D1Like): prepare, bind and all, and batch, which runs
 * its statements in one transaction and undoes them all when one fails,
 * as D1 does, a SELECT among them giving its rows. The schema is whatever the test gives it: the migrations, or
 * none, for the Worker to make its own table. `failing` makes every
 * statement whose SQL it matches throw, as a database that cannot be read
 * or written does; `writes` counts the statements batch ran.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

export interface SqliteD1 {
  prepare(sql: string): SqliteStatement;
  batch(statements: SqliteStatement[]): Promise<{ results?: unknown[]; meta: { changes: number } }[]>;
  /** SQL that throws, while set */
  failing: RegExp | null;
  /** the statements batch has run */
  writes: string[];
  /** every row of a table, to look at */
  rows(table: string): Record<string, unknown>[];
}

interface SqliteStatement {
  bind(...values: unknown[]): SqliteStatement;
  all(): Promise<{ results: unknown[] }>;
  run(): { results?: unknown[]; meta: { changes: number } };
}

export function sqliteD1(migrations: string[] = []): SqliteD1 {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
  const sqlite = new DatabaseSync(':memory:');
  for (const file of migrations) sqlite.exec(new TextDecoder().decode(readFileSync(file)));
  const db: SqliteD1 = {
    failing: null,
    writes: [],
    prepare: (sql) => statement(sql),
    async batch(list) {
      sqlite.exec('BEGIN');
      try {
        const out = list.map((st) => st.run());
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    rows: (table) => sqlite.prepare(`SELECT * FROM ${table} ORDER BY 1`).all()
  };
  const check = (sql: string) => {
    if (db.failing?.test(sql)) throw new Error(`D1_ERROR: refused: ${sql.slice(0, 40)}`);
  };
  function statement(sql: string, args: unknown[] = []): SqliteStatement {
    return {
      bind: (...values) => statement(sql, values),
      async all() {
        check(sql);
        return { results: sqlite.prepare(sql).all(...args) };
      },
      run() {
        check(sql);
        // a read in a batch gives its rows, as D1's batch does, and is no write
        if (/^\s*SELECT/i.test(sql)) return { results: sqlite.prepare(sql).all(...args), meta: { changes: 0 } };
        db.writes.push(sql);
        return { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } };
      }
    };
  }
  return db;
}
