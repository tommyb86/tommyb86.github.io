// How to play: short pages, one subject each, in the order you'll need them. Every number comes from the game's own values (v), so it can't go stale.
// Each page: k, name, icon on the list, picture (its row in guide.jpg), lv when it opens later, and L: [icon, line]
const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : String(a[0]), n0 = n => n.toLocaleString('en-AU'), Q = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const guide = v => [
  { k: 'move', name: 'Getting around', ic: '#flap', L: [
    ['#flap', v.touch ? 'Hold Flap to fly, and let go to glide. The higher you are, the faster you soar.' : 'Hold space to fly, and let go to glide. The higher you are, the faster you soar.'],
    ['#stick', v.touch ? 'Push the stick to walk and steer. Drag on the right to look around.' : 'WASD to walk and steer. Drag with the mouse to look around.'],
    ['#drop', `${v.touch ? 'Hold Dive' : 'Hold E in the air'} to drop fast. Land on a bin that way and over it goes.`],
    ['spot', `Tap a place you've found on the map, then "Go there now", and you're there.`]] },
  { k: 'eat', name: 'Eating', ic: '#peck', L: [
    ['#peck', `Peck a bin ${v.pecks > 1 ? v.pecks + ' times' : 'once'} to tip it, then walk over whatever falls out.`],
    ['#honk', 'Honk near people and they drop their lunch. Get close and you can pinch it straight out of their hands.'],
    ['#x', `Eat something different each time and your combo climbs, up to ×${v.combo}. The same thing twice and it won't.`],
    ['#crumb', 'Every crumb raises your level and goes in your pantry, so spending never sets you back.']] },
  { k: 'level', name: 'Levels and styles', ic: 'boss', L: [
    ['boss', 'Every level brings a new move or makes one better. Tap your level at the top, then Moves, to see them all.'],
    ['#plus', `Every level gives you a point too. Spend it in one of three trees: ${v.trees[0]}, ${v.trees[1]} or ${v.trees[2]}.`],
    ['boss', `A move takes ${v.full} points, and the last one changes how it works. A point also brings a move early.`],
    ['#plus', `Put ${v.gate} points in one tree and the big one at the bottom opens. It gets its own button.`],
    ['#respawn', 'Nothing is for keeps. Swap to another bird at your nest, and each one remembers its points.'],
    ['#peck', `From level ${v.tricks} the Peck button learns new tricks. It always says what it's about to do.`, null, v.tricks],
    ['aim', `At levels ${list(v.trials)} there's a trial to pass before you can go on.`],
    ['#crumb', `Level ${v.max} is the top. Losing crumbs never costs you a level.`]] },
  { k: 'jobs', name: 'Locals and votes', ic: 'talk', L: [
    ['talk', `Gran at South Bank goes first. After her, ${v.voters} more locals have a job for you.`, '!'],
    ['#plus', `Every job is a vote. Get ${v.votes} and you can be Lord Mayor of Bins.`],
    ['#hat', 'Some jobs pay in hats, and every hat does something.'],
    ['talk', 'After that, they always have an odd job going.']] },
  { k: 'bazza', name: 'Bazza and the council', ic: 'warn', L: [
    ['warn', 'Tipping and pinching fill the Ruckus bar. When it\'s full, Bazza comes with his leaf blower.'],
    ['#flap', `Get ${v.away} metres away or ${v.up} metres up and he gives up. Don't get blown over and you're paid for it.`],
    ['warn', `From level ${v.cn[0]}, hang around and his mate Shane comes too.`, null, v.cn[0]],
    ['warn', `From level ${v.cn[1]}, they send the net ute, and it reaches you in the air. When it fires, change direction.`, null, v.cn[1]]] },
  { k: 'turf', name: 'Turf and guards', ic: 'mine', L: [
    ['mine', `Tip ${v.claim} bins in a suburb nobody owns, then tap Claim. Every ten minutes is payday, and the tougher a suburb was to win, the more it pays.`],
    ['flag', 'A gang\'s suburb has a flag. Land beside it and beat their boss to take it.'],
    ['#guard', `Stand at your own flag to hire guards, up to ${v.guards}. They hold off raids without you.`],
    ['#plaster', 'A big raid leaves them hurt, and they fight at about half strength. One feed at the flag fixes the lot.'],
    ['mine', `Too big a raid, and they hold on for ${v.raid} minutes while you get there. They wear the boss down, but you have to win it.`, '!']] },
  { k: 'fight', name: 'Fights', ic: 'flag', L: [
    ['#peck', 'Green means now. Peck just before a hit lands and you knock them silly. Then peck, peck, peck.'],
    ['#flap', 'Flap when Flap goes green, to hop over whatever\'s coming along the ground.'],
    ['#honk', 'Good moves fill the bar around Honk. When it\'s full, tap it for a Bin drop.'],
    ['#feather', 'The feathers at the bottom left are your health. Lose the lot and you\'re plucked.'],
    ['aim', `Striped tape marks the edge. Want out? Push on it for ${v.flee} seconds.`]] },
  { k: 'rare', name: 'Rare birds and gear', ic: 'rare', lv: v.rare, L: [
    ['rare', `Six odd birds turn up around town, one at a time, for ${v.rareMin} minutes. Follow the silver wings.`.replace('Six', v.rares)],
    ['#hat', 'Beat one and it might drop gear: something for your head, or something for your back.'],
    ['#plus', 'Wear two that match and you get a bonus as well.'],
    ['#use', 'Some gear gives you a Use button. It needs a rest after each go.']] },
  { k: 'lock', name: 'Locked bins', ic: 'lock', lv: v.lock, L: [
    ['lock', 'See a glint? Land beside it and tap Pick. There\'s gear in there, or something somebody chucked out in 1998.'],
    ['#stick', `Turn ${v.touch ? 'the stick' : 'with A and D'} until your beak goes green, then ${v.touch ? 'tap Click' : 'press E'}. Three clicks opens it.`],
    ['warn', `Slip ${v.slips} times and it jams for a bit. Every slip makes a ruckus.`],
    ['#plus', `Open more and you can pick harder ones. They lock again after ${v.relock} hours.`]] },
  { k: 'big', name: 'The big two', ic: 'door', lv: v.tall, L: [
    ['boss', `From level ${v.tall}, a pelican the size of a bus lands on the Story Bridge, on the hour and the half hour. It stays ${v.stay} minutes.`, null, v.tall],
    ['door', `From level ${v.dun}, look for purple light in Queen Street Mall. It's a bin dungeon: three fights, then a very big bin.`, null, v.dun],
    ['#feather', 'Lose down there and you try again from the last shutter, with a feather more.'],
    ['#use', 'Both have gear you can\'t get anywhere else.']] },
  { k: 'ride', name: 'Trains and other lifts', ic: '#train', L: [
    ['#train', 'Trains stop at the real stations. Land on the roof and you\'re riding. Nobody checks your go card.'],
    ['#boat', 'CityCats too. Stand on top and see the river, slowly.'],
    ['warm', `From level ${v.warm} you can learn Hot air, and shoot up any orange column you touch.`, undefined, v.warm]] },
  { k: 'ouch', name: 'Things that hurt', ic: '#plaster', L: [
    ['#train', 'Cars, buses and trains knock the crumbs out of you. A horn means move.'],
    ['#wing', 'Magpies swoop near their trees. Honk, or keep moving.'],
    ['#hail', 'When a storm builds, get under a tree, a bridge or an umbrella before the hail. Locals can smell it coming.'],
    ['#crumb', 'You only drop what\'s in your pantry, and you can eat some of it back.']] },
  { k: 'find', name: 'Things to find', ic: 'chip', L: [
    ['spot', `${v.places} real places. The ? points to the nearest one you haven't found.`, '?'],
    ['chip', `${v.chips} golden chips, all on rooftops.`],
    ['junk', `${v.junk} bits of junk. Carry them home to your nest.`],
    ['ghost', `${v.old} ghosts of old Brisbane. Raven, outside Hungry Beak's, knows where they went.`],
    ['run', `${v.runs} arcade runs, with medals.`]] },
  { k: 'home', name: 'Home, nest and flock', ic: 'home', L: [
    ['home', 'Land on any roof, pause, and tap "Make this home". It stays on your own phone.'.replace('phone', v.touch ? 'phone' : 'computer')],
    ['nest', 'Tap your level, then Shop, to spend crumbs. The nest gets bigger, and every step does something.'],
    ['#wing', `Throw a feast at a place you've found (${n0(v.feast)} crumbs or so) and a bird may join your flock. Each has its own job.`],
    ['#beak', '"Respawn" on the pause screen takes you to Hungry Beak\'s. It takes everyone there eventually.']] },
  { k: 'map', name: 'What\'s on the map', ic: 'aim', key: 1, L: [] },
];
