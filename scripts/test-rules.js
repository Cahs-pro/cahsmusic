#!/usr/bin/env node
'use strict';
/* test-rules.js — Realtime Database qaydalarını (scripts/fixtures/database.rules.json) Firebase qayda simulyatoru ilə sınayır:
   tətbiqin həqiqətən etdiyi hər oxuma/yazma ALLOW olmalıdır, icazəsiz əməliyyatlar DENY.
   Simulyator: npm i --no-save targaryen   (quraşdırılmayıbsa test "SKIP" yazır və uğurlu çıxır). */
const fs = require('node:fs');
const path = require('node:path');
let targaryen;
try { targaryen = require('targaryen'); } catch (_) { console.log('SKIP  test-rules: targaryen is not installed (run: npm i --no-save targaryen)'); process.exit(0); }

const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'database.rules.json'), 'utf8'));
const NOW = 1797600000000;
const ME = { uid: 'u_me' }, F1 = { uid: 'u_f1' }, F2 = { uid: 'u_f2' }, X = { uid: 'u_x' };
const BASE = {
  users: {
    u_me: { uid: 'u_me', name: 'Me', email: 'me@e.com', photo: '', online: true, vip: true, vipMethod: 'admin', vipUntil: 0, vipUpdatedAt: 1, vipSetByAdmin: true },
    u_f1: { uid: 'u_f1', name: 'Friend One', email: 'f1@e.com' }, u_f2: { uid: 'u_f2', name: 'Friend Two', email: 'f2@e.com' }, u_x: { uid: 'u_x', name: 'Stranger', email: 'x@e.com' }
  },
  friends: { u_me: { u_f1: true }, u_f1: { u_me: true } },
  friendRequests: { u_me: { u_f2: { fromUid: 'u_f2', fromName: 'Friend Two', ts: 1 } } },
  stats: { u_f1: { songs: { vid1: { count: 3 } } } },
  notifications: { u_me: { n1: { read: false, ts: 1 }, n2: { read: true, ts: 2 } } },
  collab: { c1: { name: 'Mix', owner: 'u_f1', ownerName: 'F1', createdAt: 1, members: { u_me: true }, songs: { s1: { title: 'T' } } } },
  rooms: { r1: { name: 'Room', host: 'u_f1', createdAt: 1, members: { u_me: { name: 'Me' }, u_f1: { name: 'F1' } }, state: { videoId: 'abc', playing: true, pos: 1, at: 1 } } },
  dms: { u_f1_u_me: { m1: { uid: 'u_f1', name: 'F1', photo: '', text: 'hi', ts: 1 }, m2: { uid: 'u_me', name: 'Me', photo: '', text: 'yo', ts: 2 } } }
};
const dbOf = extra => targaryen.database(RULES, Object.assign({}, BASE, extra || {}), NOW);
const as = (db, who) => db.as(who);
let failed = 0, total = 0; const groups = new Map();
function check(group, name, res, allowed) {
  total++; const ok = !!res.allowed === allowed;
  if (!groups.has(group)) groups.set(group, { n: 0, bad: 0 }); const g = groups.get(group); g.n++;
  if (!ok) { failed++; g.bad++; console.log('FAIL  [' + group + '] ' + name + ' — expected ' + (allowed ? 'ALLOW' : 'DENY') + ', got ' + (res.allowed ? 'ALLOW' : 'DENY') + '\n      ' + String(res.info || '').split('\n').filter(Boolean).slice(-4).join(' | ').slice(0, 400)); }
}
const A = (g, n, r) => check(g, n, r, true), D = (g, n, r) => check(g, n, r, false);
const msg = o => Object.assign({ uid: 'u_me', name: 'Me', photo: '', text: 'salam', ts: NOW }, o);

/* ───────── users ───────── */
{
  const g = 'users', db = dbOf();
  A(g, 'signed-in user reads the users list', as(db, ME).read('/users')); D(g, 'anonymous cannot read users', as(db, null).read('/users'));
  A(g, 'email lookup (add friend by e-mail)', as(db, ME).read('/users', { query: { orderByChild: 'email', equalTo: 'f1@e.com' } }));
  A(g, 'login profile update keeps VIP fields', as(db, ME).update('/users/u_me', { uid: 'u_me', name: 'Me', email: 'me@e.com', photo: 'https://x/y.png', online: true, lastSeen: NOW }));
  A(g, 'first login creates the profile (no VIP fields)', as(dbOf({ users: { u_new: undefined } }), { uid: 'u_new' }).update('/users/u_new', { uid: 'u_new', name: 'New', email: 'n@e.com', photo: '', online: true, lastSeen: NOW }));
  for (const f of ['vip', 'vipUntil', 'vipMethod', 'vipSetByAdmin', 'vipUpdatedAt']) D(g, 'cannot change own ' + f, as(db, ME).write('/users/u_me/' + f, f === 'vip' ? false : 12345));
  D(g, 'new profile cannot grant itself VIP', as(db, { uid: 'u_new' }).update('/users/u_new', { uid: 'u_new', name: 'N', vip: true }));
  D(g, "cannot write another user's profile", as(db, ME).write('/users/u_f1/name', 'Hacked'));
  for (const k of ['nowPlaying', 'online', 'notifEnabled', 'lastSeen', 'weekPlays', 'stats']) A(g, 'own ' + k, as(db, ME).write('/users/u_me/' + k, k === 'nowPlaying' ? { videoId: 'dQw4w9WgXcQ', title: 'T', artist: 'A' } : k === 'stats' ? { a: 1 } : 1));
  A(g, 'own privacy switch', as(db, ME).write('/users/u_me/privacy/nowPlaying', false)); A(g, 'own badge', as(db, ME).write('/users/u_me/badges/b1', { ts: 1 }));
  A(g, 'remove own nowPlaying', as(db, ME).write('/users/u_me/nowPlaying', null));
}

/* ───────── friends & requests ───────── */
{
  const g = 'friends', db = dbOf();
  A(g, 'read friends lists', as(db, ME).read('/friends/u_f1')); D(g, 'anonymous cannot read friends', as(db, null).read('/friends/u_me'));
  // accepting a pending request (index.html acceptFr: own list, then own key in the requester's list, then delete the request)
  let r = as(db, ME).write('/friends/u_me/u_f2', true); A(g, 'accept 1/3: add requester to own list', r);
  r = as(r.newDatabase, ME).write('/friends/u_f2/u_me', true); A(g, 'accept 2/3: add myself to the requester\'s list (request is pending)', r);
  r = as(r.newDatabase, ME).write('/friendRequests/u_me/u_f2', null); A(g, 'accept 3/3: delete the request', r);
  // forging
  D(g, 'stranger cannot put themselves in my friends list', as(db, X).write('/friends/u_me/u_x', true));
  D(g, 'stranger cannot add me to theirs and then forge mutual friendship via my list', as(db, X).write('/friends/u_f1/u_x', true));
  A(g, 'stranger may write their own list (harmless alone)', as(db, X).write('/friends/u_x/u_me', true));
  D(g, "cannot edit someone else's list", as(db, X).write('/friends/u_me/u_f1', null));
  // unfriend (plus.js): remove both directions
  A(g, 'unfriend: remove myself from the friend\'s list', as(db, ME).write('/friends/u_f1/u_me', null)); A(g, 'unfriend: remove friend from own list', as(db, ME).write('/friends/u_me/u_f1', null));
  D(g, "a stranger cannot remove my friend", as(db, X).write('/friends/u_me/u_f1', null));
  // requests
  const rq = { fromUid: 'u_me', fromName: 'Me', fromEmail: 'me@e.com', fromPhoto: '', ts: NOW };
  A(g, 'send a request', as(db, ME).write('/friendRequests/u_f1/u_me', rq)); D(g, 'cannot forge fromUid', as(db, ME).write('/friendRequests/u_f1/u_me', { ...rq, fromUid: 'u_x' }));
  D(g, 'cannot send a request in someone else\'s name', as(db, X).write('/friendRequests/u_f1/u_me', rq));
  A(g, 'cancel my request', as(dbOf({ friendRequests: { u_f1: { u_me: rq } } }), ME).write('/friendRequests/u_f1/u_me', null));
  A(g, 'read my incoming requests', as(db, ME).read('/friendRequests/u_me')); D(g, "cannot read someone else's requests", as(db, X).read('/friendRequests/u_me'));
  A(g, 'reject a request', as(db, ME).write('/friendRequests/u_me/u_f2', null));
}

/* ───────── messages ───────── */
{
  const g = 'dms', db = dbOf();
  A(g, 'read my room', as(db, ME).read('/dms/u_f1_u_me')); D(g, 'stranger cannot read', as(db, X).read('/dms/u_f1_u_me'));
  A(g, 'last-80 query', as(db, ME).read('/dms/u_f1_u_me', { query: { orderByChild: 'ts', limitToLast: 80 } }));
  A(g, 'send a message', as(db, ME).write('/dms/u_f1_u_me/m3', msg())); A(g, 'send (push id)', as(db, F1).write('/dms/u_f1_u_me/m4', msg({ uid: 'u_f1' })));
  D(g, 'stranger cannot post', as(db, X).write('/dms/u_f1_u_me/m5', msg({ uid: 'u_x' }))); D(g, 'cannot spoof sender', as(db, ME).write('/dms/u_f1_u_me/m6', msg({ uid: 'u_f1' })));
  D(g, 'empty text', as(db, ME).write('/dms/u_f1_u_me/m7', msg({ text: '' }))); D(g, 'text > 2000', as(db, ME).write('/dms/u_f1_u_me/m8', msg({ text: 'x'.repeat(2001) })));
  D(g, 'missing photo field', as(db, ME).write('/dms/u_f1_u_me/m9', { uid: 'u_me', name: 'Me', text: 'x', ts: NOW }));
  A(g, 'delete my message', as(db, ME).write('/dms/u_f1_u_me/m2', null)); A(g, 'clear the whole room (unfriend)', as(db, ME).write('/dms/u_f1_u_me', null));
  A(g, 'typing indicator', as(db, ME).update('/chatMeta/u_f1_u_me/u_me', { typingAt: NOW })); A(g, 'read receipt', as(db, ME).update('/chatMeta/u_f1_u_me/u_me', { readAt: NOW }));
  D(g, "other participant's chatMeta node", as(db, ME).write('/chatMeta/u_f1_u_me/u_f1/typingAt', NOW)); D(g, 'unknown chatMeta field', as(db, ME).write('/chatMeta/u_f1_u_me/u_me/hack', 1));
  A(g, 'read chatMeta of my room', as(db, ME).read('/chatMeta/u_f1_u_me')); D(g, 'stranger reads chatMeta', as(db, X).read('/chatMeta/u_f1_u_me')); A(g, 'remove my chatMeta', as(db, ME).write('/chatMeta/u_f1_u_me/u_me', null));
}

/* ───────── stats, likes, feed, notifications ───────── */
{
  const g = 'stats-likes-notifications', db = dbOf();
  A(g, 'friend reads my stats', as(db, F1).read('/stats/u_me')); A(g, 'top-5 query', as(db, ME).read('/stats/u_f1/songs', { query: { orderByChild: 'count', limitToLast: 5 } }));
  A(g, 'count a play', as(db, ME).write('/stats/u_me/songs/vid1', { count: 1, title: 'T', lastPlayed: NOW })); D(g, "cannot write someone else's stats", as(db, ME).write('/stats/u_f1/songs/vid1/count', 99999));
  A(g, 'quiz score', as(db, ME).write('/stats/u_me/quiz', { week: '2026-W51', best: 800, updated: NOW })); D(g, "cannot fake a friend's quiz score", as(db, ME).write('/stats/u_f1/quiz', { week: '2026-W51', best: 99999, updated: NOW }));
  // Likes and the "feed" entry are written by the client but deliberately NOT allowed by the rules (nothing reads them; the Privacy Policy says they stay on the device)
  D(g, 'likes stay on the device (cloud write is closed on purpose)', as(db, ME).write('/likes/u_me/dQw4w9WgXcQ', { title: 'T', artist: 'A', thumb: '', ts: NOW })); D(g, 'feed stays closed on purpose', as(db, ME).write('/feed/u_me', { type: 'like', uid: 'u_me', title: 'T' }));
  A(g, 'unread notifications query', as(db, ME).read('/notifications/u_me', { query: { orderByChild: 'read', equalTo: false } })); A(g, 'latest 20', as(db, ME).read('/notifications/u_me', { query: { orderByChild: 'ts', limitToLast: 20 } }));
  A(g, 'mark as read', as(db, ME).write('/notifications/u_me/n1/read', true)); D(g, "cannot read someone's notifications", as(db, F1).read('/notifications/u_me')); D(g, 'cannot create a notification for someone else', as(db, ME).write('/notifications/u_f1/n9', { read: false, ts: NOW }));
}

/* ───────── collab playlists ───────── */
{
  const g = 'collab', db = dbOf();
  A(g, 'read', as(db, X).read('/collab/c1')); A(g, 'create (owner = me)', as(db, ME).write('/collab/c2', { name: 'My mix', owner: 'u_me', ownerName: 'Me', createdAt: NOW, members: { u_me: true } }));
  D(g, 'cannot create with a foreign owner', as(db, ME).write('/collab/c3', { name: 'x', owner: 'u_f1', ownerName: 'F', createdAt: NOW })); D(g, 'name > 60', as(db, ME).write('/collab/c4', { name: 'x'.repeat(61), owner: 'u_me', ownerName: 'Me', createdAt: NOW }));
  A(g, 'join (member)', as(dbOf(), X).write('/collab/c1/members/u_x', true)); D(g, 'cannot add someone else as a member', as(db, X).write('/collab/c1/members/u_f2', true));
  A(g, 'member adds a song', as(db, ME).write('/collab/c1/songs/s2', { title: 'Song', artist: 'A', thumb: '', addedBy: 'u_me' })); D(g, 'non-member cannot add a song', as(db, X).write('/collab/c1/songs/s3', { title: 'Song' }));
  D(g, 'song without title', as(db, ME).write('/collab/c1/songs/s4', { artist: 'A' })); A(g, 'member removes a song', as(db, ME).write('/collab/c1/songs/s1', null));
  A(g, 'member leaves', as(db, ME).write('/collab/c1/members/u_me', null)); A(g, 'owner deletes the playlist', as(db, F1).write('/collab/c1', null)); D(g, 'member cannot delete the playlist', as(db, ME).write('/collab/c1', null));
  D(g, 'member cannot rename', as(db, ME).write('/collab/c1/name', 'Renamed')); A(g, 'owner renames', as(db, F1).write('/collab/c1/name', 'Renamed'));
}

/* ───────── listen-together rooms ───────── */
{
  const g = 'rooms', db = dbOf();
  A(g, 'read', as(db, X).read('/rooms/r1')); A(g, 'create', as(db, ME).write('/rooms/r2', { name: 'Mine', host: 'u_me', createdAt: NOW, members: { u_me: { name: 'Me' } }, state: { videoId: 'abc', playing: false, pos: 0, at: NOW } }));
  D(g, 'cannot create as someone else\'s host', as(db, ME).write('/rooms/r3', { name: 'x', host: 'u_f1', createdAt: NOW })); D(g, 'cannot overwrite an existing room', as(db, ME).write('/rooms/r1', { name: 'x', host: 'u_me', createdAt: NOW }));
  A(g, 'join', as(db, X).write('/rooms/r1/members/u_x', { name: 'X' })); D(g, 'join without a name', as(db, X).write('/rooms/r1/members/u_x', { foo: 1 })); D(g, 'add someone else', as(db, X).write('/rooms/r1/members/u_f2', { name: 'F2' }));
  A(g, 'member changes the track', as(db, ME).write('/rooms/r1/state', { videoId: 'newvid', playing: true, pos: 5, at: NOW })); D(g, 'non-member cannot', as(db, X).write('/rooms/r1/state', { videoId: 'newvid', playing: true, pos: 5, at: NOW }));
  D(g, 'bad state shape', as(db, ME).write('/rooms/r1/state', { videoId: 'v', playing: 'yes', pos: 0, at: 1 })); A(g, 'host changes the track', as(db, F1).write('/rooms/r1/state', { videoId: 'v2', playing: true, pos: 0, at: NOW }));
  A(g, 'member reaction', as(db, ME).write('/rooms/r1/reactions/x1', { by: 'u_me', emoji: '🔥', name: 'Me', at: NOW })); D(g, 'reaction in another name', as(db, ME).write('/rooms/r1/reactions/x2', { by: 'u_f1', emoji: '🔥', name: 'F', at: NOW })); D(g, 'non-member reaction', as(db, X).write('/rooms/r1/reactions/x3', { by: 'u_x', emoji: '🔥', name: 'X', at: NOW }));
  A(g, 'member leaves', as(db, ME).write('/rooms/r1/members/u_me', null)); A(g, 'host closes', as(db, F1).write('/rooms/r1', null)); D(g, 'member cannot close', as(db, ME).write('/rooms/r1', null));
}

/* ───────── chess ───────── */
{
  const g = 'chess', GID = 'g_abc123XY';
  const game = (o) => Object.assign({ w: 'u_me', b: 'u_f1', wn: 'Me', bn: 'Friend One', by: 'u_me', st: 'invite', n: 0, ts: NOW, up: NOW }, o);
  const db = dbOf(), play = (o) => dbOf({ chess: { [GID]: game({ st: 'play', ...o }) } });
  A(g, 'invite a friend (I am white)', as(db, ME).write('/chess/' + GID, game())); A(g, 'invite a friend (I am black)', as(db, ME).write('/chess/' + GID, game({ w: 'u_f1', b: 'u_me', wn: 'F', bn: 'Me' })));
  D(g, 'invite a non-friend', as(db, ME).write('/chess/' + GID, game({ b: 'u_x' }))); D(g, 'create a game for two other people', as(db, X).write('/chess/' + GID, game({ w: 'u_f1', b: 'u_me', by: 'u_f1' })));
  D(g, 'creator field must be me', as(db, ME).write('/chess/' + GID, game({ by: 'u_f1' }))); D(g, 'must start in the invite state', as(db, ME).write('/chess/' + GID, game({ st: 'play' }))); D(g, 'must start at n = 0', as(db, ME).write('/chess/' + GID, game({ n: 5 })));
  D(g, 'same player on both sides', as(db, ME).write('/chess/' + GID, game({ b: 'u_me' }))); D(g, 'unknown field', as(db, ME).write('/chess/' + GID, game({ cheat: 1 }))); D(g, 'name > 60', as(db, ME).write('/chess/' + GID, game({ wn: 'x'.repeat(61) })));
  const inv = dbOf({ chess: { [GID]: game() } });
  A(g, 'invitee accepts', as(inv, F1).update('/chess/' + GID, { st: 'play', up: NOW + 1 })); D(g, 'creator cannot accept own invite', as(inv, ME).update('/chess/' + GID, { st: 'play' })); D(g, 'stranger cannot accept', as(inv, X).update('/chess/' + GID, { st: 'play' }));
  D(g, 'no moves before accepting', as(inv, ME).update('/chess/' + GID, { mv: 'e2e4', n: 1 })); A(g, 'decline / cancel (delete)', as(inv, F1).write('/chess/' + GID, null)); A(g, 'creator cancels (delete)', as(inv, ME).write('/chess/' + GID, null)); D(g, 'stranger cannot delete', as(inv, X).write('/chess/' + GID, null));
  // moves
  A(g, 'white plays the first move', as(play({ n: 0 }), ME).update('/chess/' + GID, { mv: 'e2e4', n: 1, up: NOW + 1 })); D(g, "black cannot move on white's turn", as(play({ n: 0 }), F1).update('/chess/' + GID, { mv: 'e2e4', n: 1 }));
  A(g, 'black answers', as(play({ n: 1, mv: 'e2e4' }), F1).update('/chess/' + GID, { mv: 'e2e4 e7e5', n: 2 })); D(g, 'white cannot move twice', as(play({ n: 1, mv: 'e2e4' }), ME).update('/chess/' + GID, { mv: 'e2e4 d2d4', n: 2 }));
  A(g, 'promotion move (6 chars appended)', as(play({ n: 2, mv: 'a b' }), ME).update('/chess/' + GID, { mv: 'a b e7e8q', n: 3 })); D(g, 'n must go up by exactly one', as(play({ n: 0 }), ME).update('/chess/' + GID, { mv: 'e2e4', n: 2 }));
  D(g, 'cannot rewrite history', as(play({ n: 2, mv: 'e2e4 e7e5' }), ME).update('/chess/' + GID, { mv: 'd2d4 d7d5 e2e4', n: 3 })); D(g, 'cannot append two moves at once', as(play({ n: 0 }), ME).update('/chess/' + GID, { mv: 'e2e4 e7e5 g1f3', n: 1 }));
  D(g, 'mv without n', as(play({ n: 0 }), ME).update('/chess/' + GID, { mv: 'e2e4' })); D(g, 'n without mv', as(play({ n: 0 }), ME).update('/chess/' + GID, { n: 1 })); D(g, 'stranger cannot move', as(play({ n: 0 }), X).update('/chess/' + GID, { mv: 'e2e4', n: 1 }));
  D(g, 'cannot swap players', as(play({ n: 0 }), ME).update('/chess/' + GID, { w: 'u_x' })); D(g, 'cannot move after the game ended', as(play({ st: 'end', res: '1-0', why: 'checkmate', n: 0 }), ME).update('/chess/' + GID, { mv: 'e2e4', n: 1 }));
  A(g, 'checkmating move is written together with the result', as(play({ n: 6, mv: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6' }), ME).update('/chess/' + GID, { mv: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7', n: 7, st: 'end', res: '1-0', why: 'checkmate', up: NOW }));
  // resign / draw
  A(g, 'white resigns (black wins)', as(play({ n: 3 }), ME).update('/chess/' + GID, { st: 'end', res: '0-1', why: 'resign' })); A(g, 'black resigns on white\'s turn', as(play({ n: 4 }), F1).update('/chess/' + GID, { st: 'end', res: '1-0', why: 'resign' }));
  D(g, 'resignation cannot claim a win for the resigner', as(play({ n: 3 }), ME).update('/chess/' + GID, { st: 'end', res: '1-0', why: 'resign' })); D(g, 'stranger cannot end a game', as(play({ n: 3 }), X).update('/chess/' + GID, { st: 'end', res: '1-0', why: 'resign' }));
  D(g, 'result without ending the game', as(play({ n: 3 }), ME).update('/chess/' + GID, { res: '0-1' })); D(g, 'invalid result value', as(play({ n: 3 }), ME).update('/chess/' + GID, { st: 'end', res: '2-0', why: 'resign' }));
  A(g, 'offer a draw', as(play({ n: 3 }), ME).update('/chess/' + GID, { dr: 'u_me' })); D(g, 'cannot offer a draw in the opponent\'s name', as(play({ n: 3 }), ME).update('/chess/' + GID, { dr: 'u_f1' }));
  A(g, 'accept a draw offer', as(play({ n: 3, dr: 'u_me' }), F1).update('/chess/' + GID, { st: 'end', res: '1/2-1/2', why: 'agreement', dr: null })); D(g, 'cannot accept my own draw offer', as(play({ n: 3, dr: 'u_me' }), ME).update('/chess/' + GID, { st: 'end', res: '1/2-1/2', why: 'agreement', dr: null }));
  D(g, 'draw by agreement without an offer', as(play({ n: 3 }), F1).update('/chess/' + GID, { st: 'end', res: '1/2-1/2', why: 'agreement' })); A(g, 'decline a draw offer', as(play({ n: 3, dr: 'u_me' }), F1).update('/chess/' + GID, { dr: null }));
  A(g, 'moving clears the offer', as(play({ n: 3, mv: 'a b c', dr: 'u_f1' }), F1).update('/chess/' + GID, { mv: 'a b c d', n: 4, dr: null }));
  // reading / listing
  A(g, 'player reads the game', as(play({ n: 0 }), F1).read('/chess/' + GID)); D(g, 'stranger cannot read the game', as(play({ n: 0 }), X).read('/chess/' + GID)); D(g, 'anonymous cannot read', as(play({ n: 0 }), null).read('/chess/' + GID));
  A(g, 'list my games as white', as(play({ n: 0 }), ME).read('/chess', { query: { orderByChild: 'w', equalTo: 'u_me' } })); A(g, 'list my games as black', as(play({ n: 0 }), F1).read('/chess', { query: { orderByChild: 'b', equalTo: 'u_f1' } }));
  D(g, "cannot list someone else's games", as(play({ n: 0 }), ME).read('/chess', { query: { orderByChild: 'w', equalTo: 'u_f1' } })); D(g, 'cannot read the whole chess node', as(play({ n: 0 }), ME).read('/chess'));
  A(g, 'player deletes a finished game', as(play({ st: 'end', res: '1-0', why: 'checkmate', n: 3 }), F1).write('/chess/' + GID, null));
}

/* ───────── server-only roots and unknown paths ───────── */
{
  const g = 'server-only', db = dbOf({ pushSubs: { u_me: { s: { endpoint: 'https://x', keys: {} } } }, pushRate: { a: 1 }, admin_log: { a: 1 }, giftCodes: { C: { max: 1 } }, vipGifts: { u_me: true } });
  for (const p of ['pushSubs', 'pushSubs/u_me', 'pushRate', 'admin_log', 'giftCodes', 'giftCodes/C', 'vipGifts', 'vipGifts/u_me']) { D(g, 'client cannot read /' + p, as(db, ME).read('/' + p)); D(g, 'client cannot write /' + p, as(db, ME).write('/' + p + '/x', 1)); }
  D(g, 'unknown root is closed', as(db, ME).write('/random/x', 1)); D(g, 'root is not readable', as(db, ME).read('/'));
}

for (const [k, v] of groups) console.log((v.bad ? 'FAIL  ' : 'PASS  ') + k + ': ' + (v.n - v.bad) + '/' + v.n + ' checks');
console.log(failed ? '\n' + failed + ' of ' + total + ' rule check(s) FAILED' : '\nAll ' + total + ' database-rule checks passed');
process.exit(failed ? 1 : 0);
