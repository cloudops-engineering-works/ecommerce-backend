import { runMigrations } from '@vendure/core';
import { config } from './vendure-config';

async function main() {
    console.log('Starting database migrations');

    await runMigrations(config);

    console.log('Database migrations completed');
}

main().catch(error => {
    console.error('Database migration failed', error);
    process.exit(1);
});
