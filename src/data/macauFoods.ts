import type { Category, Food, Nutrients } from '../types'
import { INGREDIENTS } from './ingredients'

/**
 * Curated database of food eaten & sold in Macau.
 * Values are per-serving ESTIMATES compiled from typical recipes / published
 * labels, converted to per-100 g. Restaurant portions vary — treat as a guide.
 *
 * Row: [id, en, zh, pt|null, category, servingEn, servingZh, grams, kcal, protein, carbs, fat, extras?, aliases?, where?, unit?, brand?]
 */
type Extra = Partial<Pick<Nutrients, 'sugar' | 'fiber' | 'satFat' | 'sodium'>>
type Row = [
  string, string, string, string | null, Category,
  string, string, number,
  number, number, number, number,
  Extra?, string[]?, string?, ('g' | 'ml')?, string?
]

const R: Row[] = [
  // ───────── Macanese & Portuguese ─────────
  ['egg-tart-pt', 'Portuguese egg tart', '葡撻', 'Pastel de nata', 'macanese', '1 tart', '1個', 60, 210, 3.5, 22, 12, { sugar: 10, satFat: 6 }, ['po tat', 'pou taat', 'lord stow', 'margaret', 'nata', 'egg tart'], 'Lord Stow’s (Coloane), Margaret’s Café e Nata, bakeries'],
  ['pork-chop-bun', 'Pork chop bun', '豬扒包', 'Bifana', 'macanese', '1 bun', '1個', 200, 480, 26, 45, 21, { sodium: 750 }, ['zyu paa baau', 'chu pa pao', 'pork chop', 'tai lei loi kei'], 'Tai Lei Loi Kei (Taipa), cafés'],
  ['minchi', 'Minchi with rice & fried egg', '免治飯（煎蛋）', 'Minchi', 'macanese', '1 plate', '1碟', 420, 740, 32, 82, 31, { sodium: 1300 }, ['minchee', 'min zi', 'macanese mince'], 'Macanese restaurants'],
  ['african-chicken', 'African chicken', '非洲雞', 'Galinha à africana', 'macanese', '½ chicken', '半隻', 350, 760, 56, 12, 54, { sodium: 1400 }, ['fei zau gai', 'piri piri'], 'Portuguese / Macanese restaurants'],
  ['portuguese-chicken-rice', 'Portuguese chicken rice (curry coconut)', '葡國雞飯', 'Galinha à portuguesa', 'macanese', '1 plate', '1碟', 450, 790, 38, 75, 37, { sodium: 1200 }, ['pou gwok gai', 'portugese chicken'], 'Cha chaan teng & Macanese restaurants'],
  ['bacalhau-croquette', 'Bacalhau (salt cod) croquette', '馬介休球', 'Pastel de bacalhau', 'macanese', '1 piece', '1粒', 35, 90, 5, 7, 5, { sodium: 280 }, ['maa gaai jau', 'codfish ball', 'bolinho'], 'Snack shops, Portuguese restaurants'],
  ['bacalhau-bras', 'Bacalhau à Brás (cod, potato & egg)', '馬介休炒薯絲', 'Bacalhau à Brás', 'macanese', '1 plate', '1碟', 350, 620, 30, 35, 40, { sodium: 1500 }, ['bras'], 'Portuguese restaurants'],
  ['caldo-verde', 'Caldo verde (kale & potato soup)', '葡國青菜湯', 'Caldo verde', 'macanese', '1 bowl', '1碗', 300, 180, 6, 18, 9, { fiber: 3 }, ['green soup'], 'Portuguese restaurants'],
  ['arroz-pato', 'Duck rice', '葡式鴨飯', 'Arroz de pato', 'macanese', '1 plate', '1碟', 400, 720, 35, 80, 28, {}, ['duck rice'], 'Portuguese restaurants'],
  ['arroz-marisco', 'Portuguese seafood rice', '葡式海鮮飯', 'Arroz de marisco', 'macanese', '1 plate', '1碟', 450, 560, 32, 70, 15, {}, ['seafood rice'], 'Portuguese restaurants'],
  ['feijoada', 'Feijoada (bean & pork stew)', '葡式豆燉豬肉', 'Feijoada', 'macanese', '1 bowl', '1碗', 400, 650, 38, 45, 35, { fiber: 12 }, [], 'Portuguese restaurants'],
  ['curry-crab', 'Macanese curry crab', '咖喱蟹', 'Caranguejo com caril', 'macanese', '1 portion', '1份', 400, 520, 40, 18, 32, {}, ['gaa lei haai'], 'Macanese restaurants'],
  ['chourico', 'Portuguese chouriço sausage', '葡國腸', 'Chouriço', 'macanese', '50 g', '50克', 50, 180, 10, 1, 15, { sodium: 700 }, ['chorizo'], 'Portuguese restaurants, delis'],
  ['serradura', 'Serradura (sawdust pudding)', '木糠布甸', 'Serradura', 'dessert', '1 cup', '1杯', 120, 390, 5, 35, 26, { sugar: 28, satFat: 16 }, ['muk hong', 'sawdust'], 'Cafés & Portuguese restaurants'],
  ['galao', 'Galão (Portuguese milky coffee)', '葡式奶咖啡', 'Galão', 'drinks', '1 glass', '1杯', 300, 120, 6, 9, 6, { sugar: 9 }, [], 'Portuguese cafés', 'ml'],

  // ───────── Souvenir snacks ─────────
  ['almond-cookie', 'Almond cookie', '杏仁餅', 'Biscoito de amêndoa', 'souvenir', '1 cookie', '1塊', 15, 70, 1.3, 9.5, 3.2, { sugar: 5 }, ['hang jan beng', 'koi kei', 'choi heong yuen'], 'Koi Kei, Choi Heong Yuen, Pastelaria Yee Kei'],
  ['peanut-candy', 'Peanut brittle', '花生糖', 'Doce de amendoim', 'souvenir', '1 piece', '1塊', 15, 80, 2.5, 8, 4.5, { sugar: 6 }, ['faa sang tong', 'peanut candy'], 'Koi Kei, souvenir shops'],
  ['beef-jerky', 'Beef jerky', '牛肉乾', 'Carne de vaca seca', 'souvenir', '1 slice', '1片', 30, 110, 10, 10, 3.5, { sodium: 450, sugar: 8 }, ['ngau juk gon', 'jerky', 'koi kei'], 'Senado Square, Rua do Cunha'],
  ['pork-jerky', 'Pork jerky', '豬肉乾', 'Carne de porco seca', 'souvenir', '1 slice', '1片', 30, 115, 9, 12, 3.5, { sodium: 430, sugar: 9 }, ['zyu juk gon', 'bakkwa'], 'Senado Square, Rua do Cunha'],
  ['egg-roll', 'Egg roll biscuit', '蛋卷', 'Rolinho de ovo', 'souvenir', '1 roll', '1條', 10, 52, 0.8, 6.5, 2.6, { sugar: 3 }, ['daan gyun'], 'Koi Kei, bakeries'],
  ['phoenix-roll', 'Phoenix roll (pork floss)', '鳳凰卷', null, 'souvenir', '1 roll', '1條', 15, 75, 1.5, 9, 3.6, { sugar: 4 }, ['fung wong gyun'], 'Souvenir shops'],
  ['ginger-candy', 'Ginger candy', '薑糖', null, 'souvenir', '1 piece', '1粒', 10, 38, 0, 9.5, 0, { sugar: 8 }, ['goeng tong'], 'Souvenir shops'],
  ['seaweed-egg-roll', 'Seaweed egg roll', '紫菜蛋卷', null, 'souvenir', '1 roll', '1條', 12, 60, 1, 7.5, 3, {}, [], 'Souvenir shops'],

  // ───────── Bakery ─────────
  ['wife-cake', 'Wife cake', '老婆餅', null, 'bakery', '1 cake', '1個', 50, 220, 3, 28, 11, { sugar: 12 }, ['lou po beng'], 'Bakeries'],
  ['pineapple-bun-butter', 'Pineapple bun with butter', '菠蘿油', null, 'bakery', '1 bun', '1個', 110, 410, 7, 45, 22, { sugar: 14, satFat: 12 }, ['bo lo jau', 'polo yau', 'bolo bao'], 'Cha chaan teng, bakeries'],
  ['pineapple-bun', 'Pineapple bun', '菠蘿包', null, 'bakery', '1 bun', '1個', 90, 300, 6, 45, 10, { sugar: 14 }, ['bo lo baau', 'polo bun'], 'Bakeries'],
  ['cocktail-bun', 'Cocktail bun (coconut)', '雞尾包', null, 'bakery', '1 bun', '1個', 90, 320, 6, 46, 12, { sugar: 16 }, ['gai mei baau'], 'Bakeries'],
  ['egg-tart-hk', 'Hong Kong egg tart', '蛋撻', null, 'bakery', '1 tart', '1個', 55, 200, 4, 22, 11, { sugar: 11 }, ['daan taat'], 'Bakeries, dim sum'],
  ['sausage-bun', 'Sausage bun', '腸仔包', null, 'bakery', '1 bun', '1個', 80, 260, 9, 30, 11, {}, ['coeng zai baau', 'hot dog bun'], 'Bakeries'],
  ['white-bread-slice', 'White bread (slice)', '白方包', 'Pão de forma', 'bakery', '1 slice', '1片', 30, 80, 2.7, 15, 1, {}, ['toast'], 'Supermarkets'],
  ['portuguese-roll', 'Portuguese bread roll', '葡式麵包', 'Papo-seco', 'bakery', '1 roll', '1個', 60, 160, 5.5, 32, 1, {}, ['papo seco'], 'Portuguese bakeries'],

  // ───────── Cha chaan teng ─────────
  ['milk-tea-hot', 'Milk tea (hot)', '熱奶茶', 'Chá com leite', 'drinks', '1 cup', '1杯', 250, 140, 3.5, 20, 5, { sugar: 18 }, ['naai caa', 'nai cha', 'hk milk tea'], 'Every cha chaan teng', 'ml'],
  ['milk-tea-iced', 'Milk tea (iced)', '凍奶茶', null, 'drinks', '1 glass', '1杯', 350, 190, 4.5, 28, 6.5, { sugar: 25 }, ['dung naai caa'], 'Cha chaan teng', 'ml'],
  ['yuenyeung', 'Yuenyeung (coffee + milk tea)', '鴛鴦', null, 'drinks', '1 cup', '1杯', 250, 130, 3, 19, 4.5, { sugar: 17 }, ['jin joeng', 'yin yang'], 'Cha chaan teng', 'ml'],
  ['lemon-tea-iced', 'Iced lemon tea (sweetened)', '凍檸茶', 'Chá de limão', 'drinks', '1 glass', '1杯', 350, 120, 0, 30, 0, { sugar: 29 }, ['dung ning caa'], 'Cha chaan teng', 'ml'],
  ['coffee-hk', 'HK-style coffee (milk & sugar)', '熱咖啡', null, 'drinks', '1 cup', '1杯', 250, 110, 2.5, 16, 4, { sugar: 15 }, ['gaa fe'], 'Cha chaan teng', 'ml'],
  ['horlicks', 'Hot Horlicks', '熱好立克', null, 'drinks', '1 cup', '1杯', 250, 180, 6, 30, 4, { sugar: 22 }, ['hou laap hak'], 'Cha chaan teng', 'ml'],
  ['french-toast', 'HK French toast (syrup & butter)', '西多士', null, 'chachaanteng', '1 plate', '1份', 150, 560, 13, 50, 34, { sugar: 18 }, ['sai do si', 'french toast'], 'Cha chaan teng'],
  ['spam-egg-noodles', 'Instant noodles w/ luncheon meat & egg', '餐蛋麵', null, 'chachaanteng', '1 bowl', '1碗', 450, 620, 23, 60, 31, { sodium: 2200 }, ['caan daan min', 'spam noodle'], 'Cha chaan teng'],
  ['ham-macaroni', 'Ham macaroni soup', '火腿通粉', null, 'chachaanteng', '1 bowl', '1碗', 400, 360, 15, 50, 10, { sodium: 1300 }, ['fo teoi tung fan', 'macaroni'], 'Cha chaan teng breakfast set'],
  ['satay-beef-noodles', 'Satay beef instant noodles', '沙嗲牛肉麵', null, 'chachaanteng', '1 bowl', '1碗', 450, 560, 25, 55, 26, { sodium: 2000 }, ['saa de ngau juk min'], 'Cha chaan teng'],
  ['scrambled-egg-toast', 'Scrambled eggs on toast', '炒蛋多士', null, 'chachaanteng', '1 plate', '1份', 180, 380, 16, 30, 22, {}, ['caau daan do si'], 'Cha chaan teng'],
  ['baked-pork-chop-rice', 'Baked pork chop rice', '焗豬扒飯', null, 'chachaanteng', '1 plate', '1份', 600, 950, 40, 100, 42, { sodium: 1700 }, ['guk zyu paa faan'], 'Cha chaan teng'],
  ['club-sandwich', 'Club sandwich', '公司三文治', null, 'chachaanteng', '1 sandwich', '1份', 250, 580, 28, 45, 32, {}, ['gung si saam man zi'], 'Cha chaan teng'],

  // ───────── Dim sum ─────────
  ['har-gow', 'Har gow (shrimp dumplings)', '蝦餃', null, 'dimsum', '1 basket (4)', '1籠（4粒）', 120, 220, 10, 26, 8, { sodium: 520 }, ['haa gaau', 'har gau'], 'Dim sum restaurants'],
  ['siu-mai', 'Siu mai (pork & shrimp)', '燒賣', null, 'dimsum', '1 basket (4)', '1籠（4粒）', 120, 260, 14, 12, 17, { sodium: 600 }, ['siu maai', 'shumai'], 'Dim sum restaurants'],
  ['char-siu-bao', 'Char siu bao (BBQ pork bun)', '叉燒包', null, 'dimsum', '1 bun', '1個', 60, 160, 5, 26, 4, { sugar: 8 }, ['caa siu baau'], 'Dim sum, bakeries'],
  ['custard-bun', 'Custard bun', '奶黃包', null, 'dimsum', '1 bun', '1個', 45, 150, 3, 22, 5.5, { sugar: 10 }, ['naai wong baau'], 'Dim sum'],
  ['lava-bun', 'Salted egg lava bun', '流沙包', null, 'dimsum', '1 bun', '1個', 50, 170, 3.5, 22, 7.5, { sugar: 10 }, ['lau saa baau'], 'Dim sum'],
  ['chicken-feet', 'Chicken feet in black bean sauce', '豉汁鳳爪', null, 'dimsum', '1 plate', '1碟', 100, 220, 14, 6, 16, { sodium: 700 }, ['fung zaau', 'phoenix claws'], 'Dim sum'],
  ['spring-roll', 'Spring roll', '春卷', null, 'dimsum', '1 roll', '1條', 40, 130, 3, 11, 8, {}, ['ceon gyun'], 'Dim sum'],
  ['lo-mai-gai', 'Lo mai gai (sticky rice in lotus leaf)', '糯米雞', null, 'dimsum', '1 parcel', '1隻', 200, 420, 15, 55, 16, {}, ['no mai gai'], 'Dim sum, convenience stores'],
  ['turnip-cake', 'Pan-fried turnip cake', '煎蘿蔔糕', null, 'dimsum', '2 pieces', '2件', 100, 190, 3, 22, 10, {}, ['lo baak gou', 'radish cake'], 'Dim sum'],
  ['spare-ribs', 'Steamed spare ribs', '豉汁排骨', null, 'dimsum', '1 plate', '1碟', 100, 230, 14, 4, 18, {}, ['paai gwat'], 'Dim sum'],
  ['beef-balls', 'Steamed beef balls', '山竹牛肉球', null, 'dimsum', '1 plate (3)', '1碟（3粒）', 120, 210, 15, 8, 13, {}, ['ngau juk kau'], 'Dim sum'],
  ['cheung-fun-shrimp', 'Shrimp rice noodle roll', '蝦腸粉', null, 'dimsum', '1 plate', '1碟', 180, 260, 10, 38, 7, { sodium: 650 }, ['haa coeng'], 'Dim sum'],
  ['cheung-fun-plain', 'Plain rice noodle roll w/ sauces', '豬腸粉', null, 'street', '1 portion', '1份', 150, 210, 3.5, 38, 5, {}, ['zyu coeng fan'], 'Street stalls, breakfast'],

  // ───────── Noodles & congee ─────────
  ['wonton-noodles', 'Wonton noodle soup', '雲吞麵', null, 'noodles', '1 bowl', '1碗', 400, 420, 20, 55, 12, { sodium: 1800 }, ['wan tan min', 'wanton mee', 'wong chi kei'], 'Noodle shops'],
  ['brisket-noodles', 'Beef brisket noodles', '牛腩麵', null, 'noodles', '1 bowl', '1碗', 500, 520, 28, 55, 20, { sodium: 1900 }, ['ngau naam min'], 'Noodle shops'],
  ['fishball-noodles', 'Fish ball noodles', '魚蛋麵', null, 'noodles', '1 bowl', '1碗', 450, 400, 18, 60, 8, { sodium: 1900 }, ['jyu daan min'], 'Noodle shops'],
  ['shrimp-roe-noodles', 'Shrimp roe lo mein', '蝦子撈麵', null, 'noodles', '1 plate', '1碟', 250, 380, 14, 55, 11, {}, ['haa zi lou min'], 'Noodle shops'],
  ['beef-chow-fun', 'Beef chow fun (dry-fried)', '乾炒牛河', null, 'noodles', '1 plate', '1碟', 400, 780, 28, 85, 36, { sodium: 1700 }, ['gon caau ngau ho'], 'Cha chaan teng, Cantonese restaurants'],
  ['singapore-noodles', 'Singapore fried vermicelli', '星洲炒米', null, 'noodles', '1 plate', '1碟', 400, 650, 22, 80, 26, {}, ['sing zau caau mai'], 'Cha chaan teng'],
  ['congee-century-egg', 'Century egg & pork congee', '皮蛋瘦肉粥', null, 'noodles', '1 bowl', '1碗', 500, 330, 18, 45, 8, { sodium: 1200 }, ['pei daan sau juk zuk', 'jook'], 'Congee shops'],
  ['congee-fish', 'Fish slice congee', '魚片粥', null, 'noodles', '1 bowl', '1碗', 500, 290, 18, 42, 5, {}, ['jyu pin zuk'], 'Congee shops'],
  ['congee-crab', 'Water crab congee', '水蟹粥', null, 'noodles', '1 bowl', '1碗', 500, 320, 20, 45, 6, {}, ['seoi haai zuk'], 'Seafood congee shops (Taipa)'],
  ['congee-plain', 'Plain congee', '白粥', null, 'noodles', '1 bowl', '1碗', 400, 160, 3, 35, 0.4, {}, ['baak zuk'], 'Congee shops'],
  ['youtiao', 'Fried dough stick', '油炸鬼', null, 'noodles', '1 stick', '1條', 60, 230, 4.5, 25, 13, {}, ['jau zaa gwai', 'youtiao'], 'Congee shops'],

  // ───────── Rice plates ─────────
  ['char-siu-rice', 'Char siu (BBQ pork) rice', '叉燒飯', null, 'rice', '1 plate', '1碟', 500, 750, 32, 95, 27, { sugar: 14, sodium: 1300 }, ['caa siu faan'], 'Roast meat shops'],
  ['roast-pork-rice', 'Roast pork belly rice', '燒肉飯', null, 'rice', '1 plate', '1碟', 500, 830, 30, 90, 38, { sodium: 1400 }, ['siu juk faan'], 'Roast meat shops'],
  ['roast-goose-rice', 'Roast goose rice', '燒鵝飯', null, 'rice', '1 plate', '1碟', 500, 800, 35, 90, 33, {}, ['siu ngo faan'], 'Roast meat shops'],
  ['chicken-rice', 'Hainanese chicken rice', '海南雞飯', null, 'rice', '1 plate', '1碟', 450, 650, 30, 80, 22, {}, ['hoi naam gai faan'], 'Cha chaan teng'],
  ['soy-chicken-rice', 'Soy sauce chicken rice', '豉油雞飯', null, 'rice', '1 plate', '1碟', 450, 640, 33, 82, 19, { sodium: 1500 }, ['si jau gai faan'], 'Roast meat shops'],
  ['claypot-rice', 'Clay pot rice (sausage & chicken)', '臘腸滑雞煲仔飯', null, 'rice', '1 pot', '1煲', 500, 800, 28, 100, 30, { sodium: 1600 }, ['bou zai faan'], 'Winter specialty restaurants'],
  ['yangzhou-fried-rice', 'Yangzhou fried rice', '揚州炒飯', null, 'rice', '1 plate', '1碟', 450, 750, 25, 90, 30, {}, ['joeng zau caau faan'], 'Cantonese restaurants'],
  ['curry-brisket-rice', 'Curry beef brisket rice', '咖喱牛腩飯', null, 'rice', '1 plate', '1碟', 500, 820, 30, 92, 36, {}, ['gaa lei ngau naam'], 'Cha chaan teng'],

  // ───────── Street food ─────────
  ['curry-fishballs', 'Curry fish balls (skewer)', '咖喱魚蛋', null, 'street', '1 skewer (6)', '1串（6粒）', 100, 150, 9, 15, 6, { sodium: 800 }, ['gaa lei jyu daan', 'fishball'], 'Street stalls, Rua do Cunha'],
  ['egg-waffle', 'Egg waffle', '雞蛋仔', null, 'street', '1 sheet', '1份', 120, 350, 8, 55, 11, { sugar: 22 }, ['gai daan zai', 'eggette', 'bubble waffle'], 'Street stalls'],
  ['beef-offal', 'Beef offal (curry)', '牛雜', null, 'street', '1 cup', '1杯', 200, 330, 24, 8, 23, {}, ['ngau zaap'], 'Street stalls'],
  ['skewers-mixed', 'Hot pot skewers (mixed)', '串燒', null, 'street', '5 skewers', '5串', 200, 380, 18, 25, 22, { sodium: 1300 }, ['carousel', 'cart noodles'], 'Street stalls'],
  ['stinky-tofu', 'Fried stinky tofu', '臭豆腐', null, 'street', '1 portion', '1份', 150, 300, 15, 12, 22, {}, ['cau dau fu'], 'Street stalls'],
  ['cart-noodles', 'Cart noodles (typical bowl)', '車仔麵', null, 'street', '1 bowl', '1碗', 550, 650, 25, 70, 30, { sodium: 2500 }, ['ce zai min'], 'Noodle stalls'],

  // ───────── Desserts ─────────
  ['ginger-milk-curd', 'Ginger milk curd', '薑汁撞奶', null, 'dessert', '1 bowl', '1碗', 200, 180, 6, 24, 7, { sugar: 22 }, ['goeng zap zong naai', 'yee shun', 'i son'], 'Leitaria I Son (義順牛奶公司)'],
  ['double-skin-milk', 'Double-skin milk pudding', '雙皮奶', null, 'dessert', '1 bowl', '1碗', 200, 230, 7, 30, 9, { sugar: 26 }, ['soeng pei naai', 'yee shun', 'i son'], 'Leitaria I Son (義順牛奶公司)'],
  ['mango-pomelo-sago', 'Mango pomelo sago', '楊枝甘露', null, 'dessert', '1 bowl', '1碗', 250, 280, 3, 45, 10, { sugar: 35 }, ['joeng zi gam lou'], 'Dessert shops'],
  ['red-bean-soup', 'Red bean sweet soup', '紅豆沙', null, 'dessert', '1 bowl', '1碗', 250, 260, 9, 52, 1.5, { sugar: 25, fiber: 7 }, ['hung dau saa', 'tong sui'], 'Dessert shops'],
  ['mango-mochi', 'Mango mochi', '芒果糯米糍', null, 'dessert', '1 piece', '1粒', 50, 120, 1.5, 22, 3, { sugar: 12 }, ['no mai ci'], 'Dessert shops'],
  ['ice-cream-scoop', 'Ice cream (1 scoop)', '雪糕（1球）', 'Gelado', 'dessert', '1 scoop', '1球', 70, 145, 2.5, 17, 7.5, { sugar: 15 }, ['gelato'], 'Cafés'],

  // ───────── Drinks ─────────
  ['bubble-tea', 'Pearl milk tea (regular sugar)', '珍珠奶茶', null, 'drinks', '1 cup (500 ml)', '1杯（500毫升）', 500, 450, 3, 75, 14, { sugar: 50 }, ['zan zyu naai caa', 'boba', 'bubble tea'], 'Tea shops', 'ml'],
  ['bubble-tea-less', 'Pearl milk tea (30% sugar)', '珍珠奶茶（三分糖）', null, 'drinks', '1 cup (500 ml)', '1杯（500毫升）', 500, 320, 3, 50, 13, { sugar: 20 }, ['boba less sugar'], 'Tea shops', 'ml'],
  ['fruit-tea', 'Fresh fruit tea', '鮮果茶', null, 'drinks', '1 cup (500 ml)', '1杯（500毫升）', 500, 180, 0.5, 44, 0, { sugar: 40 }, [], 'Tea shops', 'ml'],
  ['soy-milk-fresh', 'Fresh soy milk (sweetened)', '豆漿', null, 'drinks', '1 cup', '1杯', 300, 150, 8, 18, 5, { sugar: 15 }, ['dau zoeng'], 'Breakfast shops', 'ml'],
  ['beer', 'Beer (lager)', '啤酒', 'Cerveja', 'drinks', '1 can (330 ml)', '1罐（330毫升）', 330, 140, 1.5, 11, 0, {}, ['macau beer', 'super bock', 'tsingtao', 'sagres'], 'Restaurants, supermarkets', 'ml'],
  ['wine-glass', 'Wine (glass)', '葡萄酒（一杯）', 'Vinho', 'drinks', '1 glass (150 ml)', '1杯（150毫升）', 150, 125, 0.1, 4, 0, {}, ['vinho verde', 'red wine'], 'Portuguese restaurants', 'ml'],
  ['americano', 'Americano (black)', '美式咖啡', 'Café americano', 'drinks', '1 cup (350 ml)', '1杯（350毫升）', 350, 15, 1, 2, 0, {}, ['black coffee'], 'Cafés', 'ml'],
  ['latte', 'Café latte (whole milk)', '鮮奶咖啡', 'Café com leite', 'drinks', '1 cup (350 ml)', '1杯（350毫升）', 350, 190, 10, 15, 10, { sugar: 15 }, ['latte', 'starbucks latte'], 'Cafés', 'ml'],

  // ───────── Chains (approximate — check the chain for official numbers) ─────────
  ['mcd-bigmac', 'McDonald’s Big Mac', '巨無霸', null, 'chains', '1 burger', '1個', 215, 550, 25, 45, 30, { sodium: 1000 }, ['big mac', 'mcdonalds'], 'McDonald’s'],
  ['mcd-nuggets', 'McDonald’s McNuggets (6)', '麥樂雞（6件）', null, 'chains', '6 pieces', '6件', 100, 260, 15, 16, 15, {}, ['nuggets', 'mcdonalds'], 'McDonald’s'],
  ['mcd-fries-m', 'McDonald’s fries (medium)', '薯條（中）', null, 'chains', '1 medium', '1中份', 110, 330, 4, 43, 15, {}, ['fries', 'chips', 'mcdonalds'], 'McDonald’s'],
  ['mcd-filet', 'McDonald’s Filet-O-Fish', '魚柳包', null, 'chains', '1 burger', '1個', 140, 330, 15, 38, 13, {}, ['filet o fish', 'mcdonalds'], 'McDonald’s'],
  ['kfc-original', 'KFC Original Recipe chicken', '家鄉雞', null, 'chains', '1 piece', '1件', 130, 320, 30, 9, 19, { sodium: 900 }, ['kfc'], 'KFC'],
  ['kfc-egg-tart', 'KFC Portuguese egg tart', 'KFC葡撻', null, 'chains', '1 tart', '1個', 55, 200, 3, 22, 11, { sugar: 11 }, ['kfc tart', 'kfc'], 'KFC'],
  ['caramel-frappe', 'Caramel blended coffee (grande)', '焦糖星冰樂', null, 'chains', '1 grande', '1杯（大杯）', 470, 380, 5, 54, 16, { sugar: 52 }, ['starbucks', 'frappuccino', 'pacific coffee'], 'Starbucks, Pacific Coffee', 'ml'],
  ['onigiri-tuna', 'Onigiri (tuna mayo)', '吞拿魚飯糰', null, 'chains', '1 piece', '1個', 110, 230, 6, 36, 6.5, {}, ['rice ball', 'seven eleven', '7-eleven', 'circle k'], '7-Eleven, Circle K'],
  ['fishball-siumai-cvs', 'Convenience-store fish siu mai (cup)', '便利店魚肉燒賣', null, 'chains', '1 cup', '1杯', 120, 200, 9, 20, 9, { sodium: 900 }, ['seven eleven', '7-eleven', 'circle k'], '7-Eleven, Circle K'],

  // ───────── Packaged items commonly sold in Macau (approximate label values) ─────────
  ['vitasoy-original', 'Vitasoy soy milk (original)', '維他奶（原味）', null, 'packaged', '1 pack (250 ml)', '1盒（250毫升）', 250, 130, 6.5, 17, 4, { sugar: 15 }, ['vitasoy', 'wai taa naai'], 'Supermarkets, convenience stores', 'ml', 'Vitasoy'],
  ['vita-lemon-tea', 'Vita lemon tea', '維他檸檬茶', null, 'packaged', '1 pack (250 ml)', '1盒（250毫升）', 250, 100, 0, 25, 0, { sugar: 24 }, ['vita', 'lemon tea'], 'Supermarkets, convenience stores', 'ml', 'Vita'],
  ['yakult', 'Yakult', '養樂多', null, 'packaged', '1 bottle (100 ml)', '1支（100毫升）', 100, 68, 1.3, 15.7, 0, { sugar: 15.6 }, ['yakult', 'joeng lok do'], 'Supermarkets', 'ml', 'Yakult'],
  ['doll-noodles', 'Doll instant noodles (sesame)', '出前一丁（麻油味）', null, 'packaged', '1 pack (100 g)', '1包（100克）', 100, 470, 10, 61, 21, { sodium: 2600 }, ['demae iccho', 'doll', 'ceot cin jat ding', 'instant noodles'], 'Supermarkets', 'g', 'Nissin'],
  ['cup-noodles', 'Cup Noodles (original)', '合味道（原味）', null, 'packaged', '1 cup (75 g)', '1杯（75克）', 75, 350, 9, 42, 16, { sodium: 1700 }, ['cup noodle', 'hap mei dou', 'nissin'], 'Supermarkets, convenience stores', 'g', 'Nissin'],
  ['coke', 'Coca-Cola', '可口可樂', 'Coca-Cola', 'packaged', '1 can (330 ml)', '1罐（330毫升）', 330, 139, 0, 35, 0, { sugar: 35 }, ['coke', 'cola'], 'Everywhere', 'ml', 'Coca-Cola'],
  ['coke-zero', 'Coca-Cola Zero', '可口可樂零系', null, 'packaged', '1 can (330 ml)', '1罐（330毫升）', 330, 1, 0, 0, 0, {}, ['coke zero'], 'Everywhere', 'ml', 'Coca-Cola'],
  ['pocari', 'Pocari Sweat', '寶礦力水特', null, 'packaged', '1 bottle (500 ml)', '1支（500毫升）', 500, 125, 0, 31, 0, { sugar: 31 }, ['pocari'], 'Everywhere', 'ml', 'Otsuka'],
  ['potato-chips', 'Potato chips (regular)', '薯片', 'Batatas fritas', 'packaged', '1 small bag (55 g)', '1小包（55克）', 55, 300, 3.5, 30, 19, { sodium: 300 }, ['calbee', 'lays', 'pringles'], 'Supermarkets'],
  ['fresh-milk', 'Fresh milk (full cream)', '鮮奶', 'Leite gordo', 'packaged', '1 glass (250 ml)', '1杯（250毫升）', 250, 160, 8, 12, 9, { sugar: 12 }, ['milk', 'kowloon dairy', 'meiji', 'trappist'], 'Supermarkets', 'ml'],
  ['skim-milk', 'Skimmed milk', '脫脂奶', 'Leite magro', 'packaged', '1 glass (250 ml)', '1杯（250毫升）', 250, 88, 8.5, 12.5, 0.3, { sugar: 12.5 }, [], 'Supermarkets', 'ml'],
  ['oreo', 'Oreo cookies', 'Oreo 朱古力夾心餅', null, 'packaged', '3 cookies', '3塊', 34, 160, 1.5, 25, 7, { sugar: 14 }, ['oreo'], 'Supermarkets', 'g', 'Oreo'],
  ['kitkat', 'Kit Kat (4 finger)', 'Kit Kat 威化', null, 'packaged', '1 bar (45 g)', '1條（45克）', 45, 230, 3, 28, 12, { sugar: 22 }, ['kitkat'], 'Supermarkets', 'g', 'Nestlé'],
  ['pocky', 'Pocky (chocolate)', 'Pocky 百奇（朱古力）', null, 'packaged', '1 pack (40 g)', '1包（40克）', 40, 200, 3, 27, 9, { sugar: 13 }, ['pocky', 'glico'], 'Supermarkets', 'g', 'Glico'],
  ['want-want', 'Want Want rice crackers', '旺旺仙貝', null, 'packaged', '2 pieces', '2片', 9, 45, 0.5, 6.5, 1.8, {}, ['want want', 'senbei'], 'Supermarkets', 'g', 'Want Want'],
  ['life-bread', 'Garden wholemeal bread (slice)', '嘉頓生命麵包（片）', null, 'packaged', '1 slice', '1片', 30, 75, 3, 13, 1, { fiber: 1.8 }, ['garden', 'life bread', 'ka dun'], 'Supermarkets', 'g', 'Garden'],
  ['instant-oats', 'Instant oats', '即食燕麥', 'Aveia', 'packaged', '1 serving (40 g)', '1份（40克）', 40, 150, 5, 26, 3, { fiber: 4 }, ['quaker', 'oatmeal'], 'Supermarkets'],
  ['luncheon-meat', 'Luncheon meat (SPAM-style)', '午餐肉', null, 'packaged', '2 slices (56 g)', '2片（56克）', 56, 180, 7, 1, 16, { sodium: 790 }, ['spam', 'tulip', 'ng caan juk'], 'Supermarkets'],

  // ───────── Staples ─────────
  ['rice-white', 'Steamed white rice', '白飯', 'Arroz branco', 'staples', '1 bowl', '1碗', 200, 260, 5, 57, 0.5, {}, ['baak faan', 'rice'], 'Everywhere'],
  ['rice-brown', 'Brown rice', '糙米飯', 'Arroz integral', 'staples', '1 bowl', '1碗', 200, 230, 5, 48, 1.8, { fiber: 3.5 }, [], 'Healthy cafés'],
  ['egg', 'Egg (large)', '雞蛋', 'Ovo', 'staples', '1 egg', '1隻', 50, 72, 6.3, 0.4, 4.8, {}, ['gai daan'], 'Everywhere'],
  ['chicken-breast', 'Chicken breast (cooked)', '雞胸肉（熟）', 'Peito de frango', 'staples', '100 g', '100克', 100, 165, 31, 0, 3.6, {}, ['gai hung'], 'Supermarkets, wet markets'],
  ['pork-lean', 'Lean pork (cooked)', '瘦豬肉（熟）', 'Carne de porco magra', 'staples', '100 g', '100克', 100, 200, 28, 0, 9, {}, [], 'Wet markets'],
  ['salmon', 'Salmon (cooked)', '三文魚（熟）', 'Salmão', 'staples', '100 g', '100克', 100, 206, 22, 0, 12, {}, ['sashimi'], 'Supermarkets'],
  ['tofu-firm', 'Firm tofu', '硬豆腐', 'Tofu', 'staples', '100 g', '100克', 100, 145, 15, 3, 8.5, {}, ['dau fu'], 'Wet markets, supermarkets'],
  ['choy-sum', 'Choy sum / gai lan (oyster sauce)', '灼菜心（蠔油）', null, 'staples', '1 plate', '1碟', 200, 90, 4, 8, 4.5, { fiber: 4 }, ['cai sam', 'vegetables', 'gai lan', 'bok choy'], 'Restaurants'],
  ['sweet-potato', 'Sweet potato (baked)', '番薯', 'Batata-doce', 'staples', '1 medium', '1個', 150, 135, 3, 31, 0.2, { fiber: 5 }, ['faan syu'], 'Wet markets, 7-Eleven'],

  // ───────── Fruit ─────────
  ['banana', 'Banana', '香蕉', 'Banana', 'fruit', '1 medium', '1條', 118, 105, 1.3, 27, 0.4, { sugar: 14, fiber: 3 }, ['hoeng ziu'], 'Everywhere'],
  ['apple', 'Apple', '蘋果', 'Maçã', 'fruit', '1 medium', '1個', 182, 95, 0.5, 25, 0.3, { sugar: 19, fiber: 4.4 }, ['ping gwo'], 'Everywhere'],
  ['orange', 'Orange', '橙', 'Laranja', 'fruit', '1 medium', '1個', 130, 62, 1.2, 15, 0.2, { sugar: 12, fiber: 3 }, ['caang'], 'Everywhere'],
  ['dragon-fruit', 'Dragon fruit', '火龍果', 'Pitaia', 'fruit', '½ fruit', '半個', 200, 120, 2.4, 26, 0.8, { fiber: 6 }, ['fo lung gwo'], 'Wet markets'],
  ['lychee', 'Lychee', '荔枝', 'Lichia', 'fruit', '10 pieces', '10粒', 100, 66, 0.8, 17, 0.4, { sugar: 15 }, ['lai zi'], 'Wet markets (summer)'],
  ['mango', 'Mango', '芒果', 'Manga', 'fruit', '1 cup sliced', '1杯', 165, 100, 1.4, 25, 0.6, { sugar: 23 }, ['mong gwo'], 'Wet markets'],
]

const round = (n: number) => Math.round(n * 10) / 10

const DISHES: Food[] = R.map(
  ([id, en, zh, pt, category, sEn, sZh, g, kcal, p, c, f, extra = {}, aliases = [], where, unit, brand]) => {
    const k = 100 / g
    const per100: Nutrients = { kcal: Math.round(kcal * k), protein: round(p * k), carbs: round(c * k), fat: round(f * k) }
    for (const [key, v] of Object.entries(extra)) (per100 as unknown as Record<string, number>)[key] = round((v as number) * k)
    return {
      id: 'mo:' + id,
      name: { en, zh, ...(pt ? { pt } : {}) },
      brand,
      category,
      unit: unit ?? (category === 'drinks' ? 'ml' : 'g'),
      per100,
      servings: [{ label: { en: sEn, zh: sZh }, amount: g }],
      source: 'macau',
      aliases,
      where,
      estimate: true,
    } satisfies Food
  },
)

/** Everything built in: Macau dishes & products, plus raw cooking ingredients. */
export const MACAU_FOODS: Food[] = [...DISHES, ...INGREDIENTS]

export const CATEGORY_META: Record<string, { emoji: string; en: string; zh: string; pt: string }> = {
  macanese: { emoji: '🪷', en: 'Macanese & Portuguese', zh: '土生葡菜', pt: 'Macaense e português' },
  souvenir: { emoji: '🍪', en: 'Souvenir snacks', zh: '手信', pt: 'Lembranças' },
  bakery: { emoji: '🥐', en: 'Bakery', zh: '麵包餅店', pt: 'Padaria' },
  chachaanteng: { emoji: '☕', en: 'Cha chaan teng', zh: '茶餐廳', pt: 'Cha chaan teng' },
  dimsum: { emoji: '🥟', en: 'Dim sum', zh: '點心', pt: 'Dim sum' },
  noodles: { emoji: '🍜', en: 'Noodles & congee', zh: '粉麵粥', pt: 'Massas e canja' },
  rice: { emoji: '🍚', en: 'Rice plates', zh: '碟頭飯', pt: 'Pratos de arroz' },
  street: { emoji: '🍢', en: 'Street food', zh: '街頭小食', pt: 'Comida de rua' },
  dessert: { emoji: '🍮', en: 'Desserts', zh: '甜品', pt: 'Sobremesas' },
  drinks: { emoji: '🧋', en: 'Drinks', zh: '飲品', pt: 'Bebidas' },
  chains: { emoji: '🍔', en: 'Chains & convenience', zh: '連鎖店／便利店', pt: 'Cadeias e conveniência' },
  packaged: { emoji: '🛒', en: 'Supermarket', zh: '超市貨品', pt: 'Supermercado' },
  staples: { emoji: '🥚', en: 'Staples', zh: '主食／食材', pt: 'Básicos' },
  fruit: { emoji: '🥭', en: 'Fruit', zh: '水果', pt: 'Fruta' },
  ingredients: { emoji: '🧄', en: 'Raw ingredients', zh: '生食材', pt: 'Ingredientes crus' },
  recipe: { emoji: '🍲', en: 'My recipes', zh: '我的食譜', pt: 'As minhas receitas' },
  other: { emoji: '🍽️', en: 'Other', zh: '其他', pt: 'Outros' },
}
