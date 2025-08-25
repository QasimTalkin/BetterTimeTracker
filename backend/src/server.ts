import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import router from './interfaces/http/routes';
import { AppDataSource } from './infrastructure/data-source';
import { CategoryService } from './application/services/CategoryService';
import { User } from './interfaces/entities/User';
import { Category } from './interfaces/entities/Category';
import { TimeLog } from './interfaces/entities/TimeLog';
import bcrypt from 'bcryptjs';
import dayjs from 'dayjs';

dotenv.config();

async function seedSampleData() {
  const userRepo = AppDataSource.getRepository(User);
  const catRepo = AppDataSource.getRepository(Category);
  const logRepo = AppDataSource.getRepository(TimeLog);

  // Ensure demo user exists
  let user = await userRepo.findOne({ where: { username: 'qasim' } });
  if (!user) {
    const passwordHash = await bcrypt.hash('password', 10);
    user = userRepo.create({ username: 'qasim', email: 'qasim@example.com', passwordHash });
    user = await userRepo.save(user);
    console.log('[seed] Created demo user qasim (password: password)');
  }

  // Fetch default categories (global)
  const work = await catRepo.findOne({ where: { name: 'Work', user: null, isDeleted: false } as any });
  const learn = await catRepo.findOne({ where: { name: 'Learn', user: null, isDeleted: false } as any });
  const build = await catRepo.findOne({ where: { name: 'Build', user: null, isDeleted: false } as any });
  const fun = await catRepo.findOne({ where: { name: 'Fun', user: null, isDeleted: false } as any });

  if (!work || !learn || !build || !fun) {
    console.warn('[seed] Default categories not found; skipping sample logs');
    return;
  }

  // Target dates (use current year 2025 per task context)
  const dates = ['2025-08-21', '2025-08-22', '2025-08-23'];

  for (const d of dates) {
    const startOfDay = dayjs(d).startOf('day').toDate();
    const endOfDay = dayjs(d).endOf('day').toDate();

    // If there are already logs for this user on this day, skip to avoid duplicates
    const existing = await logRepo.createQueryBuilder('log')
      .where('log.userId = :uid', { uid: user.id })
      .andWhere('log.startTime BETWEEN :s AND :e', { s: startOfDay, e: endOfDay })
      .getCount();
    if (existing > 0) continue;

    // Seed a few sessions with realistic durations
    const sessions: Array<{ cat: Category; start: string; end: string; desc: string }>= [
      { cat: work,  start: `${d} 09:00`, end: `${d} 11:00`, desc: 'Deep work' },        // 2h
      { cat: learn, start: `${d} 11:30`, end: `${d} 12:30`, desc: 'Reading/Practice' }, // 1h
      { cat: build, start: `${d} 14:00`, end: `${d} 15:30`, desc: 'Feature coding' },   // 1.5h
      { cat: fun,   start: `${d} 20:00`, end: `${d} 20:30`, desc: 'Wind-down' },        // 0.5h
    ];

    for (const s of sessions) {
      const start = dayjs(s.start).toDate();
      const end = dayjs(s.end).toDate();
      const accumulatedSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
      const log = logRepo.create({
        user,
        category: s.cat,
        startTime: start,
        endTime: end,
        description: s.desc,
        status: 'stopped',
        accumulatedSeconds,
        lastResumedAt: null,
      });
      await logRepo.save(log);
    }
    console.log(`[seed] Inserted sample logs for ${d}`);
  }
}

async function bootstrap() {
  await AppDataSource.initialize();
  // seed default categories
  await new CategoryService().seedDefaults();
  // seed demo user and logs
  await seedSampleData();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', router);

  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
