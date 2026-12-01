const ChatPaths = {
    Base: '/chat',
    Create: '/create',
    GroupCreate: '/group/create',
    Group: '/group/:chatId',
    GroupMembers: '/group/:chatId/members',
    GroupMember: '/group/:chatId/members/:userId',
    GroupLeave: '/group/:chatId/leave',
    SendMessage: '/:chatId/message/send',
    Messages: '/:chatId/messages',
    ReadMessage: '/:chatId/message/:messageId/read',
    LastSeen: '/:chatId/lastseen',
};
export default ChatPaths;
