import { getDatabase } from '../connection';
import bcrypt from 'bcryptjs';
import type { User, CreateUserInput, UserRole } from '@swp/types';

interface UserRow {
    id: number;
    username: string;
    password_hash: string;
    display_name: string;
    role: string;
    created_at: string;
    updated_at: string;
}

function mapRow(row: UserRow): User {
    return {
        id: row.id,
        username: row.username,
        displayName: row.display_name,
        role: row.role as UserRole,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

/** Repository for user CRUD operations */
export const UserRepository = {
    /** Find user by ID */
    findById(id: number): User | null {
        const row = getDatabase().prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
        return row ? mapRow(row) : null;
    },

    /** Find user by username */
    findByUsername(username: string): User | null {
        const row = getDatabase().prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined;
        return row ? mapRow(row) : null;
    },

    /** Create a new user with hashed password */
    create(input: CreateUserInput): User {
        const hash = bcrypt.hashSync(input.password, 10);
        const result = getDatabase().prepare(
            'INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)'
        ).run(input.username, hash, input.displayName, input.role);
        return this.findById(Number(result.lastInsertRowid))!;
    },

    /** Verify password for authentication */
    verifyPassword(username: string, password: string): User | null {
        const row = getDatabase().prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined;
        if (!row) return null;
        if (!bcrypt.compareSync(password, row.password_hash)) return null;
        return mapRow(row);
    },

    /** List all users */
    findAll(): User[] {
        const rows = getDatabase().prepare('SELECT * FROM users ORDER BY created_at DESC').all() as UserRow[];
        return rows.map(mapRow);
    },

    /** Count users */
    count(): number {
        const result = getDatabase().prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
        return result.cnt;
    },
};
