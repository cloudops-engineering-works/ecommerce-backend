import { bootstrap, runMigrations } from '@vendure/core';
import { APP_SETTINGS, checkSettings } from './check-settings';
import { config } from './vendure-config';

checkSettings(APP_SETTINGS);

// Deployed, migrations run once per deploy in their own Job
// (dist/migration-runner.js) before new server pods start. If every pod ran
// them too, pods starting together would race on the same migration.
// In local development (APP_ENV=dev) the server still runs them itself.
const runMigrationsOnStart = process.env.APP_ENV === 'dev';

(runMigrationsOnStart ? runMigrations(config) : Promise.resolve([]))
    .then(() => bootstrap(config))
    .catch(err => {
        // Exit with an error code, so Kubernetes reports a crash and restarts
        // the pod, instead of seeing a container that finished successfully
        console.error(err);
        process.exit(1);
    });
