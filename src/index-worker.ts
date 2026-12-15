import { bootstrapWorker } from '@vendure/core';
import { config } from './vendure-config';

bootstrapWorker(config)
    .then(worker => worker.startJobQueue())
    .then(worker => worker.startHealthCheckServer({
        port: Number(process.env.WORKER_HEALTH_PORT || 3020),
        hostname: '0.0.0.0',
    }))
    .catch(error => {
        console.error('Vendure worker startup failed', error);
        process.exit(1);
    });
