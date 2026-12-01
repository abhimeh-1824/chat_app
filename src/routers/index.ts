import { Router } from 'express';

import ChatPaths from '../chats/chat.paths.ts';
import ChatRouter from '../chats/chat.router.ts';
import UserPaths from '../user/user.paths.ts';
import UserRouter, { UserChatsRouter } from '../user/user.router.ts';

const router = Router();

router.use(ChatPaths.Base, ChatRouter);
router.use(UserPaths.Base, UserRouter);
router.use(UserChatsRouter);

export const apiRouter = router;
export const BASE_API_PATH = '/api';
