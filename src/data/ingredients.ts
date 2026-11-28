import type { Food } from '../types'

/**
 * Raw cooking ingredients, values per 100 g (or ml) as bought / uncooked,
 * from standard food-composition tables (USDA-style). Used for home recipes.
 *
 * Row: [id, en, zh, kcal, protein, carbs, fat, extra servings [en, zh, grams][], aliases, unit]
 */
type Row = [string, string, string, number, number, number, number, [string, string, number][]?, string[]?, ('g' | 'ml')?]

const TBSP_OIL: [string, string, number] = ['1 tbsp', '1湯匙', 13.6]

const R: Row[] = [
  // Grains & noodles (dry / uncooked)
  ['rice-raw', 'White rice (uncooked)', '白米（生）', 365, 7.1, 80, 0.7, [['1 cup', '1杯', 185]], ['jasmine', 'mai', 'rice']],
  ['brown-rice-raw', 'Brown rice (uncooked)', '糙米（生）', 370, 7.9, 77, 2.9, [['1 cup', '1杯', 185]]],
  ['glutinous-rice-raw', 'Glutinous rice (uncooked)', '糯米（生）', 370, 6.8, 81, 0.6, [['1 cup', '1杯', 200]], ['sticky rice', 'no mai']],
  ['egg-noodles-dry', 'Egg noodles (dry)', '蛋麵（乾）', 384, 14, 71, 4.4, [['1 nest', '1個', 50]], ['min']],
  ['wonton-noodles-fresh', 'Fresh wonton noodles', '鮮雲吞麵（生）', 280, 10, 56, 1.5, [['1 portion', '1份', 100]]],
  ['rice-noodles-dry', 'Rice noodles / vermicelli (dry)', '河粉／米粉（乾）', 364, 6, 80, 0.6, [], ['ho fun', 'mai fan', 'vermicelli']],
  ['spaghetti-dry', 'Pasta / macaroni (dry)', '意粉／通粉（乾）', 371, 13, 75, 1.5, [], ['macaroni', 'spaghetti']],
  ['flour', 'Wheat flour', '麵粉', 364, 10, 76, 1, [['1 tbsp', '1湯匙', 8]]],
  ['cornstarch', 'Cornstarch', '粟粉', 381, 0.3, 91, 0.1, [['1 tbsp', '1湯匙', 8]], ['corn starch', 'sok fan']],
  ['potato', 'Potato', '薯仔', 77, 2, 17, 0.1, [['1 medium', '1個', 170]]],
  ['sweet-potato-raw', 'Sweet potato', '番薯', 86, 1.6, 20, 0.1, [['1 medium', '1個', 130]]],
  ['taro', 'Taro', '芋頭', 112, 1.5, 26, 0.2],
  ['lotus-root', 'Lotus root', '蓮藕', 74, 2.6, 17, 0.1],

  // Meat & seafood (raw)
  ['chicken-breast-raw', 'Chicken breast (raw, skinless)', '雞胸肉（生）', 120, 22.5, 0, 2.6, [], ['gai hung']],
  ['chicken-thigh-raw', 'Chicken thigh (raw, skinless)', '雞髀肉（生，去皮）', 121, 19.7, 0, 4.1, [], ['gai bei']],
  ['chicken-thigh-skin-raw', 'Chicken thigh (raw, with skin)', '雞髀（生，連皮）', 221, 16.5, 0, 16.6],
  ['chicken-whole-raw', 'Whole chicken (raw, with skin)', '光雞（生）', 215, 18.6, 0, 15],
  ['chicken-wings-raw', 'Chicken wings (raw)', '雞翼（生）', 191, 17.5, 0, 12.8, [['1 wing', '1隻', 45]], ['gai jik']],
  ['pork-belly-raw', 'Pork belly (raw)', '五花腩（生）', 518, 9.3, 0, 53, [], ['ng faa naam', 'siu juk']],
  ['pork-lean-raw', 'Lean pork / loin (raw)', '瘦肉（生）', 143, 21, 0, 6, [], ['sau juk']],
  ['pork-mince-raw', 'Minced pork (raw)', '免治豬肉（生）', 263, 17, 0, 21, [], ['ground pork', 'minced']],
  ['pork-ribs-raw', 'Pork spare ribs (raw)', '排骨（生）', 277, 15.5, 0, 23.4, [], ['paai gwat']],
  ['beef-lean-raw', 'Lean beef (raw)', '牛肉（瘦，生）', 150, 22, 0, 6.5, [], ['ngau juk', 'steak']],
  ['beef-mince-raw', 'Minced beef (raw, 20% fat)', '免治牛肉（生）', 254, 17.2, 0, 20, [], ['ground beef']],
  ['beef-brisket-raw', 'Beef brisket (raw)', '牛腩（生）', 250, 18, 0, 20, [], ['ngau naam']],
  ['shrimp-raw', 'Shrimp / prawns (raw, peeled)', '蝦仁（生）', 85, 20, 0, 0.5, [], ['haa']],
  ['white-fish-raw', 'White fish fillet (raw)', '魚柳（生）', 82, 18, 0, 0.7, [], ['grouper', 'cod', 'basa']],
  ['salmon-raw', 'Salmon (raw)', '三文魚（生）', 208, 20, 0, 13],
  ['squid-raw', 'Squid (raw)', '魷魚（生）', 92, 15.6, 3.1, 1.4],
  ['crab-raw', 'Crab meat (raw)', '蟹肉（生）', 87, 18, 0, 1.1],
  ['bacalhau-soaked', 'Salt cod, soaked (bacalhau)', '馬介休（已浸水）', 98, 22, 0, 0.7, [], ['bacalhau', 'maa gaai jau']],
  ['lap-cheong', 'Chinese sausage', '臘腸', 480, 17, 12, 40, [['1 sausage', '1條', 40]], ['lap cheong', 'laap coeng']],
  ['egg-raw', 'Egg', '雞蛋', 143, 12.6, 0.7, 9.5, [['1 egg', '1隻', 50]], ['gai daan']],
  ['tofu-firm-raw', 'Firm tofu', '硬豆腐', 144, 15.8, 2.8, 8.7, [['1 block', '1磚', 300]], ['dau fu']],
  ['tofu-silken-raw', 'Silken tofu', '滑豆腐', 55, 4.8, 2.9, 2.7, [['1 box', '1盒', 300]]],

  // Vegetables
  ['bok-choy', 'Bok choy', '白菜', 13, 1.5, 2.2, 0.2, [], ['baak coi', 'pak choi']],
  ['choy-sum-raw', 'Choy sum', '菜心', 20, 2, 3, 0.3, [], ['coi sam']],
  ['gai-lan', 'Chinese broccoli (gai lan)', '芥蘭', 22, 1.1, 3.8, 0.7, [], ['kai lan']],
  ['broccoli', 'Broccoli', '西蘭花', 34, 2.8, 6.6, 0.4],
  ['cabbage', 'Cabbage', '椰菜', 25, 1.3, 5.8, 0.1],
  ['napa-cabbage', 'Napa cabbage', '黃芽白', 16, 1.2, 3.2, 0.2, [], ['wong nga baak']],
  ['spinach', 'Spinach', '菠菜', 23, 2.9, 3.6, 0.4],
  ['carrot', 'Carrot', '甘筍', 41, 0.9, 9.6, 0.2, [['1 medium', '1條', 60]]],
  ['onion', 'Onion', '洋蔥', 40, 1.1, 9.3, 0.1, [['1 medium', '1個', 110]]],
  ['spring-onion', 'Spring onion', '蔥', 32, 1.8, 7.3, 0.2, [['1 stalk', '1條', 15]]],
  ['garlic', 'Garlic', '蒜頭', 149, 6.4, 33, 0.5, [['1 clove', '1粒', 3]]],
  ['ginger', 'Ginger', '薑', 80, 1.8, 18, 0.8, [['1 slice', '1片', 5]]],
  ['tomato', 'Tomato', '番茄', 18, 0.9, 3.9, 0.2, [['1 medium', '1個', 120]]],
  ['cucumber', 'Cucumber', '青瓜', 15, 0.7, 3.6, 0.1],
  ['shiitake-fresh', 'Shiitake mushrooms (fresh)', '鮮冬菇', 34, 2.2, 6.8, 0.5],
  ['shiitake-dried', 'Shiitake mushrooms (dried)', '乾冬菇', 296, 9.6, 75, 1, [['1 mushroom', '1隻', 4]]],
  ['bean-sprouts', 'Bean sprouts', '芽菜', 30, 3, 6, 0.2],
  ['corn', 'Sweet corn kernels', '粟米粒', 86, 3.3, 19, 1.4],
  ['green-beans', 'Green beans', '四季豆', 31, 1.8, 7, 0.2],
  ['bell-pepper', 'Bell pepper', '燈籠椒', 26, 1, 6, 0.3, [['1 pepper', '1個', 120]]],
  ['eggplant', 'Eggplant / aubergine', '茄子', 25, 1, 6, 0.2],
  ['winter-melon', 'Winter melon', '冬瓜', 13, 0.4, 3, 0.2],
  ['red-beans-dry', 'Red beans (dry)', '紅豆（乾）', 329, 20, 63, 0.5],
  ['mung-beans-dry', 'Mung beans (dry)', '綠豆（乾）', 347, 24, 63, 1.2],
  ['peanuts', 'Peanuts', '花生', 567, 26, 16, 49],

  // Fats, sauces, dairy
  ['vegetable-oil', 'Cooking oil (peanut / vegetable)', '食油（花生油／菜油）', 884, 0, 0, 100, [TBSP_OIL], ['oil', 'peanut oil']],
  ['olive-oil', 'Olive oil', '橄欖油', 884, 0, 0, 100, [TBSP_OIL], ['azeite']],
  ['sesame-oil', 'Sesame oil', '麻油', 884, 0, 0, 100, [['1 tsp', '1茶匙', 4.5]]],
  ['butter', 'Butter', '牛油', 717, 0.9, 0.1, 81, [['1 tbsp', '1湯匙', 14]]],
  ['soy-sauce', 'Light soy sauce', '生抽', 53, 8, 4.9, 0.6, [['1 tbsp', '1湯匙', 16]], ['soy sauce', 'saang cau']],
  ['dark-soy-sauce', 'Dark soy sauce', '老抽', 102, 4, 19, 0, [['1 tbsp', '1湯匙', 18]], ['lou cau']],
  ['oyster-sauce', 'Oyster sauce', '蠔油', 51, 1.4, 11, 0.3, [['1 tbsp', '1湯匙', 18]], ['hou jau']],
  ['sugar', 'Sugar', '砂糖', 387, 0, 100, 0, [['1 tsp', '1茶匙', 4], ['1 tbsp', '1湯匙', 12.5]], ['rock sugar']],
  ['shaoxing-wine', 'Shaoxing wine', '紹興酒', 134, 1.6, 4, 0, [['1 tbsp', '1湯匙', 15]], ['cooking wine']],
  ['coconut-milk', 'Coconut milk', '椰奶', 230, 2.3, 6, 24, [['1 can', '1罐', 400]], ['coco']],
  ['milk-raw', 'Milk (full cream)', '鮮奶', 61, 3.2, 4.8, 3.3, [['1 cup', '1杯', 250]], [], 'ml'],
  ['evaporated-milk', 'Evaporated milk', '淡奶', 134, 6.8, 10, 7.6, [['1 tbsp', '1湯匙', 15]]],
  ['condensed-milk', 'Condensed milk', '煉奶', 321, 7.9, 54, 8.7, [['1 tbsp', '1湯匙', 20]]],
  ['cheese', 'Cheddar cheese', '芝士', 403, 25, 1.3, 33, [['1 slice', '1片', 20]]],
]

export const INGREDIENTS: Food[] = R.map(([id, en, zh, kcal, p, c, f, servings = [], aliases = [], unit = 'g']) => ({
  id: 'ing:' + id,
  name: { en, zh },
  category: 'ingredients',
  unit,
  per100: { kcal, protein: p, carbs: c, fat: f },
  servings: servings.map(([sEn, sZh, g]) => ({ label: { en: sEn, zh: sZh }, amount: g })),
  source: 'macau',
  aliases: ['raw', 'ingredient', ...aliases],
}))
