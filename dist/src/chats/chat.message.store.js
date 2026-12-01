import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { NotFoundError } from '#src/common/classes/route-errors.ts';
import FirebaseDb from '#src/db/firebase.db.ts';
const MessageDocumentSchema = z.object({
    senderId: z.uuid(),
    text: z.string(),
    createdAt: z.instanceof(Timestamp),
    recipientIds: z.array(z.uuid()).optional(),
    deliveredUserIds: z.array(z.uuid()).optional(),
    readUserIds: z.array(z.uuid()).optional(),
    deliveredAt: z.instanceof(Timestamp).optional(),
    readAt: z.instanceof(Timestamp).optional(),
});
function messagesCollection(chatId) {
    return FirebaseDb.getFirestore()
        .collection('chats')
        .doc(chatId)
        .collection('messages');
}
async function sendMessage(chatId, senderId, text, recipientIds) {
    const messageReference = messagesCollection(chatId).doc();
    await messageReference.create({
        senderId,
        text,
        recipientIds,
        createdAt: FieldValue.serverTimestamp(),
    });
    return messageReference.id;
}
async function getMessages(chatId, limit, currentUserId) {
    const snapshot = await messagesCollection(chatId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
    const undeliveredMessages = snapshot.docs.filter((document) => {
        const data = document.data();
        const message = MessageDocumentSchema.parse(data);
        if (message.senderId === currentUserId)
            return false;
        return message.recipientIds
            ? message.recipientIds.includes(currentUserId) &&
                !message.deliveredUserIds?.includes(currentUserId)
            : !message.deliveredAt;
    });
    if (undeliveredMessages.length > 0) {
        const batch = FirebaseDb.getFirestore().batch();
        for (const document of undeliveredMessages) {
            batch.update(document.ref, {
                deliveredAt: FieldValue.serverTimestamp(),
                deliveredUserIds: FieldValue.arrayUnion(currentUserId),
            });
        }
        await batch.commit();
    }
    return snapshot.docs
        .map((document) => {
        const data = document.data();
        const message = MessageDocumentSchema.parse(data);
        const isSender = message.senderId === currentUserId;
        const recipientCount = message.recipientIds?.length ?? 1;
        const deliveredCount = message.deliveredUserIds?.length ?? (message.deliveredAt ? 1 : 0);
        const readCount = message.readUserIds?.length ?? (message.readAt ? 1 : 0);
        return {
            messageId: document.id,
            senderId: message.senderId,
            text: message.text,
            createdAt: message.createdAt.toDate().toISOString(),
            canMarkRead: !isSender &&
                (!message.recipientIds ||
                    message.recipientIds.includes(currentUserId)),
            receiptCounts: isSender
                ? {
                    delivered: deliveredCount,
                    read: readCount,
                    total: recipientCount,
                }
                : undefined,
            status: isSender
                ? readCount >= recipientCount
                    ? 'read'
                    : deliveredCount >= recipientCount
                        ? 'delivered'
                        : 'sent'
                : undefined,
        };
    })
        .reverse();
}
async function markRead(chatId, messageId, userId) {
    const messageReference = messagesCollection(chatId).doc(messageId);
    const message = await messageReference.get();
    if (!message.exists)
        throw new NotFoundError('Message not found');
    const parsedMessage = MessageDocumentSchema.parse(message.data());
    if (parsedMessage.senderId === userId ||
        (parsedMessage.recipientIds && !parsedMessage.recipientIds.includes(userId))) {
        throw new NotFoundError('Message recipient not found');
    }
    const batch = FirebaseDb.getFirestore().batch();
    batch.update(messageReference, {
        deliveredAt: FieldValue.serverTimestamp(),
        readAt: FieldValue.serverTimestamp(),
        deliveredUserIds: FieldValue.arrayUnion(userId),
        readUserIds: FieldValue.arrayUnion(userId),
    });
    batch.set(messageReference.collection('readReceipts').doc(userId), {
        userId,
        readAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();
}
async function updateLastSeen(chatId, messageId, userId) {
    const message = await messagesCollection(chatId).doc(messageId).get();
    if (!message.exists)
        throw new NotFoundError('Message not found');
    await FirebaseDb.getFirestore()
        .collection('chats')
        .doc(chatId)
        .collection('members')
        .doc(userId)
        .set({
        userId,
        lastSeenMessageId: messageId,
        lastSeenAt: FieldValue.serverTimestamp(),
    }, { merge: true });
}
export default {
    sendMessage,
    getMessages,
    markRead,
    updateLastSeen,
};
