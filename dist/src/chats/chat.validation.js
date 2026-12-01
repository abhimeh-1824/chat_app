import { z } from 'zod';
const UserIdSchema = z.uuid();
const ChatIdSchema = z.uuid();
const GroupNameSchema = z.string().trim().min(1).max(80);
const UniqueUserIdsSchema = z
    .array(UserIdSchema)
    .min(1)
    .max(49)
    .refine((userIds) => new Set(userIds).size === userIds.length, {
    message: 'User IDs must be unique',
});
export const ChatValidation = {
    Create: z
        .object({
        userAId: UserIdSchema,
        userBId: UserIdSchema,
    })
        .refine((value) => value.userAId !== value.userBId, {
        path: ['userBId'],
        message: 'A chat requires two distinct users',
    }),
    GroupCreate: z.object({
        name: GroupNameSchema,
        memberIds: UniqueUserIdsSchema,
    }),
    GroupName: z.object({
        name: GroupNameSchema,
    }),
    GroupMembers: z.object({
        userIds: UniqueUserIdsSchema,
    }),
    ChatParams: z.object({
        chatId: ChatIdSchema,
    }),
    GroupMemberParams: z.object({
        chatId: ChatIdSchema,
        userId: UserIdSchema,
    }),
    MessageParams: z.object({
        chatId: ChatIdSchema,
        messageId: z.string().min(1),
    }),
    UserChatsParams: z.object({
        userId: UserIdSchema,
    }),
    SendMessage: z.object({
        senderId: UserIdSchema,
        text: z.string().trim().min(1).max(4000),
    }),
    ReadMessage: z.object({
        userId: UserIdSchema,
    }),
    LastSeen: z.object({
        userId: UserIdSchema,
        messageId: z.string().min(1),
    }),
    MessagesQuery: z.object({
        limit: z.coerce.number().int().min(1).max(100).default(50),
    }),
};
