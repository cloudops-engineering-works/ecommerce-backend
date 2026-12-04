import { bootstrapWorker } from '@vendure/core';
import { APP_SETTINGS, checkSettings } from './check-settings';
import { config } from './vendure-config';

checkSettings(APP_SETTINGS);

// The worker serves no other traffic, so this small endpoint is what the
// Kubernetes probes check. It listens on 0.0.0.0 because probes come from
// outside the pod: Vendure's default, localhost, would refuse them.
const healthCheckPort = +(process.env.WORKER_HEALTH_PORT || 3020);

bootstrapWorker(config)
    .then(worker => worker.startJobQueue())
    .then(worker => worker.startHealthCheckServer({ port: healthCheckPort, hostname: '0.0.0.0' }))
    .catch(err => {
        // Exit with an error code, so Kubernetes reports a crash and restarts
        // the pod, instead of seeing a container that finished successfully
        console.error(err);
        process.exit(1);
    });
