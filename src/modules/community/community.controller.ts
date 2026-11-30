import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../types/api.types';
import { communityService } from './community.service';
import {
  createCommunitySchema,
  createPostSchema,
  createCommentSchema,
  voteSchema,
  createEventSchema,
} from '../../validators/community.validator';
import { successResponse } from '../../utils/response';
import { UnauthorizedError } from '../../utils/errors';

export class CommunityController {
  async createCommunity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const validated = createCommunitySchema.parse(req.body);
      const community = await communityService.createCommunity(req.user.uid, validated);
      successResponse(res, community, 201, 'Community created successfully');
    } catch (error) {
      next(error);
    }
  }

  async listCommunities(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const search = req.query.search as string | undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const communities = await communityService.listCommunities(search, limit);
      successResponse(res, communities, 200, 'Communities retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async joinCommunity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const { id } = req.params;
      await communityService.joinCommunity(req.user.uid, id);
      successResponse(res, null, 200, 'Joined community successfully');
    } catch (error) {
      next(error);
    }
  }

  async createPost(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const validated = createPostSchema.parse(req.body);
      const post = await communityService.createPost(req.user.uid, validated);
      successResponse(res, post, 201, 'Post created successfully');
    } catch (error) {
      next(error);
    }
  }

  async listPosts(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const communityId = req.query.communityId as string | undefined;
      const sortBy = (req.query.sortBy as 'newest' | 'top') || 'newest';
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const isMod = req.user?.roles.includes('moderator') || req.user?.roles.includes('admin');

      const posts = await communityService.listPosts(communityId, sortBy, limit, req.user?.uid, isMod);
      successResponse(res, posts, 200, 'Posts retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getPostById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const isMod = req.user?.roles.includes('moderator') || req.user?.roles.includes('admin');
      const post = await communityService.getPostById(id, req.user?.uid, isMod);
      successResponse(res, post, 200, 'Post retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createComment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const { id } = req.params;
      const validated = createCommentSchema.parse(req.body);
      const comment = await communityService.createComment(req.user.uid, id, validated);
      successResponse(res, comment, 201, 'Comment added successfully');
    } catch (error) {
      next(error);
    }
  }

  async listComments(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const comments = await communityService.listComments(id);
      successResponse(res, comments, 200, 'Comments retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async vote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const { id } = req.params;
      const validated = voteSchema.parse(req.body);
      const result = await communityService.vote(req.user.uid, id, validated.targetType, validated.voteType);
      successResponse(res, result, 200, 'Vote recorded successfully');
    } catch (error) {
      next(error);
    }
  }

  async createEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const validated = createEventSchema.parse(req.body);
      const event = await communityService.createEvent(req.user.uid, validated);
      successResponse(res, event, 201, 'Event created successfully');
    } catch (error) {
      next(error);
    }
  }

  async registerForEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required');
      const { id } = req.params;
      await communityService.registerForEvent(req.user.uid, id);
      successResponse(res, null, 200, 'Registered for event successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const communityController = new CommunityController();
