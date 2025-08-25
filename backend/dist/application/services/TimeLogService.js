"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TimeLogService = void 0;
const data_source_1 = require("../../infrastructure/data-source");
const TimeLog_1 = require("../../interfaces/entities/TimeLog");
const Category_1 = require("../../interfaces/entities/Category");
const User_1 = require("../../interfaces/entities/User");
const dayjs_1 = __importDefault(require("dayjs"));
class TimeLogService {
    constructor() {
        this.repo = data_source_1.AppDataSource.getRepository(TimeLog_1.TimeLog);
        this.categoryRepo = data_source_1.AppDataSource.getRepository(Category_1.Category);
        this.userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    }
    async start(userId, categoryId, description) {
        await this.ensureNoActive(userId);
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
    async ensureNoActive(userId) {
        const active = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' } });
        if (active)
            throw new Error('Another timer is already running');
    }
    async pause(userId) {
        const log = await this.repo.findOne({ where: { user: { id: userId }, status: 'running' } });
        if (!log)
            throw new Error('No running timer');
        if (log.lastResumedAt) {
            const delta = Math.floor((Date.now() - new Date(log.lastResumedAt).getTime()) / 1000);
            log.accumulatedSeconds += delta;
        }
        log.status = 'paused';
        log.lastResumedAt = null;
        return this.repo.save(log);
    }
    async resume(userId) {
        const log = await this.repo.findOne({ where: { user: { id: userId }, status: 'paused' } });
        if (!log)
            throw new Error('No paused timer');
        log.status = 'running';
        log.lastResumedAt = new Date();
        return this.repo.save(log);
    }
    async stop(userId) {
        const log = await this.repo.findOne({ where: [
                { user: { id: userId }, status: 'running' },
                { user: { id: userId }, status: 'paused' },
            ] });
        if (!log)
            throw new Error('No active timer');
        if (log.status === 'running' && log.lastResumedAt) {
            const delta = Math.floor((Date.now() - new Date(log.lastResumedAt).getTime()) / 1000);
            log.accumulatedSeconds += delta;
        }
        log.status = 'stopped';
        log.endTime = new Date();
        log.lastResumedAt = null;
        return this.repo.save(log);
    }
    async getLogs(userId, from, to, categoryId) {
        const qb = this.repo.createQueryBuilder('log')
            .leftJoinAndSelect('log.category', 'category')
            .where('log.userId = :userId', { userId });
        if (from)
            qb.andWhere('log.startTime >= :from', { from });
        if (to)
            qb.andWhere('log.startTime <= :to', { to });
        if (categoryId)
            qb.andWhere('log.categoryId = :categoryId', { categoryId });
        return qb.orderBy('log.startTime', 'DESC').getMany();
    }
    async summary(userId, period) {
        const now = (0, dayjs_1.default)();
        let start;
        if (period === 'daily')
            start = now.startOf('day');
        else if (period === 'weekly')
            start = now.startOf('week');
        else
            start = now.startOf('month');
        const logs = await this.repo.createQueryBuilder('log')
            .leftJoinAndSelect('log.category', 'category')
            .where('log.userId = :userId', { userId })
            .andWhere('log.startTime >= :start', { start: start.toDate() })
            .getMany();
        // accumulate seconds per category
        const result = {};
        for (const l of logs) {
            const secs = l.accumulatedSeconds + (l.status === 'running' && l.lastResumedAt ? Math.floor((Date.now() - new Date(l.lastResumedAt).getTime()) / 1000) : 0);
            const key = l.category.name;
            result[key] = (result[key] || 0) + secs;
        }
        return result;
    }
}
exports.TimeLogService = TimeLogService;
