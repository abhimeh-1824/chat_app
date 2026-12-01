import { Router } from 'express';
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import ChatController from "./chat.controller.js";
import ChatPaths from "./chat.paths.js";
import { ChatValidation } from "./chat.validation.js";
const router = Router();
router.use(authenticate);
router.post(ChatPaths.Create, validate({ body: ChatValidation.Create }), ChatController.create);
router.post(ChatPaths.GroupCreate, validate({ body: ChatValidation.GroupCreate }), ChatController.createGroup);
router.patch(ChatPaths.Group, validate({
    params: ChatValidation.ChatParams,
    body: ChatValidation.GroupName,
}), ChatController.renameGroup);
router.post(ChatPaths.GroupMembers, validate({
    params: ChatValidation.ChatParams,
    body: ChatValidation.GroupMembers,
}), ChatController.addGroupMembers);
router.delete(ChatPaths.GroupMember, validate({ params: ChatValidation.GroupMemberParams }), ChatController.removeGroupMember);
router.post(ChatPaths.GroupLeave, validate({ params: ChatValidation.ChatParams }), ChatController.leaveGroup);
router.post(ChatPaths.SendMessage, validate({
    params: ChatValidation.ChatParams,
    body: ChatValidation.SendMessage,
}), ChatController.sendMessage);
router.get(ChatPaths.Messages, validate({
    params: ChatValidation.ChatParams,
    query: ChatValidation.MessagesQuery,
}), ChatController.getMessages);
router.post(ChatPaths.ReadMessage, validate({
    params: ChatValidation.MessageParams,
    body: ChatValidation.ReadMessage,
}), ChatController.markMessageRead);
router.post(ChatPaths.LastSeen, validate({
    params: ChatValidation.ChatParams,
    body: ChatValidation.LastSeen,
}), ChatController.updateLastSeen);
export default router;
