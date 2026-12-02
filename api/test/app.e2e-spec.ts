import { ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { Role } from '../src/generated/prisma/enums.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

function createBookingMock() {
  return {
    findMany: vi.fn().mockResolvedValue([]),
    findFirst: vi.fn().mockResolvedValue({ id: 'existing-booking' }),
    create: vi.fn(),
  };
}

type BookingMock = ReturnType<typeof createBookingMock>;

describe('Library API (e2e)', () => {
  let app: INestApplication<App>;
  let booking: BookingMock;

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', 'e2e-only-test-secret-0123456789-abcdef');
    booking = createBookingMock();
    const $transaction = vi.fn(
      async (callback: (tx: { booking: BookingMock }) => Promise<unknown>) =>
        callback({ booking }),
    );
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        onModuleInit: vi.fn(),
        booking,
        $transaction,
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
    vi.unstubAllEnvs();
  });

  it('serves the API root', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('requires authentication and enforces patron and librarian roles', async () => {
    const jwt = app.get(JwtService);
    const patronToken = jwt.sign({
      sub: 'patron-1',
      email: 'patron@example.test',
      role: Role.PATRON,
    });
    const librarianToken = jwt.sign({
      sub: 'librarian-1',
      email: 'librarian@example.test',
      role: Role.LIBRARIAN,
    });

    await request(app.getHttpServer()).get('/bookings').expect(401);
    await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${librarianToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/admin/bookings')
      .set('Authorization', `Bearer ${patronToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${patronToken}`)
      .expect(200)
      .expect([]);
    await request(app.getHttpServer())
      .get('/admin/bookings')
      .set('Authorization', `Bearer ${librarianToken}`)
      .expect(200)
      .expect([]);
  });

  it('rejects a patron booking that overlaps an existing reservation', async () => {
    const token = app.get(JwtService).sign({
      sub: 'patron-1',
      email: 'patron@example.test',
      role: Role.PATRON,
    });
    const date = new Date(Date.now() + 86_400_000)
      .toISOString()
      .slice(0, 10);

    await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        spaceId: 'quiet-room',
        date,
        startTime: '09:00',
        endTime: '10:00',
      })
      .expect(409);

    expect(booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 'quiet-room',
        date: new Date(`${date}T00:00:00.000Z`),
        status: 'CONFIRMED',
        startTime: { lt: '10:00' },
        endTime: { gt: '09:00' },
      },
      select: { id: true },
    });
    expect(booking.create).not.toHaveBeenCalled();
  });
});
