import { ForbiddenError, UnauthorizedError, } from '#src/common/classes/route-errors.ts';
import ChatMemberQuery from '../chatMembers/chatMember.query.ts';
import ChatMessageStore from './chat.message.store.ts';
import ChatQuery from './chat.query.ts';
import { ChatValidation } from './chat.validation.ts';
function getAuthenticatedUserId(request) {
    if (!request.userId)
        throw new UnauthorizedError('Authentication required');
    return request.userId;
}
function assertActor(request, requestedUserId) {
    if (getAuthenticatedUserId(request) !== requestedUserId) {
        throw new ForbiddenError('You cannot act on behalf of another user');
    }
}
async function assertChatMember(chatId, userId) {
    if (!(await ChatMemberQuery.isMember(chatId, userId))) {
        throw new ForbiddenError('You are not a member of this chat');
    }
}
class ChatController {
    async create(req, res, next) {
        try {
            const { userAId, userBId } = req.body;
            const authenticatedUserId = getAuthenticatedUserId(req);
            if (authenticatedUserId !== userAId && authenticatedUserId !== userBId) {
                throw new ForbiddenError('You must be a participant in this chat');
            }
            const chat = await ChatQuery.create(userAId, userBId);
            res.status(201).json({ chatId: chat.id });
        }
        catch (error) {
            next(error);
        }
    }
    async createGroup(req, res, next) {
        try {
            const creatorId = getAuthenticatedUserId(req);
            const chat = await ChatQuery.createGroup(creatorId, req.body.name, req.body.memberIds);
            res.status(201).json({ chatId: chat.id });
        }
        catch (error) {
            next(error);
        }
    }
    async renameGroup(req, res, next) {
        try {
            const actorId = getAuthenticatedUserId(req);
            await ChatQuery.renameGroup(req.params.chatId, actorId, req.body.name);
            res.status(200).json({ success: true });
        }
        catch (error) {
            next(error);
        }
    }
    async addGroupMembers(req, res, next) {
        try {
            const actorId = getAuthenticatedUserId(req);
            const addedUserIds = await ChatQuery.addGroupMembers(req.params.chatId, actorId, req.body.userIds);
            res.status(200).json({ addedUserIds });
        }
        catch (error) {
            next(error);
        }
    }
    async removeGroupMember(req, res, next) {
        try {
            const actorId = getAuthenticatedUserId(req);
            await ChatQuery.removeGroupMember(req.params.chatId, actorId, req.params.userId);
            res.status(200).json({ success: true });
        }
        catch (error) {
            next(error);
        }
    }
    async leaveGroup(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            const result = await ChatQuery.leaveGroup(req.params.chatId, userId);
            res.status(200).json({ success: true, ...result });
        }
        catch (error) {
            next(error);
        }
    }
    async sendMessage(req, res, next) {
        try {
            const { chatId } = req.params;
            const { senderId, text } = req.body;
            assertActor(req, senderId);
            await assertChatMember(chatId, senderId);
            const membersByChatId = await ChatMemberQuery.getMemberIdsByChatIds([
                chatId,
            ]);
            const recipientIds = (membersByChatId.get(chatId) ?? []).filter((memberId) => memberId !== senderId);
            const messageId = await ChatMessageStore.sendMessage(chatId, senderId, text, recipientIds);
            res.status(201).json({ messageId });
        }
        catch (error) {
            next(error);
        }
    }
    async getMessages(req, res, next) {
        try {
            const { chatId } = req.params;
            const userId = getAuthenticatedUserId(req);
            await assertChatMember(chatId, userId);
            const { limit } = ChatValidation.MessagesQuery.parse(req.query);
            const messages = await ChatMessageStore.getMessages(chatId, limit, userId);
            res.status(200).json({ messages });
        }
        catch (error) {
            next(error);
        }
    }
    async markMessageRead(req, res, next) {
        try {
            const { chatId, messageId } = req.params;
            const { userId } = req.body;
            assertActor(req, userId);
            await assertChatMember(chatId, userId);
            await ChatMessageStore.markRead(chatId, messageId, userId);
            res.status(200).json({ success: true });
        }
        catch (error) {
            next(error);
        }
    }
    async updateLastSeen(req, res, next) {
        try {
            const { chatId } = req.params;
            const { userId, messageId } = req.body;
            assertActor(req, userId);
            await assertChatMember(chatId, userId);
            await ChatMessageStore.updateLastSeen(chatId, messageId, userId);
            res.status(200).json({ success: true });
        }
        catch (error) {
            next(error);
        }
    }
}
export default new ChatController();
