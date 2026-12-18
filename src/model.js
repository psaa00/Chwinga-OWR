import {BY_ID} from "./catalog.js";
export const ID="com.didparty.chwinga", KEY=ID+"/token", SETTINGS=ID+"/settings", CHANNEL=ID+"/request", ACK=ID+"/ack";
export const empty=()=>({version:1,owner:null,gifts:[],requests:[],history:[],ops:[]});
export function state(item){const s=item?.metadata?.[KEY];return s?.version===1?JSON.parse(JSON.stringify(s)):empty();}
export const title=item=>item?.text?.plainText?.trim()||item?.name||"Персонаж";
export const owner=item=>state(item).owner;
export const active=g=>g.status==="active";
export const costs=c=>c.costs||[{cost:1,label:"Использовать"}];
export const uuid=()=>crypto.randomUUID();
export function record(s,event){s.history.unshift({at:Date.now(),...event});s.history=s.history.slice(0,40);}
export function grant(s,charmId,type,requestId=null){const c=BY_ID[charmId];if(!c||!c.pool.includes(type))throw Error("Дар не подходит разновидности.");if(s.gifts.filter(active).length>=50)throw Error("Лимит активных даров: 50.");
const g={id:uuid(),charmId,type,remaining:c.charges,max:c.charges,days:c.days??null,status:"active",at:Date.now()};s.gifts=[g,...s.gifts.filter(active),...s.gifts.filter(g=>!active(g)).slice(0,29)];record(s,{kind:"grant",charmId,requestId});return g;}
export function spend(s,giftId,cost,opId){if(s.ops.includes(opId))return false;const g=s.gifts.find(g=>g.id===giftId&&active(g));const c=BY_ID[g?.charmId];if(!g||!c||g.remaining===null||!costs(c).some(x=>x.cost===cost)||g.remaining<cost)throw Error("Недостаточно зарядов или дар недоступен.");g.remaining-=cost;if(g.remaining===0&&!c.daily)g.status="spent";s.ops=[opId,...s.ops].slice(0,80);record(s,{kind:"use",charmId:g.charmId,remaining:g.remaining,cost});return true;}
export function advanceDay(s){for(const g of s.gifts.filter(active)){if(g.days===null)continue;g.days=Math.max(0,g.days-1);if(g.days===0){g.status="expired";record(s,{kind:"expire",charmId:g.charmId});}else if(BY_ID[g.charmId]?.daily)g.remaining=g.max;}}
export function enqueue(s,r){if(s.requests.some(x=>x.id===r.id))return false;if(s.requests.some(x=>x.status==="pending"))throw Error("У персонажа уже есть ожидающий запрос.");s.requests=[{id:r.id,requester:r.requester,type:r.type,status:"pending",at:Date.now()},...s.requests].slice(0,30);return true;}
export function resolve(s,requestId,selection){const r=s.requests.find(x=>x.id===requestId&&x.status==="pending");if(!r)throw Error("Запрос уже обработан.");if(selection){grant(s,selection.charmId,selection.type,r.id);r.status="approved";r.charmId=selection.charmId;}else{r.status="rejected";}return r;}
