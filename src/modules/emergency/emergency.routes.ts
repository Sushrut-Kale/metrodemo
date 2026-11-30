import { Router } from 'express';
import { emergencyController } from './emergency.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { strictRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

router.use(authenticate);

// Safety Sessions
router.post('/safety/sessions', (req, res, next) =>
  emergencyController.startSafetySession(req, res, next)
);
router.post('/safety/sessions/:id/heartbeat', (req, res, next) =>
  emergencyController.recordHeartbeat(req, res, next)
);
router.post('/safety/sessions/:id/checkin', (req, res, next) =>
  emergencyController.checkin(req, res, next)
);
router.post('/safety/sessions/:id/end', (req, res, next) =>
  emergencyController.endSafetySession(req, res, next)
);

// Emergency SOS (Protected by strict rate limiter to safeguard against abuse while permitting rapid alerts)
router.post('/sos', strictRateLimiter, (req, res, next) =>
  emergencyController.triggerSOS(req, res, next)
);
router.get('/sos/:id', (req, res, next) => emergencyController.getAlertById(req, res, next));
router.post('/sos/:id/acknowledge', (req, res, next) =>
  emergencyController.acknowledgeAlert(req, res, next)
);

export const emergencyRoutes = router;
