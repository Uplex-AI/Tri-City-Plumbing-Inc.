import { neon } from '@neondatabase/serverless';

export interface QueryResult {
  // Neon and the in-memory adapter both return driver rows. Call sites read columns directly.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rows: any[];
  rowCount: number;
}

export interface Queryable {
  query(text: string, params?: unknown[]): Promise<QueryResult>;
  connect(): Promise<{ query: Queryable['query']; release(): void }>;
}

export function createNeonQueryable(databaseUrl: string): Queryable {
  const sql = neon(databaseUrl);
  const query = async (text: string, params: unknown[] = []): Promise<QueryResult> => {
    const trimmed = text.trim();
    if (/^(BEGIN|COMMIT|ROLLBACK)\b/i.test(trimmed)) {
      return { rows: [], rowCount: 0 };
    }
    let statement = trimmed.replace(/;\s*$/, '');
    if (/^DELETE\s+/i.test(statement) && !/RETURNING/i.test(statement)) {
      statement += ' RETURNING 1';
    }
    const rows = (await sql.query(statement, params)) as QueryResult['rows'];
    const list = Array.isArray(rows) ? rows : [];
    return { rows: list, rowCount: list.length };
  };
  return {
    query,
    async connect() {
      return { query, release() {} };
    },
  };
}

export async function runSchema(db: Queryable, schemaSql: string): Promise<void> {
  const statements = schemaSql
    .split(/;\s*\n/)
    .map((statement) => statement.trim())
    .filter((statement) => statement && !statement.startsWith('--'));
  for (const statement of statements) {
    await db.query(statement);
  }
}
