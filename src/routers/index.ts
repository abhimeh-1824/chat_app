import { Router } from 'express';

import ChatPaths from '#src/chats/chat.paths.ts';
import ChatRouter from '#src/chats/chat.router.ts';
import UserPaths from '#src/user/user.paths.ts';
import UserRouter, { UserChatsRouter } from '#src/user/user.router.ts';

const router = Router();

router.use(ChatPaths.Base, ChatRouter);
router.use(UserPaths.Base, UserRouter);
router.use(UserChatsRouter);

export const apiRouter = router;
export const BASE_API_PATH = '/api';
