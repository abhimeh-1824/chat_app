import bcrypt from 'bcrypt';
import type { NextFunction, Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import jwt from 'jsonwebtoken';
import type { infer as Infer } from 'zod';

import {
  BadRequestError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  UnauthorizedError,
} from '#src/common/classes/route-errors.ts';
import { Env } from '#src/common/constants/env.constants.ts';

import ChatQuery from '../chats/chat.query.ts';
import UserQuery from './user.query.ts';
import { UserValidation } from './user.validation.ts';

type RegisterBody = Infer<typeof UserValidation.Create>;
type LoginBody = Infer<typeof UserValidation.Login>;
type UpdateBody = Infer<typeof UserValidation.Update>;

class UserController {
  // Register a new user.
  async register(
    this: void,
    req: Request<ParamsDictionary, unknown, RegisterBody>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { name, email, password } = req.body;

      const existingUser = await UserQuery.getByEmail(email);

      if (existingUser) {
        throw new BadRequestError('Email is already registered');
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await UserQuery.create({
        name,
        email,
        passwordHash,
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
    console.log(error,"error---");
      next(error);
    }
  }

  // Authenticate an existing user.
  async login(
    this: void,
    req: Request<ParamsDictionary, unknown, LoginBody>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { email, password } = req.body;

      const user = await UserQuery.getByEmail(email);

      if (!user) {
        throw new BadRequestError('Invalid email or password');
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      if (!isPasswordValid) {
        throw new BadRequestError('Invalid email or password');
      }

      const secret = Env.JWT_SECRET;
      if (!secret) {
        throw new InternalServerError(
          'Authentication service is not configured',
        );
      }

      const token = jwt.sign({ userId: user.id }, secret, { expiresIn: '7d' });

      res.cookie('accessToken', token, {
        httpOnly: true,
        secure: Env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/',
      });
      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all users.
  async getAll(this: void, _req: Request, res: Response, next: NextFunction) {
    try {
      const users = await UserQuery.getAll();

      res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get a user by ID.
  async getById(
    this: void,
    req: Request<{ id: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = await UserQuery.getById(req.params.id);

      if (!user) {
        throw new NotFoundError('User not found');
      }

      res.status(200).json({
        success: true,
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // Update a user.
  async updateOne(
    this: void,
    req: Request<{ id: string }, unknown, UpdateBody>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { name, password } = req.body;

      const data: { name?: string; passwordHash?: string } = {};

      if (name !== undefined) data.name = name;

      if (password !== undefined) {
        data.passwordHash = await bcrypt.hash(password, 12);
      }

      const user = await UserQuery.update(req.params.id, data);

      if (!user) {
        throw new NotFoundError('User not found');
      }

      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete a user.
  async deleteOne(
    this: void,
    req: Request<{ id: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = await UserQuery.delete(req.params.id);

      if (!user) {
        throw new NotFoundError('User not found');
      }

      res.status(200).json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getChats(
    this: void,
    req: Request<{ userId: string }> & { userId?: string },
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;

      if (!req.userId) {
        throw new UnauthorizedError('Authentication required');
      }
      if (req.userId !== userId) {
        throw new ForbiddenError("You cannot view another user's chats");
      }

      const chats = await ChatQuery.getUserChats(userId);
      res.status(200).json({ chats });
    } catch (error) {
      next(error);
    }
  }
}

export default new UserController();
