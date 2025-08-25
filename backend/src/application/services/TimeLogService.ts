import { AppDataSource } from '../../infrastructure/data-source';
import { TimeLog } from '../../interfaces/entities/TimeLog';
import { Category } from '../../interfaces/entities/Category';
import { User } from '../../interfaces/entities/User';
import dayjs from 'dayjs';

export class TimeLogService {
  private repo = AppDataSource.getRepository(TimeLog);
  private categoryRepo = AppDataSource.getRepository(Category);
  private userRepo = AppDataSource.getRepository(User);

  async start(userId: number, categoryId: number, description?: string) {
    // Pause currently running timer (if any)
    const currentRunning = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' as any } });
    if (currentRunning) {
      if (currentRunning.lastResumedAt) {
        const delta = Math.floor((Date.now() - new Date(currentRunning.lastResumedAt).getTime()) / 1000);
        currentRunning.accumulatedSeconds += delta;
      }
      currentRunning.status = 'paused';
      currentRunning.lastResumedAt = null;
      await this.repo.save(currentRunning);
    }

    // If there is a paused log for the target category, resume it; otherwise create a new one
    const existingPausedForCategory = await this.repo.findOne({
      where: { user: { id: userId }, category: { id: categoryId }, status: 'paused' as any },
      relations: ['category'],
    });
    if (existingPausedForCategory) {
      existingPausedForCategory.status = 'running';
      existingPausedForCategory.lastResumedAt = new Date();
      // If a new description is provided, update it (allow dynamic description when resuming)
      if (typeof description === 'string') {
        existingPausedForCategory.description = description;
      }
      return this.repo.save(existingPausedForCategory);
    }

    const user = await this.userRepo.findOneByOrFail({ id: userId });
    const category = await this.categoryRepo.findOneByOrFail({ id: categoryId });
    const now = new Date();
    const log = this.repo.create({
      user,
      category,
      startTime: now,
      endTime: null,
      description: description || null,
      status: 'running',
      accumulatedSeconds: 0,
      lastResumedAt: now,
    });
    return this.repo.save(log);
  }

  private async ensureNoActive(userId: number) {
    const active = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' as any } });
    if (active) throw new Error('Another timer is already running');
  }

  async pause(userId: number) {
    const log = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' as any } });
    if (!log) throw new Error('No running timer');
    if (log.lastResumedAt) {
      const delta = Math.floor((Date.now() - new Date(log.lastResumedAt).getTime()) / 1000);
      log.accumulatedSeconds += delta;
    }
    log.status = 'paused';
    log.lastResumedAt = null;
    return this.repo.save(log);
  }

  async resume(userId: number) {
    const log = await this.repo.findOne({ where: { user: { id: userId }, status: 'paused' as any } });
    if (!log) throw new Error('No paused timer');
    log.status = 'running';
    log.lastResumedAt = new Date();
    return this.repo.save(log);
  }

  async stop(userId: number, categoryId?: number) {
    let log: TimeLog | null = null;

    if (categoryId) {
      // Prefer running for that category, otherwise paused
      log = await this.repo.findOne({ where: { user: { id: userId }, category: { id: categoryId }, status: 'running' as any } });
      if (!log) {
        log = await this.repo.findOne({ where: { user: { id: userId }, category: { id: categoryId }, status: 'paused' as any } });
      }
    } else {
      // Fallback: any active timer (running preferred)
      log = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' as any } });
      if (!log) {
        log = await this.repo.findOne({ where: { user: { id: userId }, status: 'paused' as any } });
      }
    }

    if (!log) throw new Error('No active timer');
    if (log.status === 'running' && log.lastResumedAt) {
      const delta = Math.floor((Date.now() - new Date(log.lastResumedAt).getTime()) / 1000);
      log.accumulatedSeconds += delta;
    }
    log.status = 'stopped';
    log.endTime = new Date();
    log.lastResumedAt = null;
    return this.repo.save(log);
  }

  async getLogs(userId: number, from?: string, to?: string, categoryId?: number) {
    const qb = this.repo.createQueryBuilder('log')
      .leftJoinAndSelect('log.category', 'category')
      .where('log.userId = :userId', { userId });
    if (from) qb.andWhere('log.startTime >= :from', { from });
    if (to) qb.andWhere('log.startTime <= :to', { to });
    if (categoryId) qb.andWhere('log.categoryId = :categoryId', { categoryId });
    return qb.orderBy('log.startTime', 'DESC').getMany();
  }

  async summary(userId: number, period: 'daily' | 'weekly' | 'monthly') {
    const now = dayjs();
    let start: dayjs.Dayjs;
    if (period === 'daily') start = now.startOf('day');
    else if (period === 'weekly') start = now.startOf('week');
    else start = now.startOf('month');

    const logs = await this.repo.createQueryBuilder('log')
      .leftJoinAndSelect('log.category', 'category')
      .where('log.userId = :userId', { userId })
      .andWhere('log.startTime >= :start', { start: start.toDate() })
      .getMany();

    // accumulate seconds per category
    const result: Record<string, number> = {};
    for (const l of logs) {
      const secs = l.accumulatedSeconds + (l.status === 'running' && l.lastResumedAt ? Math.floor((Date.now() - new Date(l.lastResumedAt).getTime()) / 1000) : 0);
      const key = l.category.name;
      result[key] = (result[key] || 0) + secs;
    }
    return result;
  }
}
