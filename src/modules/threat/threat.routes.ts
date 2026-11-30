import { Router } from 'express';
import { threatController } from './threat.controller';
import { authenticate, optionalAuthenticate, requireRoles } from '../../middleware/auth.middleware';
import { standardRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

// 1. Real-time Threat Assessment
router.post('/threat/assess', optionalAuthenticate, standardRateLimiter, (req, res, next) =>
  threatController.assessThreat(req, res, next)
);

// 2. Nearby Hazards & Assistance Amenities
router.get('/threat/nearby', optionalAuthenticate, standardRateLimiter, (req, res, next) =>
  threatController.getNearby(req, res, next)
);

// 3. Candidate Route Risk Comparison
router.post('/threat/routes', optionalAuthenticate, standardRateLimiter, (req, res, next) =>
  threatController.evaluateRoutes(req, res, next)
);

// 4. Proactive Safety Alerts
router.get('/threat/alerts', optionalAuthenticate, standardRateLimiter, (req, res, next) =>
  threatController.getAlerts(req, res, next)
);

// 5. Perceptual Feedback for Calibration (Requires authenticated user)
router.post('/threat/feedback', authenticate, standardRateLimiter, (req, res, next) =>
  threatController.recordFeedback(req, res, next)
);

// 6. Public Model Card Metadata & Invariants
router.get('/threat/model-info', standardRateLimiter, (req, res, next) =>
  threatController.getModelInfo(req, res, next)
);

// 7. Model Benchmark Summary
router.get('/threat/benchmark-summary', standardRateLimiter, (req, res, next) =>
  threatController.getBenchmarkSummary(req, res, next)
);

// 8. Admin: Dataset Ingestion Pipeline
router.post('/threat/ingest', authenticate, requireRoles(['admin']), (req, res, next) =>
  threatController.ingestDataset(req, res, next)
);

// 9. Admin: Quarantined Records
router.get('/threat/quarantine', authenticate, requireRoles(['admin']), (req, res, next) =>
  threatController.getQuarantineRecords(req, res, next)
);

// 10. Admin: Ingestion Audit Logs
router.get('/threat/ingestion-logs', authenticate, requireRoles(['admin']), (req, res, next) =>
  threatController.getIngestionLogs(req, res, next)
);

export const threatRoutes = router;
