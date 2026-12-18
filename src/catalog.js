const DMG="Dungeon Master's Guide (2014)", TOA="Tomb of Annihilation", ICE="Icewind Dale: Rime of the Frostmaiden", CM="Candlekeep Mysteries: Alkazaar’s Appendix", GGR="Guildmasters’ Guide to Ravnica";
export const TYPES={jungle:"Тропический",desert:"Пустынный",snow:"Снежный"};
export const ALL_TYPES=Object.keys(TYPES);
const c=(id,name,en,source,pool,charges,effect,extra={})=>({id,name,en,source,pool,charges,effect,...extra});
export const CATALOG=[
c("haven","Дар убежища путника","Charm of the Traveler’s Haven",ICE,ALL_TYPES,3,"Действием сотворите «Хижину Леомунда» без компонентов."),
c("nine","Дар девяти жизней","Charm of Nine Lives",TOA,["jungle"],9,"При получении урона, снижающего хиты до 0, можно остаться с 1 хитом.",{adapted:true}),
c("slayer","Дар убийцы","Charm of the Slayer",TOA,ALL_TYPES,null,"Один ваш меч становится убийцей драконов или великанов (выбор мастера) на 9 дней.",{days:9,adapted:true}),
c("maimed","Дар восстановления тела","Charm of the Maimed",TOA,["jungle"],1,"Восстановите утраченный орган или часть тела.",{adapted:true}),
c("animal","Дар призыва животных","Charm of Animal Conjuring",DMG,ALL_TYPES,3,"Действием сотворите «Призыв животных» 3-го уровня."),
c("treasure","Дар чутья сокровищ","Charm of Treasure Sense",TOA,["jungle"],null,"Действием определите по запаху расположение драгоценных камней и металлов в пределах 30 футов.",{days:3,adapted:true}),
c("heroism","Дар героизма","Charm of Heroism",DMG,ALL_TYPES,1,"Действием получите эффект зелья героизма."),
c("storm","Дар бури","Charm of the Storm","Dragon of Icespire Peak",ALL_TYPES,3,"Действием сотворите «Молнию» 3-го уровня.",{adapted:true}),
c("biting","Дар кусачего холода","Charm of Biting Cold",ICE,["snow"],3,"Бонусным действием усилите атаки оружием: каждое попадание в течение минуты наносит дополнительно 1к6 урона холодом."),
c("feather","Дар плавного падения","Charm of Feather Falling",ICE,ALL_TYPES,null,"Получите эффект кольца плавного падения на 10 дней.",{days:10}),
c("walker","Дар снежного странника","Charm of the Snow Walker",ICE,["snow"],3,"Действием на 24 часа: вы и союзники в 15 футах игнорируете труднопроходимые снег и лёд; видите сквозь плотный снег до 60 футов; защищены от экстремального холода, но не от урона холодом."),
c("vitality","Дар жизненной силы","Charm of Vitality",DMG,ALL_TYPES,1,"Действием получите эффект зелья жизненной силы."),
c("restoration","Дар восстановления","Charm of Restoration",DMG,ALL_TYPES,6,"Действием сотворите «Малое восстановление» за 2 заряда либо «Высшее восстановление» за 4 заряда.",{costs:[{cost:2,label:"Малое · 2"},{cost:4,label:"Высшее · 4"}]}),
c("cold","Дар сопротивления холоду","Charm of Cold Resistance",ICE,["snow"],1,"Действием получите сопротивление урону холодом на 24 часа."),
c("troll","Дар ледяного тролля","Charm of the Ice Troll",ICE,["snow"],1,"Реакцией при получении урона холодом обнулите его и восстановите хиты в размере половины предотвращённого урона."),
c("snowball","Дар снежного удара","Charm of Snowball Strike",ICE,["snow"],5,"Бонусным действием создайте и бросьте снежок свободной рукой. Магическая дальнобойная атака (владение; 20/60 фт., 1к4 холода). Крит на 19–20 ослепляет до конца следующего хода цели. Снежок исчезает после броска или в конце хода; без свободной руки заряд теряется."),
c("bounty","Дар изобилия","Charm of Bounty",ICE,["snow"],3,"Действием сотворите «Сотворение пищи и воды» без компонентов."),
c("water","Дар водоноса","Charm of the Water Bearer",CM,["desert"],3,"Создайте до 1 галлона пресной воды в имеющихся пустых ёмкостях. До трёх раз за игровой день, на протяжении 10 дней.",{days:10,daily:true}),
c("crystal","Дар хрустального сердца","Charm of the Crystal Heart",TOA,["jungle"],null,"Иммунитет к колющему и рубящему урону немагических атак; уязвимость к дробящему урону.",{days:10,adapted:true}),
c("darkvision","Дар тёмного зрения","Charm of Darkvision",ICE,ALL_TYPES,3,"Действием сотворите «Тёмное зрение» без компонентов."),
c("ghoul","Дар гуля","Charm of the Ghoul",TOA,["jungle"],3,"Действием съешьте кусочек плоти гуманоида, умершего не более суток назад; восстановите 3к8+3 хита.",{adapted:true}),
c("mirage","Дар миража","Charm of the Mirage",CM,["desert"],1,"Действием сотворите «Галлюцинацию местности», Сл 15."),
c("hag","Дар раздутой карги","Charm of the Swollen Hag",TOA,["jungle"],3,"Действием выплюньте лягушку, которая понимает вас и выполняет команды.",{adapted:true}),
...[
["orzhov","Оржов","«Проклятие» или «Ужас»; либо реакцией оставьте видимое существо в 30 футах с 1 хитом вместо 0."],
["izzet","Иззетов","«Рассеивание магии» или «Молния»; либо действием восстановите ячейку не выше 3-го уровня."],
["selesnya","Селезнии","«Аура живучести» или «Призыв животных»; либо действием дайте трём существам в 30 футах сопротивление дробящему, колющему и рубящему урону до конца вашего следующего хода."],
["azorius","Азориусов","«Удержание личности» 3-го уровня, «Приказ» или «Контрзаклинание»."],
["boros","Боросов","«Плащ крестоносца» или «Ускорение»; либо «Направляющий снаряд» с восстановлением хитов на величину нанесённого урона."],
["rakdos","Ракдосов","«Корона безумия», «Адское возмездие» или «Дребезги»."],
["dimir","Димиров","«Мерцание» или «Сон» 3-го уровня; либо реакцией при уроне телепортируйтесь на 30 фт. в свободное видимое место и станьте невидимым до начала следующего хода, атаки или заклинания."],
["gruul","Груулов","«Героизм» или «Громовая волна» 3-го уровня; либо реакцией повторите промахнувшуюся атаку оружием по той же цели."],
["golgari","Голгари","«Рассеивание магии», «Псевдожизнь» 3-го уровня или «Зловонное облако»."]
].map(([id,name,effect])=>c(id,"Дар "+name,id[0].toUpperCase()+id.slice(1)+" Charm",GGR,ALL_TYPES,1,effect,{ravnica:true,adapted:true}))
];
export const BY_ID=Object.fromEntries(CATALOG.map(x=>[x.id,x]));
export const defaults={ravnica:false,disabled:[]};
export function pool(type,settings=defaults){return CATALOG.filter(c=>c.pool.includes(type)&&(!c.ravnica||settings.ravnica)&&!(settings.disabled||[]).includes(c.id));}
export function roll(type,settings=defaults,rng=Math.random){const types=(type==="random"?ALL_TYPES:[type]).filter(t=>pool(t,settings).length);if(!types.length)throw Error("Для выбранного типа нет доступных даров.");const t=types[Math.floor(rng()*types.length)];const p=pool(t,settings);return {type:t,charmId:p[Math.floor(rng()*p.length)].id};}
