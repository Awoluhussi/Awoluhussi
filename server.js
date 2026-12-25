const http = require('http'), fs = require('fs');
const WAIT = 30, PRICE = 10;
const players = new Map();
let round;

function newRound() {
  round = { open: true, left: WAIT, called: [], cards: new Map(), winners: [] };
  for (const p of players.values()) if (p.points < PRICE) p.points = 20;
}
function makeCard(no) {
  let s = no * 7919;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cols = [0,1,2,3,4].map(c => {
    const pool = Array.from({length:15}, (_, i) => c * 15 + i + 1);
    return [0,1,2,3,4].map(() => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  });
  const g = [0,1,2,3,4].map(r => cols.map(col => col[r]));
  g[2][2] = 0;
  return g;
}
function wins(g) {
  const i = [0,1,2,3,4];
  const lines = [...g, ...i.map(c => g.map(r => r[c])), i.map(k => g[k][k]), i.map(k => g[k][4-k])];
  return lines.some(l => l.every(n => n === 0 || round.called.includes(n)));
}
function callNumber() {
  let n;
  do n = 1 + Math.floor(Math.random() * 75); while (round.called.includes(n));
  round.called.push(n);
  const won = [...round.cards].filter(([no]) => wins(makeCard(no)));
  if (!won.length) return;
  const share = Math.floor(round.cards.size * PRICE / won.length);
  for (const [no, id] of won) { players.get(id).points += share; round.winners.push(no); }
  setTimeout(newRound, 7000);
}
let tick = 0;
setInterval(() => {
  if (round.open) {
    if (--round.left > 0) return;
    if (!round.cards.size) { round.left = WAIT; return; }
    round.open = false;
  } else if (!round.winners.length && ++tick % 2 === 0) callNumber();
}, 1000);

function player(id) {
  if (!players.has(id)) players.set(id, { points: 20 });
  return players.get(id);
}
function state(id) {
  const mine = [...round.cards].filter(c => c[1] === id).map(c => c[0]);
  return {
    open: round.open, left: round.left, called: round.called, winners: round.winners,
    taken: [...round.cards.keys()], points: player(id).points,
    mine: mine.map(no => ({ no, grid: makeCard(no) }))
  };
}
function send(res, code, data, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' });
  res.end(type === 'application/json' ? JSON.stringify(data) : data);
}
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const id = String(url.searchParams.get('id') || '').slice(0, 40);
  if (url.pathname === '/') return send(res, 200, fs.readFileSync('public/index.html'), 'text/html');
  if (!id) return send(res, 400, { error: 'no id' });
  if (url.pathname === '/api/pick' && req.method === 'POST') {
    const no = Number(url.searchParams.get('card')), p = player(id);
    const owner = round.cards.get(no);
    const count = [...round.cards.values()].filter(x => x === id).length;
    if (round.open && Number.isInteger(no) && no >= 1 && no <= 400) {
      if (owner === id) { round.cards.delete(no); p.points += PRICE; }
      else if (!owner && count < 2 && p.points >= PRICE) { round.cards.set(no, id); p.points -= PRICE; }
    }
    return send(res, 200, state(id));
  }
  if (url.pathname === '/api/state') return send(res, 200, state(id));
  send(res, 404, { error: 'not found' });
}).listen(process.env.PORT || 3000);
newRound();
require('./bot.js');
