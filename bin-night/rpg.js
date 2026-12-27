// The long game: crumbs make levels, levels make skills, and the locals hand out jobs, votes and hats.
export const MAXLV = 15;
export const needFor = lv => Math.round(300 * (lv - 1) ** 1.35 / 50) * 50 + (lv > 1 ? 200 : 0); // crumbs to go from lv-1 to lv
const SUM = [0, 0]; for (let i = 2; i <= MAXLV; i++) SUM[i] = SUM[i - 1] + needFor(i);
export const levelOf = xp => { let l = 1; while (l < MAXLV && xp >= SUM[l + 1]) l++; return { lv: l, f: l === MAXLV ? 1 : (xp - SUM[l]) / (SUM[l + 1] - SUM[l]), have: Math.round(xp - SUM[l]), need: l === MAXLV ? 0 : SUM[l + 1] - SUM[l] }; };
export const TITLES = [[1, 'Fledgling'], [3, 'Tip turkey'], [5, 'Certified bin chicken'], [7, 'Picnic pirate'], [9, 'Wheelie bin sommelier'], [11, 'Food court legend'], [13, 'Alderbird']];
export const titleOf = (lv, mayor) => mayor ? 'Lord Mayor of Bins' : [...TITLES].reverse().find(t => lv >= t[0])[1];

export const SKILLS = [
  { k: 'wing', name: 'Strong wings', d: ['Fly 12% faster', 'Fly 24% faster', 'Fly 36% faster'] },
  { k: 'beak', name: 'Hard beak', d: ['Bins tip in 2 pecks', 'Bins tip in 1 peck', '1 peck, and more falls out'] },
  { k: 'lungs', name: 'Big lungs', d: ['Honk reaches 12 metres', 'Honk reaches 16 metres', 'Honk reaches 22 metres'] },
  { k: 'gut', name: 'Iron gut', d: ['Combos last a third longer', 'Combos last twice as long', 'Combos go up to ×16'] },
  { k: 'eyes', name: 'Sharp eyes', d: ['Power-ups last longer', 'See chips from further away', 'Both of those, a lot more'] },
];
export const HATINFO = {
  cap: ['Servo cap', '10% more crumbs'], snorkel: ['Snorkel', 'Swim as fast as you run'], helmet: ['Magpie helmet', 'Dive bombs tip every bin close by'],
  bucket: ['Bucket hat', 'Ruckus builds half as fast'], cone: ['Witch\'s hat', 'The leaf blower barely moves you'], crown: ['Bottle-top crown', '25% more crumbs'],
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
];
export const VOTES = 8;
// t: what counts. n: how many. at: places to go to, in any order. hat, pt: extra rewards.
export const QUESTS = [
  { id: 'first', who: 'gran', name: 'Gran\'s test', t: 'bin', n: 3, xp: 400, hat: 'cap', todo: 'Tip 3 bins',
    ask: 'Look at you, all beak! Council wants to put locks on the bins. Locks, love. Only the Lord Mayor of Bins can stop it, and the job is open. Get 8 of the 10 locals on your side and it\'s yours. First, tip 3 bins so I know you can.',
    done: 'Lovely mess. That\'s my vote, and here\'s your grandad\'s cap. The other nine are marked on your map.' },
  { id: 'ferry', who: 'pelican', name: 'No ticket', t: 'ride', n: 1, xp: 600, hat: 'snorkel', todo: 'Land on a CityCat', ask: 'Vote for a bird who can\'t handle the river? Pull the other one. Land on a moving CityCat and we\'ll talk.', done: 'Didn\'t even spill the coffees. You\'ve got my vote. Take the snorkel, I\'ve got a built-in one.' },
  { id: 'mound', who: 'turkey', name: 'The mound', t: 'fetch', item: 'doona', n: 1, xp: 900, todo: 'Fetch the doona from Paddington', from: { x: -2360, z: -1500 }, ask: 'I\'m building a mound. Best mound in Queensland. It needs a doona. Someone in Paddington has put one out for kerbside collection. Bring it here and I\'m yours.', done: 'Oh, that\'s the good stuff. Duck down! Don\'t tell the ducks. You\'ve got my vote.' },
  { id: 'swoop', who: 'magpie', name: 'Swooping lessons', t: 'dive', n: 4, xp: 800, hat: 'helmet', todo: 'Dive-bomb 4 bins', ask: 'You flap like a plastic bag. Get up high, hold Dive, and hit a bin at full speed. Do that 4 times and I might respect you.', done: 'Not bad for a bird with a drinking straw on its face. Have a helmet, and have my vote.' },
  { id: 'picnic', who: 'possum', name: 'Shared lunch', t: 'pinch', n: 6, xp: 700, hat: 'bucket', todo: 'Pinch 6 lunches', ask: 'I only work nights, mate. By then the picnics have packed up and I get crusts. Pinch 6 lunches for the day shift and I\'ll vote however you like.', done: 'Is that brie? Beautiful. You\'ve got my vote. This hat fell off a tourist.' },
  { id: 'trip', who: 'cockatoo', name: 'Field trip', t: 'goto', at: ['goma', 'museum', 'mill'], n: 3, xp: 1000, todo: 'Visit the art gallery, the museum and the Old Windmill', ask: 'A mayor should have culture! Visit the Gallery of Modern Art, the Queensland Museum and the Old Windmill. Then come back and tell me which one had the best bins.', done: 'The museum? Correct. You pass, with honours. Consider my vote cast.' },
  { id: 'scream', who: 'curlew', name: 'The scream', t: 'scare', n: 8, xp: 900, hat: 'cone', todo: 'Honk 8 people out of their lunch', ask: 'People say I scream at night. I\'m just saying hello! Go and say hello the way I do. Honk until 8 people drop their food.', done: 'They ran! They love us. You have my vote, and this hat I found standing in the road.' },
  { id: 'address', who: 'miner', name: 'A fixed address', t: 'home', n: 1, xp: 900, todo: 'Land on any roof and make it home', ask: 'Oi. Oi! Can\'t vote for someone with no fixed address. Pick a house, any house. Land on the roof, pause, and choose Make this home. Then come and tell me about it.', done: 'Good roof. Nice gutters. I\'ll be round to yell at you. You\'ve got my vote.' },
  { id: 'court', who: 'pigeon', name: 'The food court diet', t: 'combo', n: 8, xp: 900, todo: 'Reach a ×8 combo', ask: 'Chips, sushi, chips, pie. That\'s how you do a food court, darl. Mix it up and get your combo to 8, then come and see me.', done: 'You\'re a natural. A bit of everything, in the wrong order. You\'ve got my vote.' },
  { id: 'gold', who: 'kookaburra', name: 'The last laugh', t: 'gold', n: 5, xp: 1200, todo: 'Have 5 golden chips', ask: 'Want to hear a joke? A bin chicken walks past a golden chip. Ha! Show me 5 of them. They\'re all on rooftops.', done: 'Five! Now who\'s laughing? Still me. It\'s all I do. You\'ve got my vote.' },
  { id: 'mayor', who: 'gran', name: 'Lord Mayor of Bins', t: 'goto', at: ['clock'], n: 1, xp: 3000, hat: 'crown', pt: 1, votes: VOTES, todo: 'Land on top of the City Hall clock', ask: 'You did it, love. Eight votes! There\'s only one place for the ceremony. Fly to the very top of the City Hall clock tower, so all of Brisbane can see you. Then come home to your Gran.', done: 'Look at you. Lord Mayor of Bins. The locks are cancelled, the lids are open, and your grandad would be so proud. He\'s in the bin behind you.' },
];
// Small jobs that never run out, from anyone who has already voted for you.
export function oddJob(who, near, unfound, others) {
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], L = [], x = (id, o) => L.push({ id: 'job', odd: true, who: who.k, name: 'Odd job', ...o });
  x('b', { t: 'bin', n: 5, xp: 350, todo: 'Tip 5 bins', ask: 'Bins are looking a bit upright around here. Tip 5 of them for me?', done: 'Much better. Very modern.' });
  x('p', { t: 'pinch', n: 4, xp: 350, todo: 'Pinch 4 lunches', ask: 'I\'m peckish. Pinch 4 lunches, and leave me the crusts.', done: 'Crusts! You remembered.' });
  x('d', { t: 'dive', n: 2, xp: 350, todo: 'Dive-bomb 2 bins', ask: 'My cousin says nobody dive-bombs any more. Do 2, so I can win the argument.', done: 'I heard that from here. Cousin owes me a chip.' });
  if (unfound) x('v', { t: 'goto', at: [unfound.k], n: 1, xp: 450, todo: 'Find the place on your map', ask: 'I left something on a roof once and can\'t remember which suburb. Have a look at the place I\'ve marked, would you?', done: 'Not there? Never mind. Nice spot, though.' });
  if (others.length) { const o = pick(others); x('m', { t: 'post', item: 'parcel', to: o.k, n: 1, xp: 300 + Math.round(o.d / 40) * 5, todo: `Take the parcel to ${o.name}, ${o.where}`, ask: `Take this parcel to ${o.name} at ${o.where}? Don't shake it. Don't sniff it either.`, done: 'For me? It\'s a smaller parcel! You shouldn\'t have.' }); }
  return pick(L);
}
