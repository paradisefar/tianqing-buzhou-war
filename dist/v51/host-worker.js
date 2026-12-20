/* Only the room owner starts this worker. The guest never ticks a second game. */
'use strict';
importScripts('kernel.js?v=410','war.js?v=511','authority.js?v=511');
const match = new self.TianqingDuel();
match.pinHost = true;
const owner = match.join(match.code);
const TIMEOUT = 60000;

// Copy only the small command vocabulary the simulation can consume. No
// session keys or peer identity are ever recorded in the replay.
function order(input) {
  if (!input || typeof input.kind !== 'string') throw Error();
  const action = {};
  for (const key of ['seq','round','id','i','k','revision','target','producer','enemy','mine','form','value']) {
    if (Number.isFinite(input[key])) action[key] = input[key];
  }
  for (const key of ['kind','mode','id','key']) {
    if (typeof input[key] === 'string' && /^[a-z0-9]{1,16}$/i.test(input[key])) action[key] = input[key];
  }
  for (const key of ['on','swap','extra','append']) {
    if (typeof input[key] === 'boolean') action[key] = input[key];
  }
  if (Array.isArray(input.ids)) action.ids = input.ids.slice(0,512).filter(Number.isInteger);
  if (input.pos && Number.isFinite(input.pos.x) && Number.isFinite(input.pos.y)) {
    action.pos = {x:input.pos.x,y:input.pos.y};
  }
  return action;
}

let pinned=false;
self.onmessage = ({data:{id,remote,endpoint,body,balance}}) => {
  if(!pinned&&balance){TQBalance.apply(balance);pinned=true}
  let result;
  try {
    const token = remote ? body.token : owner.token;
    if (remote && token === owner.token) throw Error();
    if (endpoint === 'join') {
      result = remote ? match.join(match.code, token) : owner;
    } else if (endpoint === 'sync' && Array.isArray(body.actions)) {
      // A host leaving destroys the worker; never promote a guest to host.
      result = match.sync({token,actions:body.actions.slice(0,40).map(order)});
    } else throw Error();
  } catch {
    result = {error:'房间指令异常，请重新加入。'};
  }
  postMessage({id,result});
};
setInterval(() => {
  const now = Date.now();
  if (match.game?.over === -1) {
    const missing = match.seats.find(p => now-p.at > TIMEOUT);
    if (missing) {
      match.act(missing,{kind:'surrender'});
      // Keep the post-match state visible before releasing an abandoned seat.
      missing.at = now;
    }
  }
  match.tick(now);
}, DT*1000);
