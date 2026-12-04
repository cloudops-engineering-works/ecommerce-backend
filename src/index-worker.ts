import { bootstrapWorker } from '@vendure/core';
import { APP_SETTINGS, checkSettings } from './check-settings';
import { config } from './vendure-config';

checkSettings(APP_SETTINGS);

bootstrapWorker(config)
    .then(worker => worker.startJobQueue())
    .catch(err => {
        // Exit with an error code, so Kubernetes reports a crash and restarts
        // the pod, instead of seeing a container that finished successfully
        console.error(err);
        process.exit(1);
    });
