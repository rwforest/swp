import Database from 'better-sqlite3';
import path from 'path';
import { runMigrations } from './migrations';

let db: Database.Database | null = null;

/**
 * Initialize the SQLite database connection.
 * Creates the database file if it doesn't exist and runs migrations.
 * @param dbPath - Absolute path to the SQLite database file
 */
export function initDatabase(dbPath: string): Database.Database {
    if (db) return db;

    db = new Database(dbPath);

    // Enable WAL mode for better concurrent read performance
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Run migrations
    runMigrations(db);

    return db;
}

/**
 * Get the active database instance.
 * @throws Error if database has not been initialized
 */
export function getDatabase(): Database.Database {
    if (!db) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return db;
}

/**
 * Close the database connection gracefully.
 */
export function closeDatabase(): void {
    if (db) {
        db.close();
        db = null;
    }
}

/**
 * Get the default database path for the application.
 * @param userDataPath - Electron app.getPath('userData')
 */
export function getDefaultDbPath(userDataPath: string): string {
    return path.join(userDataPath, 'swp-data.db');
}
