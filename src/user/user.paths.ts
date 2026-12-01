const UserPaths = {
  Base: '/users',
  Register: '/register',
  Login: '/login',
  GetAll: '/',
  GetById: '/:id',
  Update: '/:id',
  Delete: '/:id',
  UserChats: '/user/:userId/chats',
} as const;

export default UserPaths;
