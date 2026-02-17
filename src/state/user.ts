import type { UserInfo } from '../types/shared';

let currentUser: UserInfo = { username: 'Guest', displayName: 'Guest' };

export function setUser(user: UserInfo) {
  currentUser = user;
}

export function getUser(): UserInfo {
  return currentUser;
}
