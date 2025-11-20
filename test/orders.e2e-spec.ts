import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('OrdersController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/api/v1/orders (POST)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({
          restaurantId: 'restaurant-1',
          addressId: 'address-1',
          type: 'IMMEDIATE',
          items: [{ menuItemId: 'item-1', quantity: 2 }],
        })
        .expect(401);
    });
  });

  describe('/api/v1/orders (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer()).get('/api/v1/orders').expect(401);
    });
  });

  describe('/api/v1/orders/admin (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders/admin')
        .expect(401);
    });
  });

  describe('/api/v1/orders/:id (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders/test-order-id')
        .expect(401);
    });
  });

  describe('/api/v1/orders/:id/track (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/orders/test-order-id/track')
        .expect(401);
    });
  });

  describe('/api/v1/orders/:id/status (PUT)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .put('/api/v1/orders/test-order-id/status')
        .send({ status: 'CONFIRMED' })
        .expect(401);
    });
  });

  describe('/api/v1/orders/:id/cancel (PUT)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .put('/api/v1/orders/test-order-id/cancel')
        .expect(401);
    });
  });
});
