import type { NextFunction, Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { infer as Infer } from 'zod';

import {
  ForbiddenError,
  UnauthorizedError,
} from '#src/common/classes/route-errors.ts';

import ChatMemberQuery from '../chatMembers/chatMember.query.ts';
import ChatMessageStore from './chat.message.store.ts';
import ChatQuery from './chat.query.ts';
import { ChatValidation } from './chat.validation.ts';

type AuthenticatedRequest<Params = ParamsDictionary, Body = unknown> = Request<
  Params,
  unknown,
  Body
> & { userId?: string };

type CreateChatBody = Infer<typeof ChatValidation.Create>;
type CreateGroupBody = Infer<typeof ChatValidation.GroupCreate>;
type RenameGroupBody = Infer<typeof ChatValidation.GroupName>;
type AddGroupMembersBody = Infer<typeof ChatValidation.GroupMembers>;
type SendMessageBody = Infer<typeof ChatValidation.SendMessage>;
type ReadMessageBody = Infer<typeof ChatValidation.ReadMessage>;
type LastSeenBody = Infer<typeof ChatValidation.LastSeen>;

function getAuthenticatedUserId(request: AuthenticatedRequest): string {
  if (!request.userId) throw new UnauthorizedError('Authentication required');
  return request.userId;
}

function assertActor(
  request: AuthenticatedRequest,
  requestedUserId: string,
): void {
  if (getAuthenticatedUserId(request) !== requestedUserId) {
    throw new ForbiddenError('You cannot act on behalf of another user');
  }
}

async function assertChatMember(chatId: string, userId: string): Promise<void> {
  if (!(await ChatMemberQuery.isMember(chatId, userId))) {
    throw new ForbiddenError('You are not a member of this chat');
  }
}

class ChatController {
  async create(
    this: void,
    req: AuthenticatedRequest<ParamsDictionary, CreateChatBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userAId, userBId } = req.body;
      const authenticatedUserId = getAuthenticatedUserId(req);

      if (authenticatedUserId !== userAId && authenticatedUserId !== userBId) {
        throw new ForbiddenError('You must be a participant in this chat');
      }

      const chat = await ChatQuery.create(userAId, userBId);
      res.status(201).json({ chatId: chat.id });
    } catch (error) {
      next(error);
    }
  }

  async createGroup(
    this: void,
    req: AuthenticatedRequest<ParamsDictionary, CreateGroupBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const creatorId = getAuthenticatedUserId(req);
      const chat = await ChatQuery.createGroup(
        creatorId,
        req.body.name,
        req.body.memberIds,
      );
      res.status(201).json({ chatId: chat.id });
    } catch (error) {
      next(error);
    }
  }

  async renameGroup(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }, RenameGroupBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const actorId = getAuthenticatedUserId(req);
      await ChatQuery.renameGroup(req.params.chatId, actorId, req.body.name);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async addGroupMembers(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }, AddGroupMembersBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const actorId = getAuthenticatedUserId(req);
      const addedUserIds = await ChatQuery.addGroupMembers(
        req.params.chatId,
        actorId,
        req.body.userIds,
      );
      res.status(200).json({ addedUserIds });
    } catch (error) {
      next(error);
    }
  }

  async removeGroupMember(
    this: void,
    req: AuthenticatedRequest<{ chatId: string; userId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const actorId = getAuthenticatedUserId(req);
      await ChatQuery.removeGroupMember(
        req.params.chatId,
        actorId,
        req.params.userId,
      );
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async leaveGroup(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthenticatedUserId(req);
      const result = await ChatQuery.leaveGroup(req.params.chatId, userId);
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  async sendMessage(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }, SendMessageBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { chatId } = req.params;
      const { senderId, text } = req.body;
      assertActor(req, senderId);
      await assertChatMember(chatId, senderId);
      const membersByChatId = await ChatMemberQuery.getMemberIdsByChatIds([
        chatId,
      ]);
      const recipientIds = (membersByChatId.get(chatId) ?? []).filter(
        (memberId) => memberId !== senderId,
      );

      const messageId = await ChatMessageStore.sendMessage(
        chatId,
        senderId,
        text,
        recipientIds,
      );
      res.status(201).json({ messageId });
    } catch (error) {
      next(error);
    }
  }

  async getMessages(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { chatId } = req.params;
      const userId = getAuthenticatedUserId(req);
      await assertChatMember(chatId, userId);
      const { limit } = ChatValidation.MessagesQuery.parse(req.query);
      const messages = await ChatMessageStore.getMessages(
        chatId,
        limit,
        userId,
      );
      res.status(200).json({ messages });
    } catch (error) {
      next(error);
    }
  }

  async markMessageRead(
    this: void,
    req: AuthenticatedRequest<
      { chatId: string; messageId: string },
      ReadMessageBody
    >,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { chatId, messageId } = req.params;
      const { userId } = req.body;
      assertActor(req, userId);
      await assertChatMember(chatId, userId);
      await ChatMessageStore.markRead(chatId, messageId, userId);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async updateLastSeen(
    this: void,
    req: AuthenticatedRequest<{ chatId: string }, LastSeenBody>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { chatId } = req.params;
      const { userId, messageId } = req.body;
      assertActor(req, userId);
      await assertChatMember(chatId, userId);
      await ChatMessageStore.updateLastSeen(chatId, messageId, userId);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }
}

export default new ChatController();
