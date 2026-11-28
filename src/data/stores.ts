export type StoreType = 'supermarket' | 'convenience' | 'restaurant' | 'cafe' | 'bakery' | 'chain' | 'pharmacy'

export interface Store {
  id: string
  name: { en: string; zh?: string; pt?: string }
  type: StoreType
  /** default food categories you'll find there (used to suggest foods) */
  categories?: string[]
  note?: string
}

const SUPERMARKET_CATS = ['packaged', 'staples', 'fruit', 'drinks', 'souvenir', 'bakery']
const CVS_CATS = ['packaged', 'chains', 'drinks']

export const STORES: Store[] = [
  // Supermarkets
  { id: 'royal', name: { en: 'Royal Supermarket', zh: '來來超級市場', pt: 'Supermercado Royal' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  { id: 'sanmiu', name: { en: 'San Miu Supermarket', zh: '新苗超級市場', pt: 'Supermercado San Miu' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  { id: 'sengcheong', name: { en: 'Seng Cheong Supermarket', zh: '成昌超級市場' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  { id: '24k', name: { en: '24K Supermarket', zh: '24K 超市' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  { id: 'newyaohan', name: { en: 'New Yaohan', zh: '新八佰伴', pt: 'Nova Yaohan' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  { id: 'wetmarket', name: { en: 'Wet market / local store', zh: '街市／士多', pt: 'Mercado' }, type: 'supermarket', categories: ['staples', 'fruit'] },
  { id: 'aeon', name: { en: 'AEON / Japanese marts', zh: '日式超市' }, type: 'supermarket', categories: SUPERMARKET_CATS },
  // Convenience stores
  { id: 'circlek', name: { en: 'Circle K', zh: 'OK便利店' }, type: 'convenience', categories: CVS_CATS },
  { id: '7eleven', name: { en: '7-Eleven', zh: '7-Eleven 便利店' }, type: 'convenience', categories: CVS_CATS },
  { id: 'cvs-other', name: { en: 'Other convenience store', zh: '其他便利店' }, type: 'convenience', categories: CVS_CATS },
  // Pharmacies (sell snacks, drinks, protein bars)
  { id: 'mannings', name: { en: 'Mannings', zh: '萬寧' }, type: 'pharmacy', categories: ['packaged', 'drinks'] },
  { id: 'watsons', name: { en: 'Watsons', zh: '屈臣氏' }, type: 'pharmacy', categories: ['packaged', 'drinks'] },
  // Souvenir / bakery
  { id: 'koikei', name: { en: 'Koi Kei Bakery', zh: '鉅記餅家', pt: 'Pastelaria Koi Kei' }, type: 'bakery', categories: ['souvenir'] },
  { id: 'choiheongyuen', name: { en: 'Choi Heong Yuen', zh: '咀香園餅家' }, type: 'bakery', categories: ['souvenir'] },
  { id: 'lordstow', name: { en: 'Lord Stow’s Bakery', zh: '安德魯餅店' }, type: 'bakery' },
  { id: 'margaret', name: { en: 'Margaret’s Café e Nata', zh: '瑪嘉烈蛋撻' }, type: 'bakery' },
  // Restaurants & cafés
  { id: 'taileiloikei', name: { en: 'Tai Lei Loi Kei', zh: '大利來記' }, type: 'restaurant' },
  { id: 'wongchikei', name: { en: 'Wong Chi Kei', zh: '黃枝記' }, type: 'restaurant' },
  { id: 'yeeshun', name: { en: 'Leitaria I Son', zh: '義順牛奶公司' }, type: 'restaurant' },
  { id: 'nampeng', name: { en: 'Nam Ping Café', zh: '南屏雅敘' }, type: 'cafe' },
  { id: 'hongkee', name: { en: 'Hon Kee Café (Coloane)', zh: '漢記咖啡' }, type: 'cafe' },
  { id: 'chachaanteng', name: { en: 'Any cha chaan teng', zh: '茶餐廳' }, type: 'restaurant', categories: ['chachaanteng', 'rice', 'noodles', 'drinks'] },
  { id: 'macanese', name: { en: 'Macanese / Portuguese restaurant', zh: '土生葡菜餐廳', pt: 'Restaurante macaense / português' }, type: 'restaurant', categories: ['macanese'] },
  { id: 'dimsum', name: { en: 'Dim sum restaurant', zh: '酒樓', pt: 'Restaurante de dim sum' }, type: 'restaurant', categories: ['dimsum'] },
  { id: 'roastshop', name: { en: 'Roast meat shop', zh: '燒臘店' }, type: 'restaurant', categories: ['rice'] },
  { id: 'streetstall', name: { en: 'Street stall', zh: '街頭小食檔' }, type: 'restaurant', categories: ['street'] },
  // Chains
  { id: 'mcdonalds', name: { en: 'McDonald’s', zh: '麥當勞' }, type: 'chain' },
  { id: 'kfc', name: { en: 'KFC', zh: '肯德基' }, type: 'chain' },
  { id: 'starbucks', name: { en: 'Starbucks', zh: '星巴克' }, type: 'chain' },
  { id: 'pacificcoffee', name: { en: 'Pacific Coffee', zh: 'Pacific Coffee' }, type: 'chain' },
  { id: 'cafedecoral', name: { en: 'Café de Coral', zh: '大家樂' }, type: 'chain', categories: ['chachaanteng', 'rice'] },
  { id: 'fairwood', name: { en: 'Fairwood', zh: '大快活' }, type: 'chain', categories: ['chachaanteng', 'rice'] },
  { id: 'teashop', name: { en: 'Bubble tea shop', zh: '茶飲店' }, type: 'chain', categories: [] },
]

/** explicit food → store links (in addition to category-based suggestions) */
export const FOOD_STORES: Record<string, string[]> = {
  'mo:egg-tart-pt': ['lordstow', 'margaret', 'koikei', 'kfc'],
  'mo:kfc-egg-tart': ['kfc'],
  'mo:pork-chop-bun': ['taileiloikei', 'chachaanteng'],
  'mo:almond-cookie': ['koikei', 'choiheongyuen'],
  'mo:peanut-candy': ['koikei', 'choiheongyuen'],
  'mo:beef-jerky': ['koikei'],
  'mo:pork-jerky': ['koikei'],
  'mo:egg-roll': ['koikei', 'choiheongyuen'],
  'mo:phoenix-roll': ['koikei', 'choiheongyuen'],
  'mo:wonton-noodles': ['wongchikei'],
  'mo:shrimp-roe-noodles': ['wongchikei'],
  'mo:ginger-milk-curd': ['yeeshun'],
  'mo:double-skin-milk': ['yeeshun'],
  'mo:pineapple-bun-butter': ['nampeng', 'hongkee', 'chachaanteng'],
  'mo:milk-tea-hot': ['nampeng', 'hongkee', 'chachaanteng', 'cafedecoral', 'fairwood'],
  'mo:mcd-bigmac': ['mcdonalds'],
  'mo:mcd-nuggets': ['mcdonalds'],
  'mo:mcd-fries-m': ['mcdonalds'],
  'mo:mcd-filet': ['mcdonalds'],
  'mo:kfc-original': ['kfc'],
  'mo:caramel-frappe': ['starbucks', 'pacificcoffee'],
  'mo:latte': ['starbucks', 'pacificcoffee'],
  'mo:americano': ['starbucks', 'pacificcoffee'],
  'mo:onigiri-tuna': ['circlek', '7eleven'],
  'mo:fishball-siumai-cvs': ['circlek', '7eleven'],
  'mo:lo-mai-gai': ['dimsum', 'circlek', '7eleven'],
  'mo:sweet-potato': ['7eleven', 'circlek', 'wetmarket'],
  'mo:bubble-tea': ['teashop'],
  'mo:bubble-tea-less': ['teashop'],
  'mo:fruit-tea': ['teashop'],
  'mo:baked-pork-chop-rice': ['cafedecoral', 'fairwood', 'chachaanteng'],
  'mo:curry-brisket-rice': ['cafedecoral', 'fairwood', 'chachaanteng'],
}

export const STORE_TYPE_META: Record<StoreType, { emoji: string; en: string; zh: string; pt: string }> = {
  supermarket: { emoji: '🛒', en: 'Supermarkets', zh: '超級市場', pt: 'Supermercados' },
  convenience: { emoji: '🏪', en: 'Convenience stores', zh: '便利店', pt: 'Lojas de conveniência' },
  pharmacy: { emoji: '💊', en: 'Pharmacies', zh: '藥房', pt: 'Farmácias' },
  bakery: { emoji: '🥮', en: 'Bakeries & souvenirs', zh: '餅家手信', pt: 'Pastelarias' },
  restaurant: { emoji: '🍽️', en: 'Restaurants', zh: '餐廳', pt: 'Restaurantes' },
  cafe: { emoji: '☕', en: 'Cafés', zh: '咖啡室', pt: 'Cafés' },
  chain: { emoji: '🍔', en: 'Chains', zh: '連鎖店', pt: 'Cadeias' },
}
