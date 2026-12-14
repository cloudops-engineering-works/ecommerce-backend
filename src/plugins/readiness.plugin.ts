import {
    Controller,
    Get,
    ServiceUnavailableException,
} from '@nestjs/common';

import {
    PluginCommonModule,
    TransactionalConnection,
    VendurePlugin,
} from '@vendure/core';

@Controller('health/ready')
class ReadinessController {
    constructor(
        private connection: TransactionalConnection,
    ) {}

    @Get()
    async readiness() {
        try {
            const rows =
                await this.connection.rawConnection.query(
                    'SELECT NOT pg_is_in_recovery() AS writable',
                );

            if (rows[0]?.writable !== true) {
                throw new Error('Database is read-only');
            }

            return { status: 'ok' };
        } catch {
            throw new ServiceUnavailableException(
                'Database unavailable',
            );
        }
    }
}

@VendurePlugin({
    imports: [PluginCommonModule],
    controllers: [ReadinessController],
    compatibility: '^3.8.0',
})
export class ReadinessPlugin {}
