import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'info', 'warn', 'error']
          : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('cleanDatabase is not allowed in production');
    }

    // Add tables in order respecting foreign key constraints
    const models = Reflect.ownKeys(this).filter((key) => {
      if (typeof key !== 'string') return false;
      if (key.startsWith('_') || key.startsWith('$')) return false;
      const value = this[key as keyof this];
      return (
        typeof value === 'object' && value !== null && 'deleteMany' in value
      );
    });

    return Promise.all(
      models.map((modelKey) => {
        const model = this[modelKey as keyof this] as {
          deleteMany: () => Promise<unknown>;
        };
        return model.deleteMany();
      }),
    );
  }
}
