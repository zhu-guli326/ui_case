// Real photos the AI may place in generated designs (design arena).
// All are from Unsplash (free to use under the Unsplash License, hotlinked
// from images.unsplash.com as Unsplash asks). Each id was checked to load and
// to show what its description says; add new ones the same way.

export const PHOTOS = {
  portrait: [
    ["1494790108377-be9c29b29330", "smiling young woman, red sweater"],
    ["1438761681033-6461ffad8d80", "young woman with short red hair, lake behind"],
    ["1500648767791-00dcc994a43e", "man in grey sweater, close-up"],
    ["1534528741775-53994a69daeb", "young Asian woman, blue light studio portrait"],
    ["1507003211169-0a1dd7228f2d", "smiling man, white t-shirt"],
    ["1544005313-94ddf0286df2", "young woman with long hair, striped shirt"],
    ["1506794778202-cad84cf45f1d", "bearded man, dark background"],
    ["1531123897727-8f129e1688ce", "Black woman, white collar, warm light"],
    ["1554151228-14d9def656e4", "young woman with freckles"],
    ["1472099645785-5658abf4ff4e", "middle-aged man with glasses, grey studio"],
  ],
  coffee: [
    ["1495474472287-4d71bcdd2085", "latte art cups seen from above"],
    ["1509042239860-f550ce710b93", "cappuccinos with plants"],
    ["1501339847302-ac426a4a7cbb", "café interior with a CAFE sign"],
    ["1442512595331-e89e73853f31", "pour-over coffee brewing on a bar"],
  ],
  food: [
    ["1504674900247-0877df9cc836", "plated steak and side dishes from above"],
    ["1540189549336-e6e99c3679fe", "colorful salad bowl"],
    ["1565299624946-b28f40a0ae38", "pizza on a wooden board"],
    ["1517248135467-4c7edcad34c4", "restaurant dining room interior"],
  ],
  fitness: [
    ["1517836357463-d25dfeac3438", "barbell lift in a gym"],
    ["1571019613454-1cb2f99b2d8b", "woman doing sit-ups at home"],
    ["1517649763962-0c623066013b", "road cycling race"],
    ["1534438327276-14e5300c3a48", "gym with dumbbell racks"],
  ],
  tech: [
    ["1498050108023-c5249f4df085", "laptop with code on a desk"],
    ["1460925895917-afdab827c52f", "laptop showing an analytics dashboard"],
    ["1551288049-bebda4e38f71", "dark analytics charts on a screen"],
    ["1518770660439-4636190af475", "circuit board close-up"],
  ],
  fashion: [
    ["1441986300917-64674bd600d8", "clothing boutique interior"],
    ["1445205170230-053b83016050", "clothes on hangers, neutral tones"],
    ["1490481651871-ab68de25d43d", "minimal clothing rail, white wall"],
    ["1483985988355-763728e1935b", "woman with shopping bags"],
  ],
  product: [
    ["1523275335684-37898b6baf30", "white smartwatch on white"],
    ["1505740420928-5e560c06d30e", "black headphones on yellow"],
    ["1542291026-7eec264c27ff", "red running shoe on red"],
    ["1526170375885-4d8ecf77b99f", "instant camera on white"],
  ],
  nature: [
    ["1506744038136-46273834b3fb", "mountain valley and river at dusk"],
    ["1501785888041-af3ef285b470", "turquoise mountain lake with a boat"],
    ["1469474968028-56623f02e42e", "misty green hills"],
    ["1519681393784-d120267933ba", "snowy mountains under a starry sky"],
  ],
  city: [
    ["1449824913935-59a10b8d2000", "city street between skyscrapers"],
    ["1477959858617-67f85cf4f1df", "skyline from above with sea"],
    ["1480714378408-67cf0d13bc1b", "skyline at golden hour"],
  ],
  office: [
    ["1497366216548-37526070297c", "empty modern office"],
    ["1522071820081-009f0129c71c", "team working on laptops"],
    ["1556761175-5973dc0f32e7", "presentation in a loft office"],
  ],
  home: [
    ["1600585154340-be6161a56a0c", "modern house exterior at dusk"],
    ["1502672260266-1c1ef2d93688", "bright living room with plants"],
    ["1513694203232-719a280e022f", "minimal living room, navy sofa"],
    ["1586023492125-27b2c045efd7", "yellow armchair, white interior"],
  ],
  travel: [
    ["1488646953014-85cb44e25828", "travel flat lay: map, camera, backpack"],
    ["1507525428034-b723cf961d3e", "beach at sunset"],
    ["1503220317375-aaad61436b1b", "hiker with backpack at a mountain lake"],
  ],
  books: [
    ["1512820790803-83ca734da794", "stack of business books"],
    ["1481627834876-b7833e8f5570", "library shelves with warm lights"],
  ],
  finance: [
    ["1563013544-824ae1b704d3", "paying online with a card on a laptop"],
    ["1579621970563-ebec7560ff3e", "plant growing from coins"],
  ],
  health: [
    ["1576091160399-112ba8d25d1d", "doctor holding a phone"],
    ["1584308666744-24d5c474f2ae", "medicine blister packs"],
  ],
  music: [
    ["1493225457124-a3eb161ffa5f", "concert with smoke and lights"],
    ["1511671782779-c97d3d27a1d4", "vintage microphone with bokeh"],
  ],
  art: [
    ["1541961017774-22349e4a1262", "colorful abstract painting"],
    ["1578301978693-85fa9c0320b9", "classical landscape painting"],
  ],
};

export const photoUrl = (id, width = 800) => `https://images.unsplash.com/photo-${id}?w=${width}&q=80&auto=format&fit=crop`;

// The list as prompt text: one line per photo with its URL (width to adjust).
export const PHOTO_PROMPT = Object.entries(PHOTOS)
  .map(([topic, list]) => `${topic}:\n${list.map(([id, about]) => `- ${photoUrl(id)} (${about})`).join("\n")}`)
  .join("\n");
