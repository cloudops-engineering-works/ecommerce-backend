import {
    configureS3AssetStorage,
} from '@vendure/asset-server-plugin';

import {
    fromNodeProviderChain,
} from '@aws-sdk/credential-providers';

import { requiredEnv } from './database';

export function assetStorageFactory() {
    const isDev = process.env.APP_ENV === 'dev';
    const bucket = process.env.S3_BUCKET;

    if (!bucket) {
        if (!isDev) {
            throw new Error(
                'Deployed environments require S3 asset storage',
            );
        }

        return undefined;
    }

    return configureS3AssetStorage({
        bucket,
        credentials: fromNodeProviderChain(),

        nativeS3Configuration: {
            region: requiredEnv('AWS_REGION'),
        },
    });
}
