import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AdminController (e2e)', () => {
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

  describe('/api/v1/admin/stats (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/stats')
        .expect(401);
    });

    it('should fail with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/stats')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('/api/v1/admin/pending-approvals (GET)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/pending-approvals')
        .expect(401);
    });
  });

  describe('/api/v1/admin/restaurants/:id/approve (POST)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/restaurants/test-id/approve')
        .expect(401);
    });
  });

  describe('/api/v1/admin/restaurants/:id/reject (POST)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/restaurants/test-id/reject')
        .send({ reason: 'Test rejection' })
        .expect(401);
    });
  });

  describe('/api/v1/admin/drivers/:id/approve (POST)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/drivers/test-id/approve')
        .expect(401);
    });
  });

  describe('/api/v1/admin/drivers/:id/reject (POST)', () => {
    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/drivers/test-id/reject')
        .send({ reason: 'Test rejection' })
        .expect(401);
    });
  });
});
