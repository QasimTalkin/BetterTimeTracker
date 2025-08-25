import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { CategoryService } from '../../application/services/CategoryService';
import { TimeLogService } from '../../application/services/TimeLogService';
import { authMiddleware } from './middleware/auth';

const router = Router();
const authService = new AuthService();
const categoryService = new CategoryService();
const timeLogService = new TimeLogService();

// Auth
router.post('/auth/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const result = await authService.signup(username, email, password);
    res.json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message || 'Signup failed' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { identifier, password } = req.body; // identifier can be username or email
    const result = await authService.login(identifier, password);
    res.json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message || 'Login failed' });
  }
});

// Categories
router.get('/categories', authMiddleware, async (req, res) => {
  try {
    const cats = await categoryService.listForUser(req.userId!);
    res.json(cats);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/categories', authMiddleware, async (req, res) => {
  try {
    const { name } = req.body;
    const cat = await categoryService.createForUser(req.userId!, name);
    res.json(cat);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/categories/:id', authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await categoryService.deleteForUser(req.userId!, id);
    res.json(result);
  } catch (e: any) {
    // 409 for conflicts like existing logs; 400 otherwise
    const msg = e.message || 'Delete failed';
    const status = msg.includes('time logs') ? 409 : 400;
    res.status(status).json({ error: msg });
  }
});

// Timer
router.post('/timer/start', authMiddleware, async (req, res) => {
  try {
    const { categoryId, description } = req.body;
    const log = await timeLogService.start(req.userId!, Number(categoryId), description);
    res.json(log);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/timer/pause', authMiddleware, async (req, res) => {
  try {
    const log = await timeLogService.pause(req.userId!);
    res.json(log);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/timer/resume', authMiddleware, async (req, res) => {
  try {
    const log = await timeLogService.resume(req.userId!);
    res.json(log);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/timer/stop', authMiddleware, async (req, res) => {
  try {
    const { categoryId } = req.body || {};
    const log = await timeLogService.stop(req.userId!, categoryId ? Number(categoryId) : undefined);
    res.json(log);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Logs and summary
router.get('/logs', authMiddleware, async (req, res) => {
  try {
    const { from, to, categoryId } = req.query as any;
    const logs = await timeLogService.getLogs(req.userId!, from, to, categoryId ? Number(categoryId) : undefined);
    res.json(logs);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const period = (req.query.period as string) || 'daily';
    if (!['daily', 'weekly', 'monthly'].includes(period)) return res.status(400).json({ error: 'Invalid period' });
    const data = await timeLogService.summary(req.userId!, period as any);
    res.json(data);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

export default router;
