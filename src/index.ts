import { bootstrap } from '@vendure/core';
import { config } from './vendure-config';

bootstrap(config)
    .then(app => {
        app.enableShutdownHooks();
    })
    .catch(error => {
        console.error('Vendure API startup failed', error);
        process.exit(1);
    });
