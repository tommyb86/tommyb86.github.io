// The long game: crumbs make levels, levels make skills, and the locals hand out jobs, votes and hats.
export const MAXLV = 60, OLDTOP = 40;
// To level 15 the steps grow gently. After that each one is a good deal bigger than the last.
// Past 40 a step costs MORE times that, because a bird with a full tree earns that much faster.
export const MORE = 1.9, wasFor = lv => { const v = lv <= 15 ? 800 * (lv - 1) ** 1.12 - 400 : 23000 * 1.05 ** (lv - 16); return Math.round(v / 50) * 50; }, needFor = lv => lv > OLDTOP ? Math.round(wasFor(lv) * MORE / 100) * 100 : wasFor(lv);
const SUM = [0, 0], WAS = [0, 0]; for (let i = 2; i <= MAXLV; i++) { SUM[i] = SUM[i - 1] + needFor(i); WAS[i] = WAS[i - 1] + wasFor(i); }
// Crumbs from before the steps past 40 got dearer: the same level, and just as far through it
export const wasTo = lv => WAS[lv], dearer = xp => { if (xp <= WAS[OLDTOP]) return xp; let l = OLDTOP; while (l < MAXLV && xp >= WAS[l + 1]) l++; return l === MAXLV ? SUM[l] + xp - WAS[l] : SUM[l] + Math.ceil((xp - WAS[l]) / (WAS[l + 1] - WAS[l]) * (SUM[l + 1] - SUM[l])); };
export const sumTo = lv => SUM[Math.min(MAXLV, lv)];
export const levelOf = (xp, cap = MAXLV) => { let l = 1; const top = Math.min(cap, MAXLV); while (l < top && xp >= SUM[l + 1]) l++; if (l === MAXLV) return { lv: l, f: 1, have: 0, need: 0 }; const need = SUM[l + 1] - SUM[l], have = Math.min(need, Math.round(xp - SUM[l])); return { lv: l, f: Math.max(0, have / need), have, need }; };
// The first version stopped at 15 and got there far too fast. Its sums are kept so that nobody who played it loses a level.
export const oldLevel = xp => { let l = 1, a = 0; for (; l < 15; l++) { const n = Math.round(300 * l ** 1.35 / 50) * 50 + 200; if (xp < a + n) return { lv: l, f: (xp - a) / n, over: 0 }; a += n; } return { lv: 15, f: 0, over: xp - a }; };
// Every fifth level from 15 has a trial in front of it. Crumbs alone won't get you past.
export const TRIALS = [
  { id: 'blitz', at: 15, n: 8, t: 'bin', secs: 90, name: 'Bin blitz', todo: 'Tip 8 bins in 90 seconds', tip: 'The clock starts with the first bin' },
  { id: 'slip', at: 20, n: 3, t: 'slip', name: 'Clean getaway', todo: 'Lose Bazza 3 times in a row without being blown over', tip: 'Make a ruckus, then get up high and away' },
  { id: 'show', at: 25, n: 5, t: 'medal', name: 'Show-off', todo: 'Win silver or better in 5 arcade runs', tip: 'Medals you already have count' },
  { id: 'haul', at: 30, n: 5000, t: 'fly', name: 'The long haul', todo: 'Fly 5 km without touching down', tip: 'Roofs, water and streets all count as down' },
  { id: 'gold', at: 35, n: 40, t: 'gold', name: 'Forty golden chips', todo: 'Have 40 golden chips', tip: 'They are all on rooftops' },
  // past 40. Nothing here needs a talent, a fight or a place you might not have, so nobody can get stuck
  { id: 'full', at: 40, n: 3, t: 'full', name: 'Full council meeting', todo: 'Lose Bazza, Shane and the net ute 3 times without being hit', tip: 'Give Bazza the slip and he calls Shane. Lose them both and they send the ute. Lose all three and that\'s one' },
  { id: 'flumes', at: 45, n: 3, t: 'slide', secs: 60, name: 'No running by the pool', todo: 'Go down all 3 big slides at Chermside pool in a minute', tip: 'They start on top of the timber tower. The clock starts at the bottom of the first one' },
  { id: 'kerb', at: 50, n: 8, t: 'burb', secs: 240, name: 'Kerbside collection', todo: 'Tip a bin in 8 different suburbs in 4 minutes', tip: 'Start in the inner city, where the suburbs are small. The clock starts with the first bin' },
  { id: 'degu', at: 55, n: 75, t: 'hold', name: 'Degustation', todo: 'Keep a ×12 combo going for 75 seconds', tip: 'Never the same thing twice in a row. Go where the crowds are' },
];
export const TITLES = [[1, 'Fledgling'], [3, 'Tip turkey, apprentice'], [5, 'Certified bin chicken'], [7, 'Picnic pirate'], [9, 'First on the street to put the bins out'], [11, 'Food court regular'], [13, 'Alderbird'], [16, 'Lord Mayor in waiting'], [20, 'Chair of the body corporate'], [25, 'Local identity'], [30, 'Known to council'], [35, 'Front page of the local paper'], [40, 'The Great Southern Ibis'], [44, 'Has never paid for a CityCat'], [47, 'Out on good behaviour'], [50, 'Has right of way on Logan Road'], [54, 'Heritage listed'], [57, 'On the sign when you drive into Brisbane'], [59, 'Almost a landmark'], [60, 'The Big Bin Chicken']];
export const titleOf = (lv, mayor) => mayor && lv < 20 ? 'Lord Mayor of Bins' : [...TITLES].reverse().find(t => lv >= t[0])[1];

export const SKILLS = [
  { k: 'wing', name: 'Strong wings', d: ['Fly 12% faster', 'Fly 24% faster', 'Fly 36% faster'] },
  { k: 'beak', name: 'Hard beak', d: ['Bins tip in 2 pecks', 'Bins tip in 1 peck', '1 peck, and more falls out'] },
  { k: 'lungs', name: 'Big lungs', d: ['Honk reaches 12 metres', 'Honk reaches 16 metres', 'Honk reaches 22 metres'] },
  { k: 'gut', name: 'Iron gut', d: ['Combos last a third longer', 'Combos last twice as long', 'Combos go up to ×16'] },
  { k: 'eyes', name: 'Sharp eyes', d: ['Power-ups last longer', 'See chips from further away', 'Both of those, a lot more'] },
  { k: 'feet', lv: 42, name: 'Quick feet', d: ['Run 20% faster', 'Run 40% faster', 'Run 60% faster'] },
  { k: 'hand', lv: 52, name: 'Old hand', d: ['Your Use button is ready a fifth sooner', 'Ready a third sooner', 'Ready in half the time'] },
];
// Talents change what you can do, not how much. Two steps each, and they open one by one as you climb.
export const TALENTS = [
  { k: 'straw', lv: 6, name: 'Long straw', d: ['Scraps close by slide over to you', 'Reaches twice as far, and works flying low'] },
  { k: 'warm', lv: 8, name: 'Hot air', d: ['Fly into an orange column to shoot up 100 metres', 'It lifts you higher, then hurls you forward'] },
  { k: 'sling', lv: 11, name: 'Slingshot', d: ['Flap out of a dive to shoot forward', 'Go further, and tip every bin you clip'] },
  { k: 'surf', lv: 14, name: 'Bin surfer', d: ['Fly into a bin and ride it down the street', 'Ride twice as long, and downhill is quicker'] },
  { k: 'boom', lv: 16, name: 'Big honk', d: ['Hold Honk, and bins around you fall over', 'Wider, and it throws you into the sky'] },
  { k: 'skim', lv: 18, name: 'River skimmer', d: ['Fly low over water to race along it', 'Prawns jump into your beak as you go'] },
  { k: 'swoop', lv: 20, name: 'Swooping season', d: ['Hold Dive over someone\'s lunch to snatch it', 'Keep holding to swoop the next two as well'] },
  { k: 'nose', lv: 23, name: 'Nose for it', d: ['Your honk lights up golden chips and junk nearby', 'Sniffs out twice as far, and new places too'] },
  { k: 'flock', lv: 26, name: 'Flock boss', d: ['Two ibises join you. Honk, and mates tip 2 bins', 'Honk, and your mates tip 5 bins'] },
  { k: 'gust', lv: 29, name: 'Leaf blower rider', d: ['Bazza\'s blower shoots you skyward instead', 'And he drops his lunch every time'] },
  { k: 'night', lv: 32, name: 'Night shift', d: ['After dark, the Ruckus bar only fills if your trial needs a chase', 'After dark, bins tip as you walk past'] },
  { k: 'kite', lv: 35, name: 'Kite', d: ['Glide for ages, hardly sinking', 'Glide forever, and faster'] },
  // past 40: one for each place you can find yourself. How they work is in tricks.js
  { k: 'hitch', lv: 41, name: 'Hitchhiker', d: ['Dive on to a car, ute or bus and ride on the roof', 'Tap Wheel up there and you do the driving'] },
  { k: 'bomb', lv: 43, name: 'Bomb dive', d: ['Dive into a pool or the river and shoot sky-high', 'The wave knocks over every bin nearby'] },
  { k: 'bowl', lv: 46, name: 'Bin bowling', d: ['Kick a tipped bin and it bowls over the next ones', 'It rolls twice as far and goes looking for more'] },
  { k: 'possum', lv: 48, name: 'Possum noises', d: ['Stomp on a roof and they run out with their dinner', 'The whole street comes, and brings the bins out'] },
  { k: 'shark', lv: 51, name: 'Bull shark', d: ['Afloat, hold Shark. The whole bank drops its lunch', 'Swim faster, and Flap leaps you out of the water'] },
  { k: 'toll', lv: 53, name: 'Toll booth', d: ['Stand on a road and hold Toll. Drivers pay in food', 'Twice the traffic, and buses pay double'] },
  { k: 'gnome', lv: 56, name: 'Garden gnome', d: ['Stand still and hold Pose. Council walks right past', 'People stop for a photo and leave you their lunch'] },
];
// The statue council is putting up at South Bank, and the level each bit of it turns up
export const STATUE = [[45, 'Council wants to build a statue of you'], [49, 'The feet of your statue are up'], [55, 'Your statue has legs'], [58, 'Your statue is under a tarp'], [60, 'Your statue is finished']], statueAt = lv => STATUE.filter(s => lv >= s[0]).length;
// What crumbs buy. The nest gets bigger where you can see it, and every step does something.
export const NESTS = [
  { name: 'A pile of sticks', d: '' },
  { name: 'Milk crate lounge', cost: 6000, d: 'A free power-up whenever you land there' },
  { name: 'Fairy lights', cost: 15000, d: 'Every power-up lasts half as long again' },
  { name: 'Lookout mast', cost: 30000, d: 'Golden chips and junk within 1 km show on your little map' },
  { name: 'Esky', cost: 55000, d: 'A quarter more crumbs go into your pantry' },
  { name: 'Spare room', cost: 90000, d: 'Two ibises move in: combos last longer' },
  { name: 'Skate ramp', cost: 140000, d: 'Land there, then fly nearly twice as fast for a minute' },
  { name: 'The Bin Mahal', cost: 220000, d: 'Power-ups in the shop are half price. Also, a gold dome' },
];
export const feastCost = n => 2000 + 400 * n, TAKEAWAY = 2500;
// Your flock. at: how many feasts it takes before this bird joins. Every kind has its own job.
export const FLOCK = [
  { name: 'Crackers', k: 'cockatoo', at: 1 }, { name: 'Swoop', k: 'magpie', at: 3 }, { name: 'Zippy', k: 'lorikeet', at: 6 }, { name: 'Scoop', k: 'pelican', at: 10 }, { name: 'Chuckles', k: 'kookaburra', at: 15 }, { name: 'Express', k: 'pigeon', at: 21 },
  { name: 'Biscuit', k: 'cockatoo', at: 28 }, { name: 'Zoomer', k: 'lorikeet', at: 36 }, { name: 'Bucket', k: 'pelican', at: 45 }, { name: 'Pecka', k: 'magpie', at: 56 }, { name: 'Cackles', k: 'kookaburra', at: 68 },
  { name: 'Stilts', k: 'ibis', nest: 5 }, { name: 'Sticks', k: 'ibis', nest: 5 }, { name: 'Doug', k: 'ibis', talent: 'flock' }, { name: 'Tippy', k: 'ibis', talent: 'flock' },
];
export const JOBS = {
  cockatoo: { what: 'cockatoo', job: 'Opens a bin near you every so often and brings you crumbs', more: 'Two open bins twice as often' },
  magpie: { what: 'magpie', job: 'Swoops Bazza, so he drops the blower for a few seconds', more: 'Two keep him busy most of the time' },
  lorikeet: { what: 'lorikeet', job: 'Leads the way, and you fly faster behind it', more: 'Two make you faster still' },
  pelican: { what: 'pelican', job: 'Picks up the scraps you leave behind, for your pantry', more: 'Two clear a street in no time' },
  kookaburra: { what: 'kookaburra', job: 'Laughs and points when there is treasure nearby', more: 'Two spot twice as often' },
  pigeon: { what: 'pigeon', job: 'Brings you a power-up every couple of minutes', more: '' },
  ibis: { what: 'ibis', job: 'Eats beside you, so your combos last longer', more: 'More ibises, longer combos' },
};
// the ones the locals give you
export const HATINFO = {
  cap: ['Servo cap', '10% more crumbs'], snorkel: ['Snorkel', 'Swim as fast as you run'], helmet: ['Magpie helmet', 'Dive bombs tip every bin close by'],
  bucket: ['Bucket hat', 'The Ruckus bar fills half as fast'], cone: ['Witch\'s hat', 'The leaf blower barely moves you'], crown: ['Bottle-top crown', '25% more crumbs'],
  fringe: ['Emo fringe', 'Stand still and sulk, and the Ruckus bar drops fast'],
};

// Everyone who has a job for you. x is metres east and z metres south of the game's centre; spots are nudged to clear ground.
export const LOCALS = [
  { k: 'gran', name: 'Gran', what: 'a senior ibis', where: 'South Bank', x: -116, z: 436, s: 1.5 },
  { k: 'pelican', name: 'Kev', what: 'a pelican', where: 'South Bank ferry terminal', x: 60, z: 640, s: 1.6 },
  { k: 'turkey', name: 'Shazza', what: 'a brush turkey', where: 'Roma Street Parkland', x: -540, z: -1180, s: 1.6 },
  { k: 'magpie', name: 'Maggie', what: 'a magpie', where: 'Victoria Park', x: -120, z: -2120, s: 1.7 },
  { k: 'possum', name: 'Trev', what: 'a possum', where: 'New Farm Park', x: 2650, z: -420, s: 1.7 },
  { k: 'cockatoo', name: 'Prof', what: 'a cockatoo', where: 'UQ, St Lucia', x: -1050, z: 2690, s: 1.7 },
  { k: 'curlew', name: 'Curly', what: 'a bush stone-curlew', where: 'Kalinga Park', x: 2953, z: -7272, s: 1.5 },
  { k: 'miner', name: 'Nev', what: 'a noisy miner', where: 'Nundah Village', x: 3560, z: -7960, s: 2 },
  { k: 'pigeon', name: 'Noelene', what: 'a pigeon', where: 'Chermside', x: 1000, z: -9960, s: 2 },
  { k: 'kookaburra', name: 'Duke', what: 'a kookaburra', where: '7th Brigade Park', x: 1511, z: -10410, s: 1.8 },
  { k: 'crow', name: 'Raven', what: 'an emo crow', where: 'Hungry Beak\'s, Queen Street Mall', x: 136, z: -427, s: 1.9 },
];
export const VOTES = 8;
// t: what counts. n: how many. at: places to go to, in any order. hat, pt: extra rewards.
export const QUESTS = [
  { id: 'first', who: 'gran', name: 'Gran\'s test', t: 'bin', n: 3, xp: 400, hat: 'cap', todo: 'Tip 3 bins',
    ask: 'Look at you, all beak! Now listen, love, council wants to put locks on the bins, and the only one who can stop them is the Lord Mayor of Bins, and there hasn\'t been one since your grandad. Get 8 of the 10 locals on your side and it\'s yours. Tip me 3 bins first, so I know you can.',
    done: 'Lovely mess. That\'s my vote, and here\'s your grandad\'s cap. The other nine are marked on your map.' },
  { id: 'ferry', who: 'pelican', name: 'No ticket', t: 'ride', n: 1, xp: 600, hat: 'snorkel', todo: 'Land on a CityCat', ask: 'Vote for a bird who can\'t handle the river? Pull the other one. Land on a moving CityCat and we\'ll talk.', done: 'Didn\'t spill a single coffee. Yeah, all right, you\'ll do. Have this snorkel, it won\'t go over the bill.' },
  { id: 'mound', who: 'turkey', name: 'The mound', t: 'fetch', item: 'doona', n: 1, xp: 900, todo: 'Fetch the doona from Paddington', from: { x: -2360, z: -1500 }, ask: 'I\'m building a mound and it\'s going to be the best one in Queensland but it needs a doona, and there\'s one in Paddington, just sitting on the footpath for kerbside collection! Can you go? Can you go now, before it rains?', done: 'Ooh, it\'s a feather one! Don\'t tell the ducks. Right, yep, voting for you, bye, I have to get this in the mound.' },
  { id: 'swoop', who: 'magpie', name: 'Swooping lessons', t: 'dive', n: 4, xp: 800, hat: 'helmet', todo: 'Dive-bomb 4 bins', ask: 'You flap like a plastic bag. Get up high, hold Dive, and hit a bin at full speed. Do that 4 times and I might respect you.', done: 'Not bad for a bird with a drinking straw on its face. Have a helmet, and have my vote.' },
  { id: 'picnic', who: 'possum', name: 'Shared lunch', t: 'pinch', n: 6, xp: 700, hat: 'bucket', todo: 'Pinch 6 lunches', ask: 'I only work nights, mate. By then the picnics have packed up and I get crusts. Pinch 6 lunches for the day shift and I\'ll vote however you like.', done: 'Is that brie? Mate. I\'d have voted for you for a crust. Here, have a hat, some tourist left it up a tree.' },
  { id: 'trip', who: 'cockatoo', name: 'Field trip', t: 'goto', at: ['goma', 'museum', 'mill'], n: 3, xp: 1000, todo: 'Visit the art gallery, the museum and the Old Windmill', ask: 'One cannot have a mayor without culture. Kindly visit the Gallery of Modern Art, the Queensland Museum and the Old Windmill, in any order you like, and report back on which had the best bins. There will be questions.', done: 'The museum is the correct answer. I shall be voting for you, and I\'d like it noted that I was the first academic to do so.' },
  { id: 'scream', who: 'curlew', name: 'The scream', t: 'scare', n: 8, xp: 900, hat: 'cone', todo: 'Honk 8 people out of their lunch', ask: 'People say I scream at night. I\'m just saying hello! Go and say hello the way I do. Honk until 8 people drop their food.', done: 'THEY RAN! They love us! I\'m voting for you, I\'d vote twice if they let me! Here, I found this hat standing in the road.' },
  { id: 'address', who: 'miner', name: 'A fixed address', t: 'home', n: 1, xp: 900, todo: 'Land on any roof and make it home', ask: 'Oi. Oi! Can\'t vote for someone with no fixed address. Pick a house, any house. Land on the roof, pause, and choose Make this home. Then come and tell me about it.', done: 'Oi! I saw it! Good gutters! You can have my vote, and I\'ll be round at five every morning to see how you\'re settling in!' },
  { id: 'court', who: 'pigeon', name: 'The food court diet', t: 'combo', n: 8, xp: 900, todo: 'Reach a ×8 combo', ask: 'Chips, sushi, chips, pie. That\'s how you do a food court, darl. Mix it up and get your combo to 8, then come and see me.', done: 'A lamington straight after a prawn head! I\'d never have had the nerve. I\'ve told all the girls to vote for you, darl.' },
  { id: 'gold', who: 'kookaburra', name: 'The last laugh', t: 'gold', n: 5, xp: 1200, todo: 'Have 5 golden chips', ask: 'Want to hear a joke? A bin chicken walks past a golden chip. Ha! Show me 5 of them. They\'re all on rooftops.', done: 'Five! Ha! Well, that\'s my joke ruined. Ha ha! Go on, put me down for a vote. Ha!' },
  { id: 'mayor', who: 'gran', name: 'Lord Mayor of Bins', t: 'goto', at: ['clock'], n: 1, xp: 3000, hat: 'crown', pt: 1, votes: VOTES, todo: 'Land on top of the City Hall clock', ask: 'You did it, love. Eight votes! There\'s only one place for the ceremony. Fly to the very top of the City Hall clock tower, so all of Brisbane can see you. Then come home to your Gran.', done: 'Look at you. Lord Mayor of Bins. The locks are cancelled, the lids are open, and your grandad would be so proud. He\'s in the bin behind you.' },
];
// Small jobs that never run out, from anyone who has already voted for you.
export function oddJob(who, near, unfound, others) {
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], L = [], x = (id, o) => L.push({ id: 'job', odd: true, who: who.k, name: 'Odd job', ...o });
  x('b', { t: 'bin', n: 5, xp: 350, todo: 'Tip 5 bins', ask: 'Bins are looking a bit upright around here. Tip 5 of them for me?', done: 'Much better. Very modern.' });
  x('p', { t: 'pinch', n: 4, xp: 350, todo: 'Pinch 4 lunches', ask: 'I\'m peckish. Pinch 4 lunches, and leave me the crusts.', done: 'Crusts! You remembered.' });
  x('d', { t: 'dive', n: 2, xp: 350, todo: 'Dive-bomb 2 bins', ask: 'My cousin says nobody dive-bombs any more. Do 2, so I can win the argument.', done: 'I heard that from here. Cousin owes me a chip.' });
  x('b2', { t: 'bin', n: 5, xp: 350, todo: 'Tip 5 bins', ask: 'Storm\'s coming, I can smell it. It\'ll tip the bins anyway, so tip 5 now and blame the weather.', done: 'Terrible storm, that. Shocking.' });
  x('p2', { t: 'pinch', n: 4, xp: 350, todo: 'Pinch 4 lunches', ask: 'Pinch 4 lunches for me. If anyone gives you a "potato cake", put it back. It\'s a scallop.', done: 'Scallops! Lovely. We\'ll say no more about it.' });
  x('d2', { t: 'dive', n: 2, xp: 350, todo: 'Dive-bomb 2 bins', ask: 'New people keep moving in from down south. Dive-bomb 2 bins, so they know what they\'ve signed up for.', done: 'One of them\'s already looking at houses in Hobart.' });
  if (who.k === 'crow') { L.length = 0; const e = (t, n, todo, ask, done) => x('e', { t, n, xp: 400, todo, ask, done }); e('scare', 5, 'Honk 5 people out of their lunch', 'Some lady said it\'s just a phase. Go and honk at 5 people for me. Doesn\'t matter which ones.', 'Thanks. I nearly smiled. Don\'t tell the others.'); e('goto', 1, 'See if Raven\'s mate is at City Hall', 'My mate said they\'d meet me here at four. That was in 2007. Could they be at City Hall? Can you look?', 'Not there? Figures. I\'ll give it another hour.'); L[1].at = ['hall']; e('pinch', 4, 'Pinch 4 lunches', 'I\'ve got $1.20 and a bus ticket. Pinch 4 lunches and we\'ll split them under the sign.', 'Chips. The only ones who get me.'); e('bin', 5, 'Tip 5 bins', 'I wrote a song. It\'s called "Lid". It needs the sound of 5 bins going over.', 'That\'s it. That\'s the chorus.'); }
  if (unfound) x('v', { t: 'goto', at: [unfound.k], n: 1, xp: 450, todo: 'Find the place on your map', ask: 'I left something on a roof once and can\'t remember which suburb. Have a look at the place I\'ve marked, would you?', done: 'Not there? Never mind. Nice spot, though.' });
  if (others.length) { const o = pick(others); x('m', { t: 'post', item: 'parcel', to: o.k, n: 1, xp: 300 + Math.round(o.d / 40) * 5, todo: `Take the parcel to ${o.name}, ${o.where}`, ask: `Take this parcel to ${o.name} at ${o.where}? Don't shake it. Don't sniff it either.`, done: 'For me? It\'s a smaller parcel! You shouldn\'t have.' }); }
  return pick(L);
}

// ---------- turf ----------
// Who runs which suburb. hq is where each gang is strongest; v, wind, hp, n and r shape how its birds fight.
export const GANGS = {
  magpie: { name: 'The Swoop Squad', boss: 'Big Maggie', hq: 'Chermside', css: '#4b5680', v: 17, wind: .62, hp: 2, n: 0, talk: 'You lost, stork? Everything under a gum tree is ours, and we have a lot of gum trees.' },
  pelican: { name: 'The Big Bills', boss: 'Bill Senior', hq: 'Hamilton', css: '#f08a9c', v: 12, wind: .95, hp: 3, n: -1, talk: 'We run this river, sunshine. You can hand over the prawns or you can wear them.' },
  cockatoo: { name: 'The Screechers', boss: 'Cracker Jack', hq: 'Toowong', css: '#f4efe2', v: 14.5, wind: .72, hp: 2, n: 0, talk: 'We opened every bin on this street before you woke up. Then we ate the lids.' },
  lorikeet: { name: 'The Rainbow Racket', boss: 'Loretta', hq: 'Coorparoo', css: '#46b552', v: 16, wind: .7, hp: 1.4, n: 1, talk: 'There are nine hundred of us in that tree and we have all had nectar. Walk away.' },
  pigeon: { name: 'The Mall Rats', boss: 'Sir Coo', hq: 'Fortitude Valley', css: '#8fa3d0', v: 13, wind: .8, hp: 1, n: 2, talk: 'Coo are you, then? This footpath has been in my family for six months.' },
  kookaburra: { name: 'The Last Laugh', boss: 'Chortles', hq: 'Everton Park', css: '#3fa8c8', v: 15, wind: .85, hp: 2, n: 0, talk: 'Ha! Ha ha! A bin chicken! No, stay, this is the best thing to happen all week.' },
};
const hashOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003; return h / 100003; };
// c: suburb name -> [x, z, size]. Returns name -> { g: gang or null, t: strength 1 to 5 }
export function startTurf(c) { const o = {}, H = Object.entries(GANGS).filter(([, g]) => c[g.hq]); for (const n in c) { let b = null, bd = 1e9; for (const [k, g] of H) { const d = Math.hypot(c[g.hq][0] - c[n][0], c[g.hq][1] - c[n][1]); if (d < bd) { bd = d; b = k; } } const hq = GANGS[b].hq === n; o[n] = n !== 'South Brisbane' && (hq || hashOf(n) > .36) ? { g: b, t: hq ? 5 : Math.max(1, 4 - Math.floor(bd / 900)) } : { g: null, t: 0 }; } return o; }
// What you learn from each boss the first time you beat them. It gets better the more you use it: up is how many uses to levels 2 and 3.
export const FMOVES = {
  magpie: { name: 'Peck back', how: 'Peck a boss you just flattened', up: [12, 40], d: ['The first peck hits much harder', 'It hits harder still', 'Hits twice as hard as at first'] },
  pelican: { name: 'Belly flop', how: 'Dive on anyone', up: [10, 30], d: ['Your dives hit a quarter harder', 'They hit harder again', 'Bosses never see them coming'] },
  cockatoo: { name: 'Lid toss', how: 'Peck when nobody is close', up: [15, 50], d: ['Throws a bin lid. Ready every 6 seconds', 'Ready every 4½ seconds', 'Ready every 3 seconds'] },
  lorikeet: { name: 'Flock rush', how: 'Honk', up: [10, 30], d: ['3 of your flock pile in when you honk', '6 of them pile in', 'The whole flock piles in'] },
  pigeon: { name: 'Not me', how: 'Dodge at the last moment', up: [8, 25], d: ['Leaves a fake you for them to hit', 'Ready every 10 seconds', 'Ready every 6 seconds'] },
  kookaburra: { name: 'Last laugh', how: 'Lose your last feather', up: [3, 8], d: ['Once a fight, back up with 1 feather', 'Once a fight, back up with 2 feathers', 'Once a fight, back up with 3 feathers'] },
};
export const FRANKS = ['Scrappy', 'Cheeky', 'Rowdy', 'Feral', 'Bin drop!'], GRADES = ['', 'D', 'C', 'B', 'A', 'S'];
// Lids are to bin chickens what belts are to karate. Grades and practice both count.
export const LIDS = [{ name: 'No lid yet', at: 0, css: '#a89a86', d: '' }, { name: 'Green lid', at: 4, css: '#7fc24a', d: 'You look the part' }, { name: 'Yellow lid', at: 10, css: '#ffc21a', d: 'One more feather of health in fights' }, { name: 'Red lid', at: 18, css: '#d0312b', d: 'Bin drop starts part full and lasts longer' }, { name: 'Black lid', at: 27, css: '#4a4450', d: 'Another feather of health in fights' }, { name: 'Gold lid', at: 38, css: '#ffe08a', d: 'Bin drop hits much harder' }];


// ---------- rare birds and what they carry ----------
export const TIERS = [{ name: 'Tip find', css: '#b8b0a6' }, { name: 'Op shop', css: '#6fcf5a' }, { name: 'Good nick', css: '#5aa8ff' }, { name: 'Flash', css: '#c98aff' }, { name: 'Local legend', css: '#ff9a3c' }];
// Each piece does something no skill, talent, power-up or quest hat does. on: worn on the head or the back. use: a skill on a button, ready again after cd seconds; fight: it works in a fight too.
export const GEAR = {
  hard: { set: 'smoko', on: 'head', t: 1, name: 'Hard hat', d: 'Knocks can\'t topple you, and spill half as much' },
  belt: { set: 'smoko', on: 'back', t: 2, name: 'Tool belt', d: 'Your guards defend as if they were one level higher' },
  terry: { set: 'beach', on: 'head', t: 1, name: 'Terry towelling hat', d: 'Hail can\'t hurt you, and lightning hurls you across town' },
  board: { set: 'beach', on: 'back', t: 2, name: 'Boogie board', d: 'Slide: ride anywhere, even over the river', use: 'Slide', cd: 40 },
  gear: { set: 'footy', on: 'head', t: 1, name: 'Footy headgear', d: 'The first hit on you in a fight doesn\'t count' },
  scarf: { set: 'footy', on: 'back', t: 2, name: 'Footy scarf', d: 'Peck just before a boss hits you to win back a feather' },
  fasc: { set: 'picnic', on: 'head', t: 2, name: 'Race day fascinator', d: 'Every power-up you find brings a second one' },
  rug: { set: 'picnic', on: 'back', t: 3, name: 'Picnic rug', d: 'Picnic: puts out food, or wins back 2 feathers in a fight', use: 'Picnic', cd: 180, fight: 1 },
  visor: { set: 'servo', on: 'head', t: 2, name: 'Servo visor', d: 'Rare birds turn up twice as often' },
  slush: { set: 'servo', on: 'back', t: 3, name: 'Slushie machine', d: 'Freeze: stops people, cars and bosses dead', use: 'Freeze', cd: 120, fight: 1 },
  lid: { set: 'yard', on: 'head', t: 3, name: 'Golden lid', d: 'One bin in eight bursts, with 12 extra scraps to eat' },
  hoist: { set: 'yard', on: 'back', t: 4, name: 'Clothesline', d: 'Spin: flings you up with nearby food, or whacks a boss', use: 'Spin', cd: 60, fight: 1 },
  // only off the giant pelican
  twig: { set: 'tall', on: 'head', t: 4, name: 'Crown of sticks', d: 'Tap Honk at the start of a fight to rain bins on the boss' },
  bucket2: { set: 'tall', on: 'back', t: 4, name: 'Bucket of prawns', d: 'Airlift: a pelican flies you off at speed, or flattens a boss', use: 'Airlift', cd: 150, fight: 1 },
  // only in the big bin under the mall
  shades: { set: 'late', on: 'head', t: 3, name: 'Security sunnies', d: 'You see what a boss is about to do next' },
  box: { set: 'late', on: 'back', t: 4, name: 'Lost property box', d: 'Rummage: a random back piece\'s power, owned or not', use: 'Rummage', cd: 90, fight: 1 },
  // only in locked bins
  beanie: { set: 'sneak', on: 'head', t: 2, name: 'Burglar\'s beanie', d: 'Locked bins within 1 km show on your little map' },
  bag: { set: 'sneak', on: 'back', t: 3, name: 'Swag bag', d: 'A better chance of finding gear in every locked bin' },
};
export const SETS = {
  smoko: { name: 'Smoko', d: 'Your guards never lose a defence level when they hold off a raid' }, beach: { name: 'Beach', d: 'In a storm, the slide is always ready' }, footy: { name: 'Footy', d: 'Your honk is ready twice as fast in a fight' },
  picnic: { name: 'Picnic', d: 'Picnic also gives a power-up, or a third feather in a fight' }, servo: { name: 'Servo', d: 'Freeze lasts longer, and people drop their lunch' }, yard: { name: 'Backyard', d: 'After a Spin, your next bin always bursts with extra scraps' },
  tall: { name: 'Tall Story', d: 'Airlift is ready again twice as soon' },
  late: { name: 'After Hours', d: 'Rummage is ready again twice as soon' },
  sneak: { name: 'Sneaky', d: 'Locks never jam, and picking them makes no noise' },
};
// kind: what it looks like. g: whose speed it fights at. seq: its moves against you at first, then for tougher fights, then the second half of those.
export const RARES = [
  { k: 'frank', name: 'Foreman Frank', what: 'a kookaburra on smoko', kind: 'kookaburra', g: 'kookaburra', set: 'smoko', t: 2, lv: 4, sc: 3, seq: [['laugh2', 'lid'], ['laugh2', 'swoop', 'lid'], ['laugh3', 'lid', 'double']], talk: 'Site\'s closed, mate. Induction was at six. You got steel caps? You haven\'t even got shoes.' },
  { k: 'pete', name: 'Salty Pete', what: 'a pelican on holiday', kind: 'pelican', g: 'pelican', set: 'beach', t: 2, lv: 4, sc: 2.4, seq: [['slam', 'lid'], ['slam', 'gulp', 'lid'], ['slam2', 'line2', 'gulp']], talk: 'I drove two hours to get away from bin chickens. Two hours. With the kids.' },
  { k: 'crumbs', name: 'Captain Crumbs', what: 'a cockatoo in footy season', kind: 'cockatoo', g: 'cockatoo', set: 'footy', t: 3, lv: 8, sc: 3, seq: [['line1', 'lid'], ['line1', 'lid', 'double'], ['line3', 'triple', 'lids']], talk: 'It\'s a game of two halves. You won\'t be here for the second one.' },
  { k: 'gloria', name: 'Lady Gloria', what: 'a lorikeet on race day', kind: 'lorikeet', g: 'lorikeet', set: 'picnic', t: 3, lv: 8, sc: 3.1, seq: [['poop', 'swoop'], ['poop', 'line1', 'double'], ['line3', 'poop', 'triple']], talk: 'I have a marquee, a chilled prawn and a horse in race four. Do not stand near any of them.' },
  { k: 'norm', name: 'Night Shift Norm', what: 'a pigeon who never clocks off', kind: 'pigeon', g: 'pigeon', set: 'servo', t: 4, lv: 13, sc: 3.3, seq: [['lid', 'poop'], ['lid', 'poop', 'double'], ['lids', 'laugh3', 'poop', 'triple']], talk: 'Pump four? No? Then what are you doing in my servo at this hour with that face.' },
  { k: 'des', name: 'Dumpster Des', what: 'the oldest bin chicken there is', kind: 'ibis', g: 'magpie', set: 'yard', t: 5, lv: 18, sc: 2.7, seq: [['slam', 'swoop'], ['slam', 'double', 'lid', 'feint'], ['slam2', 'triple', 'laugh4', 'lids']], talk: 'I was eating out of bins when they were still made of metal. Sit down, chick, before you hurt yourself.' },
];
// what's in a bin that had no gear: worth a laugh and a few crumbs
export const TAT = ['half a thong', 'one maroon footy sock', 'a go card with 12 cents on it', 'a stubby holder from someone\'s 21st', 'a melted ice block, still in its tube', 'a snag in bread, minus the snag', 'an Ekka showbag with only the bag left', 'a strawberry sundae stick from the Ekka', 'a soggy pineapple', 'a flyer for a train tunnel that opens soon', 'a magpie helmet made of cable ties', 'a parking fine from New Farm', 'a toll notice for a tunnel you\'ve never used', 'a four-minute shower timer from the drought', 'a CityCat timetable from 2004', 'half an esky lid', 'a mango box with no mangoes', 'an exam paper with a jacaranda flower stuck to it', 'a school port with one strap', 'a tuckshop bag with 20 cents in it', 'a cold potato scallop', 'a thong held together with a bread tag', 'an Expo 88 badge with no pin', 'a cane toad ornament in a little hat', 'half a mozzie coil', 'a footy ticket from the year we lost', 'a wet towel from Streets Beach', 'a beanie from the one cold day', 'an umbrella the last storm turned inside out', 'a pie wrapper from the Gabba', 'a brown river water sample', 'a wheelie bin number from a street you can\'t read'];

// the world boss: lands on top of the Story Bridge on the hour and the half hour
export const TALL = { k: 'tall', name: 'Tall Story', what: 'a pelican the size of a bus', kind: 'pelican', g: 'pelican', t: 5, sc: 6.4, big: 1, seq: [['slam', 'swoop', 'gulp'], ['slam2', 'poop', 'line1', 'gulp'], ['slam2', 'line3', 'gulp', 'triple', 'poop']], talk: 'Mind where you land, little one. I sat on the last bird and never noticed till Tuesday.' };
