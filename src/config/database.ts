import { readFileSync } from 'node:fs';

export function requiredEnv(name: string): string {
    const value = process.env[name];

    if (!value?.trim()) {
        throw new Error(`Missing environment variable: ${name}`);
    }

    return value;
}

function integerEnv(
    name: string,
    fallback: number,
    min: number,
    max: number,
): number {
    const value = Number(process.env[name] || fallback);

    if (!Number.isInteger(value) || value < min || value > max) {
        throw new Error(`Invalid environment variable: ${name}`);
    }

    return value;
}

export function databaseConfig() {
    const isDev = process.env.APP_ENV === 'dev';
    const sslMode = process.env.DB_SSL_MODE ||
        (isDev ? 'disable' : 'verify-full');

    if (!['disable', 'verify-full'].includes(sslMode)) {
        throw new Error('Invalid DB_SSL_MODE');
    }

    if (!isDev && sslMode !== 'verify-full') {
        throw new Error('Deployed environments require PostgreSQL TLS');
    }

    return {
        type: 'postgres' as const,
        host: requiredEnv('DB_HOST'),
        port: integerEnv('DB_PORT', 5432, 1, 65535),
        database: requiredEnv('DB_NAME'),
        schema: process.env.DB_SCHEMA || 'public',
        username: requiredEnv('DB_USERNAME'),
        password: requiredEnv('DB_PASSWORD'),
        synchronize: false,
        logging: false,

        ssl: sslMode === 'verify-full'
            ? {
                ca: readFileSync(
                    requiredEnv('DB_SSL_CA_PATH'),
                    'utf8',
                ),
                rejectUnauthorized: true,
            }
            : false,

        extra: {
            max: integerEnv('DB_POOL_SIZE', 4, 1, 10),
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
            keepAlive: true,
            application_name: process.env.DB_APPLICATION_NAME ||
                'ecommerce-backend',
        },
    };
}
