// Офлайн-режим «Зайки-кролики». Игра берётся из сети (обновления видны сразу), без сети — из кэша.
const VERSION = 'zaiki-v8';
const MUSIC = ['day','mila','zhora','kuzya','mama','papa','babushka','ded','nika','goga','sonya','night'].map(k => `./music/${k}.mp3`);
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES).then(() => Promise.all([c.add('voices.json').catch(() => {}), c.addAll(MUSIC).catch(() => {})])))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.endsWith('/voices.json')) {
    // голоса: сначала из сети (чтобы новые записи сразу доходили), без сети — из кэша
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp=res.clone(); caches.open(VERSION).then(c => c.put('voices.json', cp)); } return res; })
      .catch(() => caches.match('voices.json')));
  } else if (u.origin === location.origin && (e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html'))) {
    // сама игра: сначала из сети (обновления видны сразу), без сети — из кэша
    e.respondWith(fetch(e.request, {cache:'no-cache'}).then(res => { if (res.ok) { const cp=res.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); } return res; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
  } else if (u.origin === location.origin) {
    e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request).then(res => { if (res.ok && u.pathname.includes('/music/')) { const cp=res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return res; })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(VERSION).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }).catch(() => r))));
  }
});
