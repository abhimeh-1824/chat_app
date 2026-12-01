import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { BadRequestError, ForbiddenError, InternalServerError, NotFoundError, } from '#src/common/classes/route-errors.ts';
import Database from '#src/db/sql.db.ts';
import { users } from '#src/user/user.model.ts';
import { chatMembers } from '../chatMembers/chatMember.model.ts';
import ChatMemberQuery from '../chatMembers/chatMember.query.ts';
import { chats } from './chat.model.ts';
const MAX_GROUP_MEMBERS = 50;
async function lockGroup(transaction, chatId) {
    const [chat] = await transaction
        .select()
        .from(chats)
        .where(eq(chats.id, chatId))
        .for('update')
        .limit(1);
    if (!chat)
        throw new NotFoundError('Chat not found');
    if (chat.type !== 'group')
        throw new BadRequestError('Chat is not a group');
    return chat;
}
async function assertGroupAdmin(transaction, chatId, userId) {
    const [membership] = await transaction
        .select({ isAdmin: chatMembers.isAdmin })
        .from(chatMembers)
        .where(and(eq(chatMembers.chatId, chatId), eq(chatMembers.userId, userId)))
        .limit(1);
    if (!membership?.isAdmin) {
        throw new ForbiddenError('Only group admins can manage this group');
    }
}
async function create(userAId, userBId) {
    if (userAId === userBId) {
        throw new BadRequestError('A chat requires two distinct users');
    }
    const [firstUserId, secondUserId] = [userAId, userBId].sort();
    const lockKey = `${firstUserId}:${secondUserId}`;
    return Database.getDatabase().transaction(async (transaction) => {
        await transaction.execute(sql `SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
        const [existingChat] = await transaction
            .select({ chatId: chatMembers.chatId })
            .from(chatMembers)
            .innerJoin(chats, eq(chatMembers.chatId, chats.id))
            .where(eq(chats.type, 'direct'))
            .groupBy(chatMembers.chatId)
            .having(sql `count(*) = 2 AND count(*) FILTER (WHERE ${chatMembers.userId} IN (${firstUserId}::uuid, ${secondUserId}::uuid)) = 2`)
            .limit(1);
        if (existingChat) {
            const [chat] = await transaction
                .select()
                .from(chats)
                .where(eq(chats.id, existingChat.chatId))
                .limit(1);
            if (chat)
                return chat;
        }
        const existingUsers = await transaction
            .select({ id: users.id })
            .from(users)
            .where(inArray(users.id, [userAId, userBId]));
        if (existingUsers.length !== 2) {
            throw new NotFoundError('One or both users were not found');
        }
        const chatInput = {};
        const [chat] = await transaction
            .insert(chats)
            .values(chatInput)
            .returning();
        if (!chat) {
            throw new InternalServerError('Chat could not be created');
        }
        const memberInputs = [userAId, userBId].map((userId) => ({
            chatId: chat.id,
            userId,
        }));
        await transaction.insert(chatMembers).values(memberInputs);
        return chat;
    });
}
async function createGroup(creatorId, name, memberIds) {
    const allMemberIds = [...new Set([creatorId, ...memberIds])];
    if (allMemberIds.length < 2) {
        throw new BadRequestError('A group requires at least two members');
    }
    if (allMemberIds.length > MAX_GROUP_MEMBERS) {
        throw new BadRequestError(`A group can have at most ${MAX_GROUP_MEMBERS} members`);
    }
    return Database.getDatabase().transaction(async (transaction) => {
        const existingUsers = await transaction
            .select({ id: users.id })
            .from(users)
            .where(inArray(users.id, allMemberIds));
        if (existingUsers.length !== allMemberIds.length) {
            throw new NotFoundError('One or more users were not found');
        }
        const [chat] = await transaction
            .insert(chats)
            .values({ type: 'group', name })
            .returning();
        if (!chat)
            throw new InternalServerError('Group could not be created');
        const memberInputs = allMemberIds.map((userId) => ({
            chatId: chat.id,
            userId,
            isAdmin: userId === creatorId,
        }));
        await transaction.insert(chatMembers).values(memberInputs);
        return chat;
    });
}
async function renameGroup(chatId, actorId, name) {
    await Database.getDatabase().transaction(async (transaction) => {
        await lockGroup(transaction, chatId);
        await assertGroupAdmin(transaction, chatId, actorId);
        await transaction
            .update(chats)
            .set({ name, updated: new Date() })
            .where(eq(chats.id, chatId));
    });
}
async function addGroupMembers(chatId, actorId, userIds) {
    return Database.getDatabase().transaction(async (transaction) => {
        await lockGroup(transaction, chatId);
        await assertGroupAdmin(transaction, chatId, actorId);
        const memberships = await transaction
            .select({ userId: chatMembers.userId })
            .from(chatMembers)
            .where(eq(chatMembers.chatId, chatId));
        const existingIds = new Set(memberships.map(({ userId }) => userId));
        const newUserIds = [...new Set(userIds)].filter((userId) => !existingIds.has(userId));
        if (memberships.length + newUserIds.length > MAX_GROUP_MEMBERS) {
            throw new BadRequestError(`A group can have at most ${MAX_GROUP_MEMBERS} members`);
        }
        if (newUserIds.length === 0)
            return [];
        const existingUsers = await transaction
            .select({ id: users.id })
            .from(users)
            .where(inArray(users.id, newUserIds));
        if (existingUsers.length !== newUserIds.length) {
            throw new NotFoundError('One or more users were not found');
        }
        await transaction.insert(chatMembers).values(newUserIds.map((userId) => ({
            chatId,
            userId,
            isAdmin: false,
        })));
        await transaction
            .update(chats)
            .set({ updated: new Date() })
            .where(eq(chats.id, chatId));
        return newUserIds;
    });
}
async function removeGroupMember(chatId, actorId, userId) {
    if (actorId === userId) {
        throw new BadRequestError('Use the leave-group endpoint to leave a group');
    }
    await Database.getDatabase().transaction(async (transaction) => {
        await lockGroup(transaction, chatId);
        await assertGroupAdmin(transaction, chatId, actorId);
        const memberships = await transaction
            .select({ userId: chatMembers.userId })
            .from(chatMembers)
            .where(eq(chatMembers.chatId, chatId));
        if (!memberships.some((membership) => membership.userId === userId)) {
            throw new NotFoundError('Group member not found');
        }
        if (memberships.length <= 2) {
            throw new BadRequestError('A group must have at least two members; add another member first');
        }
        await transaction
            .delete(chatMembers)
            .where(and(eq(chatMembers.chatId, chatId), eq(chatMembers.userId, userId)));
        await transaction
            .update(chats)
            .set({ updated: new Date() })
            .where(eq(chats.id, chatId));
    });
}
async function leaveGroup(chatId, userId) {
    return Database.getDatabase().transaction(async (transaction) => {
        await lockGroup(transaction, chatId);
        const memberships = await transaction
            .select({
            userId: chatMembers.userId,
            isAdmin: chatMembers.isAdmin,
            joinedAt: chatMembers.joinedAt,
        })
            .from(chatMembers)
            .where(eq(chatMembers.chatId, chatId))
            .orderBy(asc(chatMembers.joinedAt), asc(chatMembers.userId));
        const leavingMembership = memberships.find((membership) => membership.userId === userId);
        if (!leavingMembership) {
            throw new ForbiddenError('You are not a member of this group');
        }
        if (memberships.length <= 1) {
            throw new BadRequestError('The only group member cannot leave; add another member first');
        }
        let promotedUserId;
        if (leavingMembership.isAdmin &&
            !memberships.some((membership) => membership.userId !== userId && membership.isAdmin)) {
            const nextAdmin = memberships.find((membership) => membership.userId !== userId);
            if (!nextAdmin) {
                throw new InternalServerError('A replacement group admin was not found');
            }
            promotedUserId = nextAdmin.userId;
            await transaction
                .update(chatMembers)
                .set({ isAdmin: true, updated: new Date() })
                .where(and(eq(chatMembers.chatId, chatId), eq(chatMembers.userId, promotedUserId)));
        }
        await transaction
            .delete(chatMembers)
            .where(and(eq(chatMembers.chatId, chatId), eq(chatMembers.userId, userId)));
        await transaction
            .update(chats)
            .set({ updated: new Date() })
            .where(eq(chats.id, chatId));
        return promotedUserId ? { promotedUserId } : {};
    });
}
async function getUserChats(userId) {
    const userChats = await Database.getDatabase()
        .select({
        chatId: chats.id,
        type: chats.type,
        name: chats.name,
        isAdmin: chatMembers.isAdmin,
        created: chats.created,
        updated: chats.updated,
    })
        .from(chatMembers)
        .innerJoin(chats, eq(chatMembers.chatId, chats.id))
        .where(eq(chatMembers.userId, userId))
        .orderBy(desc(chats.updated), desc(chats.created));
    const membersByChatId = await ChatMemberQuery.getMembersByChatIds(userChats.map((chat) => chat.chatId));
    return userChats.map((chat) => ({
        chatId: chat.chatId,
        memberIds: membersByChatId
            .get(chat.chatId)
            ?.map((membership) => membership.userId) ?? [],
        adminIds: membersByChatId
            .get(chat.chatId)
            ?.filter((membership) => membership.isAdmin)
            .map((membership) => membership.userId) ?? [],
        type: chat.type,
        name: chat.name,
        isAdmin: chat.isAdmin,
        created: chat.created.toISOString(),
        updated: chat.updated.toISOString(),
    }));
}
export default {
    create,
    createGroup,
    renameGroup,
    addGroupMembers,
    removeGroupMember,
    leaveGroup,
    getUserChats,
};
