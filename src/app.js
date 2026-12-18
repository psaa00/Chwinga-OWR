import OBR from "@owlbear-rodeo/sdk";
import {CATALOG,BY_ID,TYPES,defaults,pool,roll} from "./catalog.js";
import {ID,KEY,SETTINGS,CHANNEL,ACK,state,title,owner,active,costs,uuid,record,grant,spend,advanceDay,enqueue,resolve} from "./model.js";
const token=i=>i.layer==="CHARACTER"&&i.type==="IMAGE";
const url=(name)=>new URL(name,location.href).href;
const errorText=e=>e instanceof Error?e.message:String(e);
const note=(message,kind="INFO")=>OBR.notification.show(message,kind).catch(console.error);
const settings=async()=>({...defaults,...(await OBR.room.getMetadata())[SETTINGS]});
const memory=new Map();
const secretKey=r=>ID+"/secret/"+OBR.room.id+"/"+OBR.player.id+"/"+r.id;
function getSecret(r,s,retry=false){const key=secretKey(r);let result=memory.get(key);try{result=JSON.parse(localStorage.getItem(key))||result;}catch{}if(retry||!result){result=roll(r.type,s);memory.set(key,result);try{localStorage.setItem(key,JSON.stringify(result));}catch{}}return result;}
function forget(r){const key=secretKey(r);memory.delete(key);try{localStorage.removeItem(key);}catch{}}
async function mutateRaw(id,fn){if(await OBR.player.getRole()!=="GM")throw Error("Только мастер может изменять данные.");if(!await OBR.scene.isReady())throw Error("Сцена закрыта.");let result,found=false;
await OBR.scene.items.updateItems([id],items=>{const i=items.find(token);if(!i)return;found=true;const s=state(i);result=fn(s,i);i.metadata[KEY]=s;});if(!found)throw Error("Токен больше не существует.");return result;}
let mutationQueue=Promise.resolve();
function mutate(id,fn){const work=()=>mutateRaw(id,fn);if(navigator.locks?.request)return navigator.locks.request(ID+"/"+OBR.room.id,work);const result=mutationQueue.then(work);mutationQueue=result.catch(()=>{});return result;}
async function badge(){if(await OBR.player.getRole()!=="GM"||!await OBR.scene.isReady()){await OBR.action.setBadgeText(undefined);return;}const n=(await OBR.scene.items.getItems(token)).reduce((a,i)=>a+state(i).requests.filter(r=>r.status==="pending").length,0);await OBR.action.setBadgeText(n?String(n):undefined);}
async function background(){
await OBR.contextMenu.create({id:ID+"/menu",icons:[{icon:url("icon.svg"),label:"Дары чвинга",filter:{min:1,max:1,every:[{key:"layer",value:"CHARACTER"},{key:"type",value:"IMAGE"}]}}],onClick(context,elementId){const id=context.items[0]?.id;if(!id)return;OBR.popover.open({id:ID+"/token-view",url:url("index.html")+"?token="+encodeURIComponent(id),width:440,height:600,anchorElementId:elementId});}});
let queue=Promise.resolve();
OBR.broadcast.onMessage(CHANNEL,event=>{queue=queue.then(()=>handle(event)).catch(console.error);});
const refresh=()=>badge().catch(console.error);OBR.scene.items.onChange(refresh);OBR.scene.onReadyChange(refresh);OBR.player.onChange(refresh);await refresh();
}
async function handle({data:d,connectionId}){
if(await OBR.player.getRole()!=="GM")return;
if(!d||typeof d.id!=="string"||d.id.length>80||typeof d.tokenId!=="string"||!["request","use"].includes(d.kind))return;
const party=await OBR.party.getPlayers();const sender=party.find(p=>p.connectionId===connectionId&&p.role==="PLAYER");if(!sender)return;
// Only one GM handles remote messages in rooms with multiple GM connections.
const me=await OBR.player.getConnectionId();const primary=[me,...party.filter(p=>p.role==="GM").map(p=>p.connectionId)].sort()[0];if(me!==primary)return;
const reply=async(ok,message)=>OBR.broadcast.sendMessage(ACK,{id:d.id,recipient:connectionId,ok,message});
try{
if(!await OBR.scene.isReady())throw Error("Мастер не открыл сцену.");
const [i]=await OBR.scene.items.getItems([d.tokenId]);if(!i||!token(i)||!i.visible||!owner(i))throw Error("Мастер должен привязать видимый токен к игроку.");
if(d.kind==="request"){
if(!["random",...Object.keys(TYPES)].includes(d.type))throw Error("Неизвестный тип чвинга.");
const prefs=await settings();if(!(d.type==="random"?Object.keys(TYPES).some(t=>pool(t,prefs).length):pool(d.type,prefs).length))throw Error("Нет доступных даров.");
const made=await mutate(i.id,s=>{if(!s.owner)throw Error("Нет владельца.");return enqueue(s,{id:d.id,type:d.type,requester:sender.id});});
if(made){try{getSecret({id:d.id,type:d.type},prefs);}catch{}await note("Новый запрос дара: "+title(i));}
await reply(true,"Ожидание мастера");
}else{
const result=await mutate(i.id,s=>{if(s.owner!==sender.id)throw Error("Это не ваш персонаж.");return spend(s,d.giftId,d.cost,d.id);});
if(result){const [updated]=await OBR.scene.items.getItems([i.id]);const g=state(updated).gifts.find(x=>x.id===d.giftId);await note(title(i)+": "+(BY_ID[g?.charmId]?.name||"дар")+" · осталось "+(g?.remaining??"—"));}
await reply(true,"Заряд списан");
}
}catch(e){await reply(false,errorText(e));}
}
const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const opt=(v,label,sel)=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(label)+'</option>';
const btn=(a,label,attrs="",cls="")=>'<button type="button" class="'+cls+'" data-action="'+a+'" '+attrs+'>'+esc(label)+'</button>';
const typeOpts=(sel="random",random=true)=>(random?opt("random","Случайная разновидность",sel):"")+Object.entries(TYPES).map(([v,n])=>opt(v,n,sel)).join("");
const info=c=>'<p class="effect">'+esc(c.effect)+'</p><small>'+esc(c.en)+' · '+esc(c.source)+(c.adapted?' · расширенная таблица':'')+'</small>';
let app,gm=false,me="",items=[],party=[],prefs=defaults,selected="",tab="",requestType="random",giveType="jungle",giveId="",status="",busy=false,ready=false,renderTimer;
const pendingAcks=new Map();
async function send(kind,payload){const id=uuid();let timer;const promise=new Promise((res,rej)=>{timer=setTimeout(()=>{pendingAcks.delete(id);rej(Error("Нет ответа мастера. Проверьте соединение и список даров перед повтором."));},9000);pendingAcks.set(id,{res,rej,timer});});try{await OBR.broadcast.sendMessage(CHANNEL,{id,kind,tokenId:selected,...payload});}catch(e){clearTimeout(timer);pendingAcks.delete(id);throw e;}return promise;}
const schedule=()=>{clearTimeout(renderTimer);renderTimer=setTimeout(()=>refresh().catch(e=>{status=errorText(e);render();}),80);};
async function refresh(){gm=await OBR.player.getRole()==="GM";ready=await OBR.scene.isReady();party=await OBR.party.getPlayers();prefs=await settings();items=ready?await OBR.scene.items.getItems(token):[];const list=available();if(!list.some(i=>i.id===selected)){const selection=ready?await OBR.player.getSelection():[];selected=list.find(i=>selection?.includes(i.id))?.id||list[0]?.id||"";}if(!gm&&tab!=="gifts")tab="gifts";render();}
const available=()=>items.filter(i=>gm||(i.visible&&owner(i)));
const formatHistory=h=>({grant:"Выдан",use:"Использован",expire:"Истёк",remove:"Удалён",edit:"Изменён"})[h.kind]||h.kind;
function render(){if(!app)return;const i=items.find(i=>i.id===selected),s=state(i),own=s.owner===me;const pending=items.flatMap(t=>state(t).requests.filter(r=>r.status==="pending").map(r=>({t,r})));
let html='<header><img src="icon.svg" alt=""><div><h1>Дары чвинга</h1><small>'+ (gm?"Мастер":"Игрок")+'</small></div></header>';
if(!ready){app.innerHTML=html+'<section>Откройте сцену в Owlbear Rodeo.</section>';return;}
html+='<nav>'+btn("tab","Персонажи",'data-tab="gifts"',tab==="gifts"?"selected":"")+(gm?btn("tab","Запросы ("+pending.length+")",'data-tab="requests"',tab==="requests"?"selected":"")+btn("tab","Таблицы",'data-tab="settings"',tab==="settings"?"selected":""):"")+'</nav>';
if(status)html+='<div role="status" class="notice">'+esc(status)+'</div>';
if(tab==="requests"&&gm){html+=pending.length?"":'<section class="empty">Нет ожидающих запросов.</section>';for(const {t,r} of pending){let candidate;try{candidate=getSecret(r,prefs);}catch{}const type=candidate?.type||(r.type==="random"?"jungle":r.type),c=BY_ID[candidate?.charmId];html+='<section data-request="'+esc(r.id)+'" data-token="'+esc(t.id)+'"><h2>'+esc(title(t))+'</h2><small>Запросил: '+esc(party.find(p=>p.id===r.requester)?.name||"игрок")+' · '+esc(TYPES[type])+'</small>'+(c?'<h3>'+esc(c.name)+'</h3>'+info(c):'<p>Нет доступного случайного дара.</p>')+'<label>Замена вручную<select data-replace>'+pool(type,prefs).map(c=>opt(c.id,c.name,candidate?.charmId)).join("")+'</select></label><div class="buttons">'+btn("approve","Подтвердить",c?"":"disabled","primary")+btn("replace","Выдать выбранный",pool(type,prefs).length?"":"disabled")+btn("reroll","Перебросить")+btn("reject","Отклонить","","danger")+'</div></section>';} }
else if(tab==="settings"&&gm){html+='<section><h2>Случайные таблицы</h2><p>Общие дары доступны всем разновидностям; особые — указанной среде. Расширенные сюжетные дары включены по просьбе группы. Все варианты в каждом пуле равновероятны.</p><label class="check"><input type="checkbox" data-ravnica '+(prefs.ravnica?"checked":"")+'> Дары Равники (9)</label><div class="counts">'+Object.keys(TYPES).map(t=>'<span>'+TYPES[t]+': '+pool(t,prefs).length+'</span>').join("")+'</div></section>'+CATALOG.map(c=>'<section class="compact"><label class="check"><input type="checkbox" data-enable="'+c.id+'" '+(!(prefs.disabled||[]).includes(c.id)?"checked":"")+(c.ravnica&&!prefs.ravnica?" disabled":"")+'>'+esc(c.name)+'</label><small>'+esc(c.pool.map(t=>TYPES[t]).join(" / "))+'</small>'+info(c)+'</section>').join("");}
else{html+='<section><label>Персонаж<select id="token">'+available().map(t=>opt(t.id,title(t)+(owner(t)===me&&!gm?" · мой":""),selected)).join("")+'</select></label>';
if(!i){html+='<p>Нет доступных токенов. '+(gm?"Добавьте изображение на слой персонажей.":"Попросите мастера назначить владельца.")+'</p></section>';}else{
if(gm){const users=[...new Map(party.filter(p=>p.role==="PLAYER").map(p=>[p.id,p])).values()];const known=users.some(p=>p.id===s.owner);html+='<label>Владелец<select id="owner">'+opt("","Не назначен",s.owner||"")+(s.owner&&!known?opt(s.owner,"Назначенный игрок (не в сети)",s.owner):"")+users.map(p=>opt(p.id,p.name,s.owner)).join("")+'</select></label><small>Привязка определяет, кто видит и расходует дары.</small>';}
else if(!own)html+='<p>Чужой персонаж: можно запросить дар для него, но не управлять его дарами.</p>';
html+='</section>';
if(!gm){const request=s.requests.find(r=>r.status==="pending");const last=s.requests.find(r=>r.requester===me||own);html+='<section><h2>Случайный дар</h2><label>Разновидность чвинга<select id="requestType">'+typeOpts(requestType)+'</select></label>'+ (request?'<div class="notice">Ожидание мастера</div>':btn("request","Запросить дар","","primary"))+(last&&last.status!=="pending"?'<small>Последний запрос: '+(last.status==="approved"?"дар получен":"отклонён")+'</small>':"")+'</section>';}
if(gm){const p=pool(giveType,prefs);if(!p.some(c=>c.id===giveId))giveId=p[0]?.id||"";html+='<section><h2>Мастерская выдача</h2><label>Разновидность<select id="giveType">'+typeOpts(giveType,false)+'</select></label><label>Дар<select id="giveId">'+p.map(c=>opt(c.id,c.name,giveId)).join("")+'</select></label>'+(BY_ID[giveId]?info(BY_ID[giveId]):"")+'<div class="buttons">'+btn("grant","Выдать дар",giveId?"":"disabled","primary")+btn("randomGrant","Выдать случайный",p.length?"":"disabled")+'</div></section>';}
if(gm||own){const gifts=s.gifts.filter(active);html+='<div class="section-title"><h2>Активные дары · '+gifts.length+'</h2>'+(gm?btn("day","Следующий игровой день"):"")+'</div>';if(!gifts.length)html+='<section class="empty">Пока нет активных даров.</section>';for(const g of gifts){const c=BY_ID[g.charmId];if(!c)continue;html+='<section data-gift="'+esc(g.id)+'"><div class="gift-head"><h3>'+esc(c.name)+'</h3><span class="pill">'+esc(g.remaining===null?"Пассивный":g.remaining+" / "+g.max)+'</span></div>'+info(c)+(g.days!==null?'<p class="duration">Дней осталось: '+g.days+(c.daily?' · заряды обновляются каждый игровой день':'')+'</p>':"")+'<div class="buttons">'+(g.remaining!==null?costs(c).map(x=>btn("use",x.label,'data-cost="'+x.cost+'"'+(g.remaining<x.cost?' disabled':""),"primary")).join(""):"")+(gm?btn("edit","Изменить",'')+btn("remove","Удалить","","danger"):"")+'</div></section>';}
html+='<details><summary>История · '+s.history.length+'</summary>'+s.history.map(h=>'<div class="history">'+esc(formatHistory(h))+' · '+esc(BY_ID[h.charmId]?.name||"дар")+(h.kind==="use"?' · остаток '+h.remaining:"")+'<small>'+new Date(h.at).toLocaleString("ru-RU")+'</small></div>').join("")+'</details>';}
}}
app.innerHTML=html+'<footer>DиDparty · D&D 5e (2014)</footer>';if(busy)app.querySelectorAll("button,input,select").forEach(e=>e.disabled=true);}
async function setPrefs(update){if(await OBR.player.getRole()!=="GM")throw Error("Только мастер.");const latest=await settings();await OBR.room.setMetadata({[SETTINGS]:{...latest,...update}});}
async function run(fn){if(busy)return;busy=true;status="";render();try{await fn();}catch(e){status=errorText(e);}finally{busy=false;await refresh().catch(e=>{status=errorText(e);render();});}}
async function ui(){app=document.querySelector("#app");me=await OBR.player.getId();gm=await OBR.player.getRole()==="GM";selected=new URLSearchParams(location.search).get("token")||"";tab="gifts";
const connection=await OBR.player.getConnectionId();OBR.broadcast.onMessage(ACK,async({data,connectionId})=>{if(data?.recipient!==connection)return;if(!(await OBR.party.getPlayers()).some(p=>p.connectionId===connectionId&&p.role==="GM"))return;const p=pendingAcks.get(data.id);if(!p)return;clearTimeout(p.timer);pendingAcks.delete(data.id);data.ok?p.res(data.message):p.rej(Error(data.message));});
OBR.scene.items.onChange(schedule);OBR.scene.onReadyChange(schedule);OBR.party.onChange(schedule);OBR.room.onMetadataChange(schedule);OBR.player.onChange(schedule);
app.addEventListener("change",e=>{const el=e.target,v=el.value;
if(el.id==="token"){selected=v;render();}else if(el.id==="requestType"){requestType=v;}else if(el.id==="giveType"){giveType=v;giveId="";render();}else if(el.id==="giveId"){giveId=v;render();}else if(el.id==="owner"){run(async()=>{await mutate(selected,s=>{if(s.requests.some(r=>r.status==="pending"))throw Error("Сначала обработайте запрос.");s.owner=v||null;});status="Владелец сохранён."});}else if(el.hasAttribute("data-ravnica")){const checked=el.checked;run(()=>setPrefs({ravnica:checked}));}else if(el.dataset.enable){const id=el.dataset.enable,checked=el.checked;run(async()=>{const p=await settings();await setPrefs({disabled:checked?(p.disabled||[]).filter(x=>x!==id):[...new Set([...(p.disabled||[]),id])]});});}});
app.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b||busy)return;const a=b.dataset.action;if(a==="tab"){tab=b.dataset.tab;status="";render();return;}
const card=b.closest("[data-request]");const reqId=card?.dataset.request,tid=card?.dataset.token;const replacement=card?.querySelector("[data-replace]")?.value;const gid=b.closest("[data-gift]")?.dataset.gift;
run(async()=>{switch(a){
case "request":await send("request",{type:requestType});status="";break;
case "use":{const cost=Number(b.dataset.cost);if(gm){await mutate(selected,s=>spend(s,gid,cost,uuid()));status="Заряд списан";}else status=await send("use",{giftId:gid,cost});break;}
case "grant":case "randomGrant":{const sel=a==="grant"?{type:giveType,charmId:giveId}:roll(giveType,prefs);await mutate(selected,s=>grant(s,sel.charmId,sel.type));status="Выдан: "+BY_ID[sel.charmId].name;break;}
case "day":await mutate(selected,s=>advanceDay(s));status="Прошёл один игровой день.";break;
case "remove":if(confirm("Убрать дар из активных?"))await mutate(selected,s=>{const g=s.gifts.find(g=>g.id===gid&&active(g));if(g){g.status="removed";record(s,{kind:"remove",charmId:g.charmId});}});break;
case "edit":{const current=state(items.find(i=>i.id===selected)).gifts.find(g=>g.id===gid);if(!current)break;const chargeInput=current.remaining!==null?prompt("Остаток зарядов (0–"+current.max+")",current.remaining):null;const dayInput=current.days!==null?prompt("Осталось игровых дней",current.days):null;if(chargeInput===null&&dayInput===null)break;const n=chargeInput===null?null:Number(chargeInput),d=dayInput===null?null:Number(dayInput);if((n!==null&&(!chargeInput.trim()||!Number.isInteger(n)||n<0||n>current.max))||(d!==null&&(!dayInput.trim()||!Number.isInteger(d)||d<0||d>365)))throw Error("Введите допустимое целое число.");await mutate(selected,s=>{const g=s.gifts.find(g=>g.id===gid&&active(g));if(!g)return;if(n!==null)g.remaining=n;if(d!==null)g.days=d;if(g.days===0||(g.remaining===0&&!BY_ID[g.charmId].daily))g.status="expired";record(s,{kind:"edit",charmId:g.charmId});});break;}
case "approve":case "replace":case "reject":case "reroll":{const r=state(items.find(i=>i.id===tid)).requests.find(r=>r.id===reqId&&r.status==="pending");if(!r)throw Error("Запрос уже обработан.");if(a==="reroll"){getSecret(r,prefs,true);status="Результат переброшен.";break;}let chosen=null;if(a!=="reject"){const candidate=getSecret(r,prefs);chosen=a==="replace"?{type:candidate.type,charmId:replacement}:candidate;if(!pool(chosen.type,prefs).some(c=>c.id===chosen.charmId))throw Error("Дар отключён. Перебросьте или замените.");}await mutate(tid,s=>resolve(s,reqId,chosen));forget(r);status=a==="reject"?"Запрос отклонён.":"Дар подтверждён.";break;}
}});});await refresh();}
OBR.onReady(()=>{(document.body.dataset.background?background():ui()).catch(e=>{console.error(e);if(!document.body.dataset.background)document.querySelector("#app").textContent="Ошибка подключения: "+errorText(e);});});
