/** User roles for role-based access control */
export type UserRole = 'admin' | 'staff';

/** User account */
export interface User {
    id: number;
    username: string;
    displayName: string;
    role: UserRole;
    createdAt: string;
    updatedAt: string;
}

/** Registration input */
export interface CreateUserInput {
    username: string;
    password: string;
    displayName: string;
    role: UserRole;
}

/** Login input */
export interface LoginInput {
    username: string;
    password: string;
}

/** Auth session */
export interface AuthSession {
    user: User;
    token: string;
}
