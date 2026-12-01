import { Router } from 'express';

import authenticate from '#src/middlewares/auth.middleware.ts';
import validate from '#src/middlewares/validate.middleware.ts';

import UserController from './user.controller.ts';
import UserPaths from './user.paths.ts';
import { UserValidation } from './user.validation.ts';

const router = Router();

router.post(
  UserPaths.Register,
  validate({ body: UserValidation.Create }),
  UserController.register,
);

router.post(
  UserPaths.Login,
  validate({ body: UserValidation.Login }),
  UserController.login,
);

router.get(UserPaths.GetAll, authenticate, UserController.getAll);
router.get(UserPaths.GetById, authenticate, UserController.getById);
router.put(
  UserPaths.Update,
  validate({ body: UserValidation.Update }),
  authenticate,
  UserController.updateOne,
);
router.delete(UserPaths.Delete, authenticate, UserController.deleteOne);

export const UserChatsRouter = Router();

UserChatsRouter.get(
  UserPaths.UserChats,
  authenticate,
  validate({ params: UserValidation.UserChatsParams }),
  UserController.getChats,
);

export default router;
