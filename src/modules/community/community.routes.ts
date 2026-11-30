import { Router } from 'express';
import { communityController } from './community.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { standardRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Community Endpoints
router.post('/communities', authenticate, standardRateLimiter, (req, res, next) =>
  communityController.createCommunity(req, res, next)
);
router.get('/communities', (req, res, next) => communityController.listCommunities(req, res, next));
router.post('/communities/:id/join', authenticate, (req, res, next) =>
  communityController.joinCommunity(req, res, next)
);

// Posts Endpoints
router.post('/posts', authenticate, standardRateLimiter, (req, res, next) =>
  communityController.createPost(req, res, next)
);
router.get('/posts', (req, res, next) => communityController.listPosts(req, res, next));
router.get('/posts/:id', (req, res, next) => communityController.getPostById(req, res, next));

// Comments
router.post('/posts/:id/comments', authenticate, standardRateLimiter, (req, res, next) =>
  communityController.createComment(req, res, next)
);
router.get('/posts/:id/comments', (req, res, next) => communityController.listComments(req, res, next));

// Votes & Karma
router.post('/posts/:id/vote', authenticate, (req, res, next) => communityController.vote(req, res, next));

// Events & Meetups
router.post('/events', authenticate, standardRateLimiter, (req, res, next) =>
  communityController.createEvent(req, res, next)
);
router.post('/events/:id/register', authenticate, (req, res, next) =>
  communityController.registerForEvent(req, res, next)
);

export const communityRoutes = router;
