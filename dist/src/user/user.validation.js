import { z } from 'zod';
export const UserValidation = {
    Create: z.object({
        name: z.string().min(2).max(100),
        email: z.string().email(),
        password: z.string().min(8),
    }),
    Update: z.object({
        name: z.string().min(2).max(100).optional(),
        password: z.string().min(8).optional(),
    }),
    Login: z.object({
        email: z.string().email(),
        password: z.string().min(8),
    }),
    UserChatsParams: z.object({
        userId: z.uuid(),
    }),
};
