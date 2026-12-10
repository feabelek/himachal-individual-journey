export const IMAGES = {
  circle: '/data/states/himachal/images/0_circle of gadderan.png',
  bharmour: '/data/states/himachal/images/1. Where the Year Turns.png',
  dipping: '/data/states/himachal/images/1.B_Sheep Dip.png',
  hadsar: '/data/states/himachal/images/2. Who Walks With the Flock.png',
  sanctuary: '/data/states/himachal/images/3. Through the Sanctuary.png',
  sanctuaryPredator: '/data/states/himachal/images/3.B_Leopard scene.png',
  temple: '/data/states/himachal/images/4. A Sheep for the Mountain.png',
  passSheep: '/data/states/himachal/images/Kugti_Pass_2_Atrijit_Das.jpg',
  passLandscape: '/data/states/himachal/images/Kugti_Pass_1_Christina_Noble.jpeg',
  tandi: '/data/states/himachal/images/6. Where the Rivers Meet.png',
  darchaA: '/data/states/himachal/images/7A_Adith Gopala Krishna.JPG',
  darchaB: '/data/states/himachal/images/7B_Adith Gopala Krishna.JPG',
  hadsarReturn: '/data/states/himachal/images/Hadsar_Adith Gopala Krishna.JPG',
  homeA: '/data/states/himachal/images/9A_Vidur Datt.jpg',
  homeB: '/data/states/himachal/images/9B_Vidur Datt.jpg',
  jalsuA: '/data/states/himachal/images/10A_Yash Ketkar.png',
  jalsuB: '/data/states/himachal/images/10B_Hashmat Singh.JPG',
  market: '/data/states/himachal/images/11. Where the Sheep Are Sold.png',
  halts: '/data/states/himachal/images/12. A Night, Maybe Two.png',
  shivbari: '/data/states/himachal/images/13A. Into the Forest.png',
  ambotaA: '/data/states/himachal/images/14A_Yash Ketkar.png',
  ambotaB: '/data/states/himachal/images/14B_Yash Ketkar.png',
  ispur: '/data/states/himachal/images/16. The Far End of the Descent.png',
  ending: '/data/states/himachal/images/Ending.png'
};

export function imageDerivative(src, kind = 'display') {
  if (!src?.startsWith('/data/states/himachal/images/')) return src;
  const filename = src.split('/').pop();
  const stem = filename.replace(/\.[^.]+$/, '');
  return `/data/states/himachal/images/optimized/${kind}/${stem}.webp`;
}

export const NARRATION_AUDIO = {
  circle: {
    english: '/data/states/himachal/sounds/English/0. The Circle of Gadderan.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/0. गद्देरन  का चक्र.mp3'
  },
  bharmour: {
    english: '/data/states/himachal/sounds/English/1. Where the Year Turns.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/1. जहाँ साल का रुख बदलता है.mp3'
  },
  hadsar: {
    english: '/data/states/himachal/sounds/English/2.  The Ones Who Walk With the Flock.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/2. झुंड के साथ चलने वाले.mp3'
  },
  kugti: {
    english: '/data/states/himachal/sounds/English/3. Through the Sanctuary.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/3. अभयारण्य से होते हुए.mp3'
  },
  'kartik-swami-temple': {
    english: '/data/states/himachal/sounds/English/4. A Sheep for the Mountain.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/4. एक पहाड़ के लिए एक भेड़ .mp3'
  },
  'kugti-pass': {
    english: '/data/states/himachal/sounds/English/5. The Real Reckoning.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/5. असली इम्तिहान.mp3'
  },
  tandi: {
    english: '/data/states/himachal/sounds/English/6. Where the Rivers Meet.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/6. जहाँ नदियाँ मिलती हैं.mp3'
  },
  darcha: {
    english: '/data/states/himachal/sounds/English/7. What the Climb Was For.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/7. इस चढ़ाई का मकसद.mp3'
  },
  'full-route': {
    english: '/data/states/himachal/sounds/English/7. 1 What the Climb Was For.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/7.1  इस चढ़ाई का मकसद.mp3'
  },
  'return-journey': {
    english: '/data/states/himachal/sounds/English/7. 1 What the Climb Was For.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/7.1  इस चढ़ाई का मकसद.mp3'
  },
  'hadsar-return': {
    english: '/data/states/himachal/sounds/English/8. Coming Down.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/8. नीचे उतरते हुए.mp3'
  },
  'home-village-belt': {
    english: '/data/states/himachal/sounds/English/9. Home.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/9. घर.mp3'
  },
  'jalsu-pass': {
    english: '/data/states/himachal/sounds/English/10. Before the Passes Close.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/10. दर्रे बंद होने से पहले.mp3'
  },
  'sokhru-galua-tikkar': {
    english: '/data/states/himachal/sounds/English/11. Where the Sheep Are Sold.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/11. जहाँ भेड़ें बिकती हैं.mp3'
  },
  'sullah-dheeral-thural': {
    english: '/data/states/himachal/sounds/English/12. A Night, Maybe Two.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/12. एक रात, शायद दो.mp3'
  },
  'dehra-gopipur': {
    english: '/data/states/himachal/sounds/English/13. Crossing the River.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/13. नदी पार करना .mp3'
  },
  ambota: {
    english: '/data/states/himachal/sounds/English/14.Where the Country Stops Feeling Ours.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/14. जहाँ अपना ही इलाका पराया लगने लगता है।.mp3'
  },
  shivbari: {
    english: '/data/states/himachal/sounds/English/15.Grazing the bans.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/15. बन में चराई .mp3'
  },
  ispur: {
    english: '/data/states/himachal/sounds/English/16. Far End of the Descent.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/16. उतराई का आखिरी सिरा .mp3'
  },
  ending: {
    english: '/data/states/himachal/sounds/English/Ending.mp3',
    hindi: '/data/states/himachal/sounds/Hindi/समापन.mp3'
  }
};

export const CASE_STUDIES = [{
  id: 'himachal', state: 'Himachal Pradesh', subtitle: 'Gaddi pastoralists',
  center: [76.5326151804133, 32.4444683599394], active: true, storyId: 'himachal', labelOffset: [14, 30]
}];

const dialogue = (role, quote) => ({
  speaker: 'Mohan Lal', role, quote,
  conversation: [`Mohan Lal: ${quote}`]
});

export const CHAPTER_DIALOGUES = {
  circle: dialogue('Gaddi shepherd', 'The route is not one road. It is the season changing under our feet.'),
  bharmour: dialogue('At home in Bharmour', 'Before we leave, every sheep and goat goes through the dipping site.'),
  hadsar: dialogue('At Hadsar', 'So many flocks, so many of us with our Puhals.'),
  kugti: dialogue('Inside the sanctuary', 'As their habitat shrinks, bears and leopards share our paths.'),
  'kartik-swami-temple': dialogue('At Kartik Swami Temple', 'Divine permission asked before we go further!'),
  'kugti-pass': dialogue('At Kugti Pass', 'No stopping here!'),
  tandi: dialogue('At Tandi', 'Here we shall stop and let the flock settle.'),
  darcha: dialogue('In the summer pastures', 'Each family has its own inherited stretch.'),
  'hadsar-return': dialogue('On the autumn return', 'They give the best wool after grazing in the alpine meadows!'),
  'home-village-belt': dialogue('At home', 'A month at home, and then we embark on our winter migration.'),
  'jalsu-pass': dialogue('At Jalsu Pass', 'Before the first snow and the passes close.'),
  'sokhru-galua-tikkar': dialogue('At the animal market', 'The earnings carry us through winter.'),
  'sullah-dheeral-thural': dialogue('On the winter migration', 'Oof, winters!'),
  'dehra-gopipur': dialogue('At the Beas crossing', 'Here the crossing is over a concrete bridge.'),
  ambota: dialogue('On the lower route', 'We pass through quickly, with little reason to linger.'),
  shivbari: dialogue('At Shiv Bari', 'I move frequently, spending a few weeks in each location.'),
  ispur: dialogue('At Ispur', 'We are now at Ispur, 225 km from Bharmour.')
};

const chapter = (id, location, title, text, camera, media = {}) => ({
  id, location, title, ...camera, ...media, showLegend: true
});

export const STORY = [
  chapter('circle', 'Gadderan, along the Ravi', 'The Circle of Gadderan',
    'Namaste, I’m Mohan Lal. Come, walk with me through a year on the move.\n\nFrom our home along the Ravi river, from Gadderan, our heartland, I travel with my 200 sheep and goats for over 300 kilometres, to Darcha, Lahul in summer to Ispur in winter.',
    { center: [75.9344, 32.453142], zoom: 7.991, pitch: 23.51, bearing: 15.61, routeProgress: 1, showFullRoute: true },
    { image: IMAGES.circle, imageCaptions: ['Namaste, I’m Mohan Lal. Come, walk with me through a year on the move.\n\nFrom our home along the Ravi river, from Gadderan, our heartland, I travel with my 200 sheep and goats for over 300 kilometres, to Darcha, Lahul in summer to Ispur in winter.'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('bharmour', 'Bharmour', 'Where the Year Turns',
    'This is where the year turns. Houses here were built the old way, wood and stone, with terraced fields right up against them. We go up to the alpine meadows and come back down in time to harvest. From here it is about a hundred kilometres up to Darcha. Before we leave, we stock up on food supplies, bags of salt for the flock, which helps their digestion, and camping equipment. Every animal also goes through the dipping site. Dipping means each sheep and goat is washed in a medicated solution. We never skip it, because one sickness on the high ground can undo a whole season.',
    { center: [76.547306, 32.440468], zoom: 13.5, pitch: 68, bearing: 128.7, routeStop: [76.5326151804133, 32.4444683599394], routeProgress: .035 },
    { image: IMAGES.bharmour, secondImage: IMAGES.dipping, imageCaptions: ['All set to go to the alpine meadows. Darcha is 100 kilometres away. We have stocked up on supplies and bags of salt for the flock!', 'But first the dipping site, a medicated dip for every sheep and goat of mine! One sickness on the high ground can undo a whole season.'], imageCredits: ['Illustration: Bharat Bhandari', 'Illustration: Bharat Bhandari'] }),
  chapter('hadsar', 'Hadsar', 'The Ones Who Walk With the Flock',
    'Catching our collective breath in Hadsar before the steep climb begins. So many flocks, so many of us with our Puhals, hired help. Some, all the way from Bihar!',
    { center: [76.618179, 32.447575], zoom: 14.136, pitch: 63, bearing: 161.45, routeStop: [76.61126, 32.45489], routeProgressMin: 0 },
    { image: IMAGES.hadsar, imageCaptions: ['Catching our collective breath in Hadsar before the steep climb begins. So many flocks, so many of us with our Puhals, hired help. Some, all the way from Bihar!'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('kugti', 'Kugti', 'Through the Sanctuary',
    'Now we go through a wildlife sanctuary. As their habitat shrinks, bears and leopards share our paths, and we lose more animals to them. Compensation exists, but it is too much trouble to claim.',
    { center: [76.696903, 32.470653], zoom: 14.01, pitch: 53, bearing: -59.46, routeProgress: .30, routeStop: [76.70291390105247, 32.46933363515453], showKugtiContext: true },
    { image: IMAGES.sanctuary, secondImage: IMAGES.sanctuaryPredator, imageCaptions: ['Now we go through a wildlife sanctuary. As their habitat shrinks, bears and leopards share our paths, and we lose more animals to them. Compensation exists, but it is too much trouble to claim.', 'Now we go through a wildlife sanctuary. As their habitat shrinks, bears and leopards share our paths, and we lose more animals to them. Compensation exists, but it is too much trouble to claim.'], imageCredits: ['Illustration: Bharat Bhandari', 'Illustration: Bharat Bhandari'] }),
  chapter('kartik-swami-temple', 'Kartik Swami Temple', 'A Sheep for the Mountain',
    'Like my father did, and his father, I must stop here and offer a sheep to Kartik Swami. Divine permission asked before we go further!',
    { center: [76.733215, 32.478799], zoom: 15.156, pitch: 50, bearing: 7.99, routeProgress: .34, routeStop: [76.73502, 32.47985], showKugtiContext: true },
    { image: IMAGES.temple, imageCaptions: ['Like my father did, and his father, I must stop here and offer a sheep to Kartik Swami. Divine permission asked before we go further!'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('kugti-pass', 'Kugti Pass', 'The Real Reckoning',
    'The Kugti Pass! Between the Ravi and Chenab rivers, we will cross the 16,000 feet pass before the snow softens and our animals sink. No stopping here! And coming down in one push, with the glaciers and valley opening below, is such a moment of relief.',
    { center: [76.831513, 32.532916], zoom: 13.613, pitch: 68, bearing: -101.59, routeStop: [76.83334, 32.52980], showKugtiContext: true },
    { image: IMAGES.passLandscape, secondImage: IMAGES.passSheep, imageCaptions: ['The Kugti Pass! Between the Ravi and Chenab rivers, we will cross the 16,000 feet pass before the snow softens and our animals sink. No stopping here! And coming down in one push, with the glaciers and valley opening below, is such a moment of relief.', 'The Kugti Pass! Between the Ravi and Chenab rivers, we will cross the 16,000 feet pass before the snow softens and our animals sink. No stopping here! And coming down in one push, with the glaciers and valley opening below, is such a moment of relief.'], imageCredits: ['Picture Credits: Christina Noble', 'Picture Credits: Atrijit Das'] }),
  chapter('tandi', 'Tandi', 'Where the Rivers Meet',
    'Tandi, our old junction where the paths to Lehand Kaza meet. Here we shall stop, let the flock settle and feed before the last climb.',
    { center: [76.983644, 32.557597], zoom: 13.2, pitch: 50, bearing: 74.76, routeProgress: .72, routeStop: [76.98164016179844, 32.55070214186458], showKugtiContext: true },
    { image: IMAGES.tandi, imageCaptions: ['Tandi, our old junction where the paths to Lehand Kaza meet. Here we shall stop, let the flock settle and feed before the last climb.'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('darcha', 'Darcha', 'What the Climb Was For',
    'We have reached Darcha!, our summer grazing grounds, where lambs and kids are born in our alpine meadows. Here, each family has its own inherited stretch, held by custom, not written law.',
    { center: [77.198028, 32.671213], zoom: 13.5, pitch: 52, bearing: -71.24, routeProgress: 1, routeStop: [77.19755939568283, 32.67493238488826], showKugtiContext: true },
    { image: IMAGES.darchaA, secondImage: IMAGES.darchaB, imageCaptions: ['We have reached Darcha!, our summer grazing grounds, where lambs and kids are born in our alpine meadows. Here, each family has its own inherited stretch, held by custom, not written law.', 'We have reached Darcha!, our summer grazing grounds, where lambs and kids are born in our alpine meadows. Here, each family has its own inherited stretch, held by custom, not written law.'], imageCredits: ['Picture Credits: Adith Gopala Krishna', 'Picture Credits: Adith Gopala Krishna'] }),
  chapter('return-journey', 'The return journey', 'When We Turn Back',
    'When we turn back, in late September or early October, we stop only a night or two at a time until Hadsar.',
    { migrationPhase: 'autumn-return', center: [76.923171, 32.542367], zoom: 10.042, pitch: 30.5, bearing: -68.06, routeProgress: 1, showKugtiContext: true }),
  chapter('hadsar-return', 'Hadsar, on our return', 'The Best Wool',
    'In Hadsar on our return, here we shear our sheep, after our descent. They give the best wool after grazing in the alpine meadows!',
    { migrationPhase: 'autumn-return', center: [76.61323, 32.450849], zoom: 14.119, pitch: 54.5, bearing: -85.73, routeStop: [76.61125696114797, 32.4548878877319] },
    { image: IMAGES.hadsarReturn, imageCaptions: ['In Hadsar on our return, here we shear our sheep, after our descent. They give the best wool after grazing in the alpine meadows!'], imageCredits: ['Picture Credits: Adith Gopala Krishna'] }),
  chapter('home-village-belt', 'Bharmour and the home village belt', 'Home',
    'We reach Bharmour in time to harvest the crop. A month at home, and then we embark on our winter migration.',
    { migrationPhase: 'autumn-return', center: [76.50124, 32.398823], zoom: 11.823, pitch: 49, bearing: 105.61, routeStop: [76.5871364, 32.3045906] },
    { image: IMAGES.homeA, secondImage: IMAGES.homeB, imageCaptions: ['We reach Bharmour in time to harvest the crop. A month at home, and then we embark on our winter migration.', 'We reach Bharmour in time to harvest the crop. A month at home, and then we embark on our winter migration.'], imageCredits: ['Picture Credits: Vidur Datt', 'Picture Credits: Vidur Datt'] }),
  chapter('jalsu-pass', 'Jalsu Pass', 'Before the Passes Close',
    'From Bharmour we descend to the Ravi River, then climb up to the Jalsu Pass (12,000 feet) by mid-October, before the first snow and the passes close. Once across, we descend towards the Kangra plains, grazing the deodar and fir slopes along the way.',
    { migrationPhase: 'autumn-return', center: [76.682568, 32.204868], zoom: 13.105, pitch: 64.5, bearing: 154.76, routeStop: [76.68357, 32.184] },
    { image: IMAGES.jalsuA, secondImage: IMAGES.jalsuB, imageCaptions: ['From Bharmour we descend to the Ravi River, then climb up to the Jalsu Pass (12,000 feet) by mid-October, before the first snow and the passes close. Once across, we descend towards the Kangra plains, grazing the deodar and fir slopes along the way.', 'From Bharmour we descend to the Ravi River, then climb up to the Jalsu Pass (12,000 feet) by mid-October, before the first snow and the passes close. Once across, we descend towards the Kangra plains, grazing the deodar and fir slopes along the way.'], imageCredits: ['Picture Credits: Yash Ketkar', 'Picture Credits: Hashmat Singh'] }),
  chapter('sokhru-galua-tikkar', 'Sokhru and Galua Tikkar', 'Where the Sheep Are Sold',
    'This is where I trade my sheep. Animals have been bought and sold at Galua Tikkar for generations! The earnings carry us through winter and pay for our migration.',
    { migrationPhase: 'autumn-return', center: [76.626734, 32.10866], zoom: 13.595, pitch: 68, bearing: 66.56, routeStop: [76.61249719132908, 32.10622440376333] },
    { image: IMAGES.market, imageCaptions: ['This is where I trade my sheep. Animals have been bought and sold at Galua Tikkar for generations! The earnings carry us through winter and pay for our migration.'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('sullah-dheeral-thural', 'Sullah, Dheeral and Thural', 'A Night, Maybe Two',
    'While on the winter migration, padav, our traditional halting place, is a day or two, depending on grass, water and safety. Plantations and farms have taken over old grazing grounds, and increasing theft of our sheep and goats keeps us moving. Oof, winters!',
    { migrationPhase: 'autumn-return', center: [76.453284, 32.008843], zoom: 11.751, pitch: 22.48, bearing: -104.32, routeStop: [76.44270766632877, 31.94162869120387] },
    { image: IMAGES.halts, imageCaptions: ['While on the winter migration, padav, our traditional halting place, is a day or two, depending on grass, water and safety. Plantations and farms have taken over old grazing grounds, and increasing theft of our sheep and goats keeps us moving. Oof, winters!'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('dehra-gopipur', 'Dehra Gopipur', 'Crossing the Water',
    'It is easy here for the flocks to cross the Beas in Kangra with its wide open banks. Up in the high mountains the water is cold, the current strong, and the animals struggle. Here the crossing is over a concrete bridge.',
    { migrationPhase: 'autumn-return', center: [76.218881, 31.879169], zoom: 14.698, pitch: 68, bearing: -8.03, routeStop: [76.21485615145284, 31.881720353402354] }),
  chapter('ambota', 'Ambota', 'Where the Country Stops Feeling Ours',
    'This is where the country stops feeling ours. Widening roads, tourist traffic and expanding towns have changed these once-open routes. We pass through quickly, with little reason to linger.',
    { migrationPhase: 'autumn-return', center: [76.046603, 31.674227], zoom: 14.997, pitch: 47.45, bearing: 105.61, routeStop: [76.04747410375978, 31.672262470059536] },
    { image: IMAGES.ambotaA, secondImage: IMAGES.ambotaB, imageCaptions: ['This is where the country stops feeling ours. Widening roads, tourist traffic and expanding towns have changed these once-open routes. We pass through quickly, with little reason to linger.', 'This is where the country stops feeling ours. Widening roads, tourist traffic and expanding towns have changed these once-open routes. We pass through quickly, with little reason to linger.'], imageCredits: ['Picture Credits: Yash Ketkar', 'Picture Credits: Yash Ketkar'] }),
  chapter('shivbari', 'Shiv Bari', 'Grazing the Bans',
    'Shiv Bari is the first major stop in my winter grazing grounds. Here I will spend the next 2–3 weeks. Because the forests have less forage, I move frequently, spending a few weeks in each location.',
    { migrationPhase: 'autumn-return', center: [76.086222, 31.639954], zoom: 14.94, pitch: 53.95, bearing: 169.85, routeStop: [76.08379387974247, 31.639537307180802] },
    { image: IMAGES.shivbari, imageCaptions: ['Shiv Bari is the first major stop in my winter grazing grounds. Here I will spend the next 2–3 weeks. Because the forests have less forage, I move frequently, spending a few weeks in each location.'], imageCredits: ['Illustration: Bharat Bhandari'] }),
  chapter('ispur', 'Ispur', 'Far End of the Descent',
    'We are now at Ispur, 225 km from Bharmour. We spend time in forests, but also, where possible, pen our animals on agricultural fields. This used to be common practice even in the 1990s. But now, chemical fertilizer has replaced our animals’ dung and we are less welcome by farmers.',
    { migrationPhase: 'autumn-return', center: [76.189298, 31.503704], zoom: 15.994, pitch: 68, bearing: 141, routeStop: [76.18753, 31.5061] },
    { image: IMAGES.ispur, imageCaptions: ['We are now at Ispur, 225 km from Bharmour. We spend time in forests, but also, where possible, pen our animals on agricultural fields. This used to be common practice even in the 1990s. But now, chemical fertilizer has replaced our animals’ dung and we are less welcome by farmers.'], imageCredits: ['Illustration: Bharat Bhandari'] })
];

export const HIMACHAL_LOCATIONS = Object.freeze(Object.fromEntries(STORY.map((item) => [item.id, {
  id: item.id, name: item.location, title: item.title, subtitle: item.eyebrow || '', narrative: item.text, additionalInformation: item.detail || '',
  images: [item.image, item.secondImage].filter(Boolean).map((src, index) => ({ originalSrc: src, src: imageDerivative(src, 'display'), gallerySrc: imageDerivative(src, 'gallery'), caption: item.imageCaptions?.[index] || '', credit: item.imageCredits?.[index] || '' })),
  audio: { src: null },
  placement: item.image || item.secondImage ? 'geographic' : 'screen', pointId: item.id
}])));
