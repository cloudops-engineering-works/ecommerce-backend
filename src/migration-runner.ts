import { runMigrations } from '@vendure/core';
import { checkSettings, DATABASE_SETTINGS } from './check-settings';
import { config } from './vendure-config';

checkSettings(DATABASE_SETTINGS);

// Runs the pending database migrations and exits. Meant to run once per
// deploy, as a Kubernetes Job, before new server pods start.
//
// When a migration fails, runMigrations() does not throw: it logs the error
// and sets process.exitCode to 1. process.exit() without an argument keeps
// that code, so the Job fails and the rollout stops instead of reporting
// success.
runMigrations(config)
    .then(() => process.exit())
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
