/**
 * Stops the process with a clear message when a setting that a deployed
 * environment needs is missing, invalid or still has its example value.
 *
 * The entry points (server, worker, migration runner) call it, not
 * vendure-config.ts: the dashboard build also loads vendure-config.ts, and the
 * build has none of these settings. It is skipped in local development
 * (APP_ENV=dev), where the defaults are fine.
 */

export const DATABASE_SETTINGS = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USERNAME', 'DB_PASSWORD'];

export const APP_SETTINGS = [
    ...DATABASE_SETTINGS,
    'COOKIE_SECRET',
    'SUPERADMIN_USERNAME',
    'SUPERADMIN_PASSWORD',
    'STOREFRONT_URL',
    // Without it, image URLs use whatever address a request came in on, such
    // as the backend's internal Service address, which browsers cannot open
    'ASSET_URL_PREFIX',
];

// The placeholder that .env.example uses for secrets
const EXAMPLE_VALUE = 'change-me';

const setting = (name: string): string | undefined => process.env[name];

export function checkSettings(names: string[]): void {
    if (setting('APP_ENV') === 'dev') {
        return;
    }

    const problems: string[] = [];
    for (const name of names) {
        const value = setting(name);
        if (!value) {
            problems.push(`${name} is not set`);
        } else if (value === EXAMPLE_VALUE) {
            problems.push(`${name} still has the example value "${EXAMPLE_VALUE}"`);
        }
    }

    const dbPort = setting('DB_PORT');
    if (names.includes('DB_PORT') && dbPort && !/^\d+$/.test(dbPort)) {
        problems.push(`DB_PORT must be a number, not "${dbPort}"`);
    }

    // Vendure adds paths straight after the prefix, so without the final "/"
    // URLs come out as .../assetspreview/...
    const assetUrlPrefix = setting('ASSET_URL_PREFIX');
    if (names.includes('ASSET_URL_PREFIX') && assetUrlPrefix && !/^https?:\/\/[^/]+\/(.*\/)?$/.test(assetUrlPrefix)) {
        problems.push(
            `ASSET_URL_PREFIX must be a full URL ending in "/", such as https://shop.example.com/assets/ (got "${assetUrlPrefix}")`,
        );
    }

    if (problems.length > 0) {
        console.error(`Cannot start: settings are missing or invalid:\n  - ${problems.join('\n  - ')}`);
        process.exit(1);
    }
}
