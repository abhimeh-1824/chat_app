(() => {
  'use strict';

  const USER_STORAGE_KEY = 'connect.chat.user';
  const state = {
    user: null,
    contacts: [],
    chats: [],
    activeChatId: null,
    readMessageIds: new Map(),
    lastSeenMessageIds: new Map(),
    isLoadingMessages: false,
    authMode: 'login',
  };

  const authScreen = document.getElementById('auth-screen');
  const chatApp = document.getElementById('chat-app');
  const authForm = document.getElementById('auth-form');
  const authName = document.getElementById('auth-name');
  const authEmail = document.getElementById('auth-email');
  const authPassword = document.getElementById('auth-password');
  const authSubmit = document.getElementById('auth-submit');
  const authStatus = document.getElementById('auth-status');
  const nameField = document.getElementById('name-field');
  const appStatus = document.getElementById('app-status');
  const contactSelect = document.getElementById('contact-select');
  const groupMemberSelect = document.getElementById('group-member-select');
  const groupManagement = document.getElementById('group-management');
  const chatList = document.getElementById('chat-list');
  const messagesList = document.getElementById('messages');
  const messageInput = document.getElementById('message-input');
  const messageForm = document.getElementById('message-form');
  const sendButton = document.getElementById('send-button');

  function setStatus(element, message, success = false) {
    element.textContent = message;
    element.classList.toggle('is-success', success);
  }

  function showAppStatus(message) {
    appStatus.textContent = message;
  }

  async function request(path, options = {}) {
    const requestOptions = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    };

    if (options.body !== undefined) {
      requestOptions.headers['Content-Type'] = 'application/json';
      requestOptions.body = JSON.stringify(options.body);
    }

    const response = await fetch(path, requestOptions);
    let payload = {};

    try {
      payload = await response.json();
    } catch {
      payload = {};
    }

    if (!response.ok) {
      const error = new Error(
        payload.error ||
          payload.message ||
          `Request failed (${response.status})`,
      );
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const isRegister = mode === 'register';

    nameField.hidden = !isRegister;
    authName.required = isRegister;
    authPassword.autocomplete = isRegister
      ? 'new-password'
      : 'current-password';
    authSubmit.textContent = isRegister ? 'Create account' : 'Sign in';
    document.getElementById('auth-title').textContent = isRegister
      ? 'Join Connect'
      : 'Welcome back';
    document.getElementById('auth-description').textContent = isRegister
      ? 'Create an account to start chatting.'
      : 'Sign in to pick up where your conversations left off.';

    document.querySelectorAll('.auth-tab').forEach((tab) => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });

    setStatus(authStatus, '');
  }

  function setSignedInUser(user) {
    state.user = user;
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    authScreen.hidden = true;
    chatApp.hidden = false;
    document.getElementById('account-name').textContent = user.name;
    document.getElementById('account-avatar').textContent = initials(user.name);
  }

  async function signIn(email, password) {
    const response = await request('/api/users/login', {
      method: 'POST',
      body: { email, password },
    });
    const user = response.data && response.data.user;

    if (!user || !user.id) {
      throw new Error('The server did not return a user for this session.');
    }

    setSignedInUser(user);
    setStatus(authStatus, '');
    await loadContacts();
    await loadChats();
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    authSubmit.disabled = true;
    setStatus(authStatus, '');

    const email = authEmail.value.trim();
    const password = authPassword.value;

    try {
      if (state.authMode === 'register') {
        await request('/api/users/register', {
          method: 'POST',
          body: {
            name: authName.value.trim(),
            email,
            password,
          },
        });
      }

      await signIn(email, password);
    } catch (error) {
      setStatus(authStatus, error.message);
    } finally {
      authSubmit.disabled = false;
    }
  }

  async function loadContacts() {
    const response = await request('/api/users/');
    const users = response.data;

    if (!Array.isArray(users)) {
      throw new Error('The server returned an invalid user list.');
    }

    state.contacts = users.filter((user) => user.id !== state.user.id);
    renderContactOptions();
  }

  function renderContactOptions() {
    contactSelect.replaceChildren(new Option('Choose a user', ''));

    state.contacts.forEach((user) => {
      const option = new Option(`${user.name} · ${user.email}`, user.id);
      contactSelect.add(option);
    });

    renderMultiSelectOptions(groupMemberSelect, []);
  }

  function renderMultiSelectOptions(select, excludedIds) {
    select.replaceChildren();
    state.contacts
      .filter((user) => !excludedIds.includes(user.id))
      .forEach((user) => {
        select.add(new Option(`${user.name} · ${user.email}`, user.id));
      });
  }

  async function loadChats() {
    const response = await request(
      `/api/user/${encodeURIComponent(state.user.id)}/chats`,
    );

    if (!Array.isArray(response.chats)) {
      throw new Error('The server returned an invalid chat list.');
    }

    state.chats = response.chats;
    renderChatList();

    if (state.activeChatId) {
      const activeChat = state.chats.find(
        (chat) => chat.chatId === state.activeChatId,
      );
      if (activeChat) updateChatDetails(activeChat);
    }
  }

  function getOtherMember(chat) {
    return chat.memberIds.find((memberId) => memberId !== state.user.id);
  }

  function getContact(userId) {
    return state.contacts.find((user) => user.id === userId);
  }

  function getChatName(chat) {
    if (chat.type === 'group') return chat.name || 'Group chat';
    const memberId = getOtherMember(chat);
    const contact = getContact(memberId);
    return contact ? contact.name : `Chat ${memberId.slice(0, 8)}`;
  }

  function renderChatList() {
    chatList.replaceChildren();
    document.getElementById('chat-count').textContent = String(
      state.chats.length,
    );
    document.getElementById('empty-chat-list').hidden = state.chats.length > 0;

    state.chats.forEach((chat) => {
      const contact =
        chat.type === 'group' ? null : getContact(getOtherMember(chat));
      const button = document.createElement('button');
      const avatar = document.createElement('span');
      const copy = document.createElement('span');
      const name = document.createElement('span');
      const preview = document.createElement('span');

      button.type = 'button';
      button.className = 'chat-list-item';
      button.classList.toggle('is-active', chat.chatId === state.activeChatId);
      button.setAttribute('aria-label', `Open chat with ${getChatName(chat)}`);
      button.addEventListener('click', () => selectChat(chat));

      avatar.className = 'avatar';
      avatar.textContent = initials(
        chat.type === 'group' ? chat.name : contact ? contact.name : 'C',
      );
      copy.className = 'chat-list-copy';
      name.className = 'chat-list-name';
      name.textContent = getChatName(chat);
      preview.className = 'chat-list-preview';
      preview.textContent =
        chat.type === 'group'
          ? `${chat.memberIds.length} members`
          : contact
            ? contact.email
            : chat.chatId;

      copy.append(name, preview);
      button.append(avatar, copy);
      chatList.append(button);
    });
  }

  function updateChatDetails(chat) {
    const isGroup = chat.type === 'group';
    const contact = getContact(getOtherMember(chat));
    const name = getChatName(chat);

    document.getElementById('chat-title').textContent = name;
    document.getElementById('chat-subtitle').textContent = isGroup
      ? `${chat.memberIds.length} members${chat.isAdmin ? ' · Admin' : ''}`
      : contact
        ? contact.email
        : 'Private conversation';
    document.getElementById('chat-avatar').textContent = initials(name);
    renderGroupManagement(chat);
  }

  function renderGroupManagement(chat) {
    const isGroup = chat.type === 'group';
    groupManagement.hidden = !isGroup;
    if (!isGroup) return;

    const isAdmin = Boolean(chat.isAdmin);
    const renameInput = document.getElementById('rename-group-name');
    const renameForm = document.getElementById('rename-group-form');
    const addMembersForm = document.getElementById('add-group-members-form');
    const memberList = document.getElementById('group-member-list');

    renameInput.value = chat.name || '';
    renameForm.hidden = !isAdmin;
    addMembersForm.hidden = !isAdmin;
    renderMultiSelectOptions(
      document.getElementById('add-group-member-select'),
      chat.memberIds,
    );
    memberList.replaceChildren();

    chat.memberIds.forEach((memberId) => {
      const item = document.createElement('li');
      const member = getContact(memberId);
      const name = document.createElement('span');
      name.textContent =
        `${memberId === state.user.id ? state.user.name : member ? member.name : `User ${memberId.slice(0, 8)}`}` +
        (memberId === state.user.id ? ' (you)' : '') +
        (chat.adminIds.includes(memberId) ? ' · admin' : '');
      item.append(name);

      if (isAdmin && memberId !== state.user.id) {
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'text-button';
        removeButton.textContent = 'Remove';
        removeButton.addEventListener('click', () => {
          void removeGroupMember(chat, memberId);
        });
        item.append(removeButton);
      }

      memberList.append(item);
    });
  }

  async function createChat(event) {
    event.preventDefault();
    const userBId = contactSelect.value;
    if (!userBId) return;

    const createButton = event.submitter;
    if (createButton) createButton.disabled = true;
    showAppStatus('');

    try {
      const response = await request('/api/chat/create', {
        method: 'POST',
        body: { userAId: state.user.id, userBId },
      });

      await loadChats();
      const chat = state.chats.find((item) => item.chatId === response.chatId);
      if (chat) await selectChat(chat);
      contactSelect.value = '';
    } catch (error) {
      showAppStatus(error.message);
    } finally {
      if (createButton) createButton.disabled = false;
    }
  }

  async function createGroup(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const memberIds = Array.from(
      groupMemberSelect.selectedOptions,
      (option) => option.value,
    );
    button.disabled = true;
    showAppStatus('');

    try {
      const response = await request('/api/chat/group/create', {
        method: 'POST',
        body: {
          name: document.getElementById('group-name').value.trim(),
          memberIds,
        },
      });
      form.reset();
      await loadChats();
      const chat = state.chats.find((item) => item.chatId === response.chatId);
      if (chat) await selectChat(chat);
    } catch (error) {
      showAppStatus(error.message);
    } finally {
      button.disabled = false;
    }
  }

  async function selectChat(chat) {
    state.activeChatId = chat.chatId;
    document.getElementById('empty-conversation').hidden = true;
    document.getElementById('active-conversation').hidden = false;
    updateChatDetails(chat);
    renderChatList();
    await loadMessages();
  }

  function renderMessages(messages) {
    messagesList.replaceChildren();
    const activeChat = state.chats.find(
      (chat) => chat.chatId === state.activeChatId,
    );
    const isGroup = activeChat?.type === 'group';

    if (messages.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'messages-empty';
      empty.textContent = 'No messages yet. Say hello!';
      messagesList.append(empty);
      return;
    }

    messages.forEach((message) => {
      const row = document.createElement('li');
      const bubble = document.createElement('div');
      const senderLabel = document.createElement('span');
      const time = document.createElement('time');
      const meta = document.createElement('div');
      const createdAt = new Date(message.createdAt);

      row.className = 'message-row';
      const isMine = message.senderId === state.user.id;
      row.classList.toggle('is-mine', isMine);
      if (isGroup) {
        const sender = isMine ? state.user : getContact(message.senderId);
        senderLabel.className = 'message-sender';
        senderLabel.textContent =
          sender?.name ?? `User ${message.senderId.slice(0, 8)}`;
      }
      bubble.className = 'message-bubble';
      bubble.textContent = message.text;
      time.className = 'message-time';
      time.dateTime = createdAt.toISOString();
      time.textContent = createdAt.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });

      meta.className = 'message-meta';
      meta.append(time);

      if (isMine) {
        const status = document.createElement('span');
        const statusLabels = {
          sent: 'Sent',
          delivered: 'Delivered',
          read: 'Read',
        };
        const statusValue = statusLabels[message.status]
          ? message.status
          : 'sent';

        status.className = `message-status is-${statusValue}`;
        if (isGroup && message.receiptCounts) {
          status.classList.add('is-counts');
          status.textContent = `✓✓ ${message.receiptCounts.read}/${message.receiptCounts.total} read · ${message.receiptCounts.delivered}/${message.receiptCounts.total} delivered`;
          status.setAttribute('aria-label', status.textContent);
          status.title = status.textContent;
        } else {
          status.textContent = statusValue === 'sent' ? '✓' : '✓✓';
          status.setAttribute('aria-label', statusLabels[statusValue]);
          status.title = statusLabels[statusValue];
        }
        meta.append(status);
      }

      if (isGroup) row.append(senderLabel);
      row.append(bubble, meta);
      messagesList.append(row);
    });

    messagesList.scrollTop = messagesList.scrollHeight;
  }

  async function markMessagesRead(chatId, messages) {
    const readIds = state.readMessageIds.get(chatId) || new Set();
    const unreadMessages = messages.filter(
      (message) =>
        message.senderId !== state.user.id &&
        message.canMarkRead !== false &&
        !readIds.has(message.messageId),
    );

    await Promise.all(
      unreadMessages.map(async (message) => {
        await request(
          `/api/chat/${encodeURIComponent(chatId)}/message/${encodeURIComponent(message.messageId)}/read`,
          {
            method: 'POST',
            body: { userId: state.user.id },
          },
        );
        readIds.add(message.messageId);
      }),
    );

    state.readMessageIds.set(chatId, readIds);

    const latestMessage = messages[messages.length - 1];
    if (
      latestMessage &&
      state.lastSeenMessageIds.get(chatId) !== latestMessage.messageId
    ) {
      await request(`/api/chat/${encodeURIComponent(chatId)}/lastseen`, {
        method: 'POST',
        body: {
          userId: state.user.id,
          messageId: latestMessage.messageId,
        },
      });
      state.lastSeenMessageIds.set(chatId, latestMessage.messageId);
    }
  }

  async function loadMessages() {
    const chatId = state.activeChatId;
    if (!chatId || state.isLoadingMessages) return;

    state.isLoadingMessages = true;
    showAppStatus('');

    try {
      const response = await request(
        `/api/chat/${encodeURIComponent(chatId)}/messages?limit=50`,
      );
      if (chatId !== state.activeChatId) return;

      const messages = response.messages;
      if (!Array.isArray(messages)) {
        throw new Error('The server returned an invalid message list.');
      }

      renderMessages(messages);
      await markMessagesRead(chatId, messages);
    } catch (error) {
      showAppStatus(error.message);
    } finally {
      state.isLoadingMessages = false;
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    const text = messageInput.value.trim();
    const chatId = state.activeChatId;
    if (!chatId || !text) return;

    sendButton.disabled = true;
    showAppStatus('');

    try {
      await request(`/api/chat/${encodeURIComponent(chatId)}/message/send`, {
        method: 'POST',
        body: { senderId: state.user.id, text },
      });
      messageInput.value = '';
      await loadMessages();
      await loadChats();
    } catch (error) {
      showAppStatus(error.message);
    } finally {
      sendButton.disabled = false;
      messageInput.focus();
    }
  }

  async function renameGroup(event) {
    event.preventDefault();
    const chat = state.chats.find((item) => item.chatId === state.activeChatId);
    if (!chat) return;

    try {
      await request(`/api/chat/group/${encodeURIComponent(chat.chatId)}`, {
        method: 'PATCH',
        body: {
          name: document.getElementById('rename-group-name').value.trim(),
        },
      });
      await reloadActiveChat(chat.chatId);
    } catch (error) {
      showAppStatus(error.message);
    }
  }

  async function addGroupMembers(event) {
    event.preventDefault();
    const chat = state.chats.find((item) => item.chatId === state.activeChatId);
    const select = document.getElementById('add-group-member-select');
    const userIds = Array.from(
      select.selectedOptions,
      (option) => option.value,
    );
    if (!chat || userIds.length === 0) return;

    try {
      await request(
        `/api/chat/group/${encodeURIComponent(chat.chatId)}/members`,
        { method: 'POST', body: { userIds } },
      );
      await reloadActiveChat(chat.chatId);
    } catch (error) {
      showAppStatus(error.message);
    }
  }

  async function removeGroupMember(chat, userId) {
    try {
      await request(
        `/api/chat/group/${encodeURIComponent(chat.chatId)}/members/${encodeURIComponent(userId)}`,
        { method: 'DELETE' },
      );
      await reloadActiveChat(chat.chatId);
    } catch (error) {
      showAppStatus(error.message);
    }
  }

  async function leaveGroup() {
    const chat = state.chats.find((item) => item.chatId === state.activeChatId);
    if (!chat) return;

    try {
      await request(
        `/api/chat/group/${encodeURIComponent(chat.chatId)}/leave`,
        { method: 'POST' },
      );
      state.activeChatId = null;
      document.getElementById('active-conversation').hidden = true;
      document.getElementById('empty-conversation').hidden = false;
      await loadChats();
    } catch (error) {
      showAppStatus(error.message);
    }
  }

  async function reloadActiveChat(chatId) {
    await loadChats();
    const chat = state.chats.find((item) => item.chatId === chatId);
    if (chat) updateChatDetails(chat);
  }

  function initials(name) {
    return String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  function restoreSession() {
    const savedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!savedUser) return;

    try {
      const user = JSON.parse(savedUser);
      if (
        !user ||
        typeof user.id !== 'string' ||
        typeof user.name !== 'string'
      ) {
        throw new Error('Saved user is invalid.');
      }

      setSignedInUser(user);
      loadContacts()
        .then(loadChats)
        .catch((error) => {
          showAppStatus(error.message);
          if (error.status === 401) {
            localStorage.removeItem(USER_STORAGE_KEY);
            state.user = null;
            chatApp.hidden = true;
            authScreen.hidden = false;
            setStatus(
              authStatus,
              'Your session expired. Please sign in again.',
            );
          }
        });
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }

  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => setAuthMode(tab.dataset.mode));
  });
  authForm.addEventListener('submit', handleAuthSubmit);
  document
    .getElementById('new-chat-form')
    .addEventListener('submit', createChat);
  document
    .getElementById('new-group-form')
    .addEventListener('submit', createGroup);
  document
    .getElementById('rename-group-form')
    .addEventListener('submit', renameGroup);
  document
    .getElementById('add-group-members-form')
    .addEventListener('submit', addGroupMembers);
  document
    .getElementById('leave-group-button')
    .addEventListener('click', leaveGroup);
  document
    .getElementById('refresh-chat')
    .addEventListener('click', loadMessages);
  messageForm.addEventListener('submit', sendMessage);
  messageInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      messageForm.requestSubmit();
    }
  });

  setAuthMode('login');
  restoreSession();
  window.setInterval(() => {
    if (!document.hidden && state.user && state.activeChatId) {
      void loadMessages();
    }
  }, 5000);
})();
