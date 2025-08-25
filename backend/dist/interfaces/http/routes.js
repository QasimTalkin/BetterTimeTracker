"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AuthService_1 = require("../../application/services/AuthService");
const CategoryService_1 = require("../../application/services/CategoryService");
const TimeLogService_1 = require("../../application/services/TimeLogService");
const auth_1 = require("./middleware/auth");
const router = (0, express_1.Router)();
const authService = new AuthService_1.AuthService();
const categoryService = new CategoryService_1.CategoryService();
const timeLogService = new TimeLogService_1.TimeLogService();
// Auth
router.post('/auth/signup', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const result = await authService.signup(username, email, password);
        res.json(result);
    }
    catch (e) {
        res.status(400).json({ error: e.message || 'Signup failed' });
    }
});
router.post('/auth/login', async (req, res) => {
    try {
        const { identifier, password } = req.body; // identifier can be username or email
        const result = await authService.login(identifier, password);
        res.json(result);
    }
    catch (e) {
        res.status(400).json({ error: e.message || 'Login failed' });
    }
});
// Categories
router.get('/categories', auth_1.authMiddleware, async (req, res) => {
    try {
        const cats = await categoryService.listForUser(req.userId);
        res.json(cats);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
router.post('/categories', auth_1.authMiddleware, async (req, res) => {
    try {
        const { name } = req.body;
        const cat = await categoryService.createForUser(req.userId, name);
        res.json(cat);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
// Timer
router.post('/timer/start', auth_1.authMiddleware, async (req, res) => {
    try {
        const { categoryId, description } = req.body;
        const log = await timeLogService.start(req.userId, Number(categoryId), description);
        res.json(log);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
router.post('/timer/pause', auth_1.authMiddleware, async (req, res) => {
    try {
        const log = await timeLogService.pause(req.userId);
        res.json(log);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
router.post('/timer/resume', auth_1.authMiddleware, async (req, res) => {
    try {
        const log = await timeLogService.resume(req.userId);
        res.json(log);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
router.post('/timer/stop', auth_1.authMiddleware, async (req, res) => {
    try {
        const log = await timeLogService.stop(req.userId);
        res.json(log);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
// Logs and summary
router.get('/logs', auth_1.authMiddleware, async (req, res) => {
    try {
        const { from, to, categoryId } = req.query;
        const logs = await timeLogService.getLogs(req.userId, from, to, categoryId ? Number(categoryId) : undefined);
        res.json(logs);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
router.get('/summary', auth_1.authMiddleware, async (req, res) => {
    try {
        const period = req.query.period || 'daily';
        if (!['daily', 'weekly', 'monthly'].includes(period))
            return res.status(400).json({ error: 'Invalid period' });
        const data = await timeLogService.summary(req.userId, period);
        res.json(data);
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.default = router;
