// 内置食物库与运动库
// 食物热量以「日常一份」为单位（碗/片/根/个/杯/盒/餐/份等），括号内为约克数/毫升数，方便用户凭直觉估计
// 运动消耗单位：kcal（按每分钟，参考 65kg 成年人，按用户体重折算）

// 分类标签：按食材类型 + 用餐场景划分，便于横向切换查找
export const FOOD_CATEGORIES = [
  '谷薯主食', '肉蛋鱼虾', '豆奶制品', '蔬菜菌菇', '水果',
  '饮品', '坚果零食', '速食正餐', '中式菜肴', '饕餮',
];

// name 名称, unit 日常份量（括号注明约重）, kcal 每份热量, cat 分类, emoji
// 热量为常见做法/普通份量的经验估算，仅供趋势参考；只保留日常高频食物，控制体积避免列表卡顿
export const FOODS = [
  // ===== 谷薯主食 =====
  { id: 'f_rice', name: '米饭', unit: '1碗(约200g)', kcal: 232, cat: '谷薯主食', emoji: '🍚' },
  { id: 'f_brownrice', name: '糙米饭', unit: '1碗(约200g)', kcal: 220, cat: '谷薯主食', emoji: '🍚' },
  { id: 'f_congee', name: '白粥', unit: '1碗(约300g)', kcal: 105, cat: '谷薯主食', emoji: '🥣' },
  { id: 'f_oat', name: '燕麦粥', unit: '1碗(约250g)', kcal: 150, cat: '谷薯主食', emoji: '🥣' },
  { id: 'f_bread', name: '全麦面包', unit: '1片(约30g)', kcal: 78, cat: '谷薯主食', emoji: '🍞' },
  { id: 'f_whitebread', name: '白吐司', unit: '1片(约30g)', kcal: 85, cat: '谷薯主食', emoji: '🍞' },
  { id: 'f_noodle', name: '面条(熟)', unit: '1碗(约200g)', kcal: 220, cat: '谷薯主食', emoji: '🍜' },
  { id: 'f_pasta', name: '意面(熟)', unit: '1盘(约200g)', kcal: 310, cat: '谷薯主食', emoji: '🍝' },
  { id: 'f_ramen', name: '方便面', unit: '1包(约100g)', kcal: 470, cat: '谷薯主食', emoji: '🍜' },
  { id: 'f_dumpling', name: '水饺', unit: '10个(约250g)', kcal: 400, cat: '谷薯主食', emoji: '🥟' },
  { id: 'f_bun', name: '馒头', unit: '1个(约100g)', kcal: 223, cat: '谷薯主食', emoji: '🥟' },
  { id: 'f_baozi', name: '肉包子', unit: '1个(约100g)', kcal: 227, cat: '谷薯主食', emoji: '🥟' },
  { id: 'f_sweetpotato', name: '红薯', unit: '1个(约200g)', kcal: 172, cat: '谷薯主食', emoji: '🍠' },
  { id: 'f_potato', name: '土豆', unit: '1个(约150g)', kcal: 115, cat: '谷薯主食', emoji: '🥔' },
  { id: 'f_corn', name: '玉米', unit: '1根(约150g)', kcal: 150, cat: '谷薯主食', emoji: '🌽' },
  { id: 'f_taro', name: '芋头', unit: '1个(约150g)', kcal: 135, cat: '谷薯主食', emoji: '🍠' },
  { id: 'f_pumpkin', name: '南瓜', unit: '1份(约200g)', kcal: 46, cat: '谷薯主食', emoji: '🎃' },

  // ===== 肉蛋鱼虾 =====
  { id: 'f_chicken', name: '鸡胸肉', unit: '1份(约150g)', kcal: 200, cat: '肉蛋鱼虾', emoji: '🍗' },
  { id: 'f_chickenleg', name: '鸡腿(去皮)', unit: '1个(约120g)', kcal: 190, cat: '肉蛋鱼虾', emoji: '🍗' },
  { id: 'f_chickenwing', name: '鸡翅', unit: '2个(约100g)', kcal: 220, cat: '肉蛋鱼虾', emoji: '🍗' },
  { id: 'f_duck', name: '鸭肉', unit: '1份(约120g)', kcal: 240, cat: '肉蛋鱼虾', emoji: '🦆' },
  { id: 'f_beef', name: '瘦牛肉', unit: '1份(约120g)', kcal: 206, cat: '肉蛋鱼虾', emoji: '🥩' },
  { id: 'f_beefsteak', name: '牛排', unit: '1块(约200g)', kcal: 400, cat: '肉蛋鱼虾', emoji: '🥩' },
  { id: 'f_pork', name: '瘦猪肉', unit: '1份(约120g)', kcal: 190, cat: '肉蛋鱼虾', emoji: '🥩' },
  { id: 'f_porkbelly', name: '五花肉', unit: '1份(约100g)', kcal: 395, cat: '肉蛋鱼虾', emoji: '🥩' },
  { id: 'f_lamb', name: '羊肉', unit: '1份(约120g)', kcal: 230, cat: '肉蛋鱼虾', emoji: '🍖' },
  { id: 'f_ham', name: '火腿', unit: '2片(约60g)', kcal: 90, cat: '肉蛋鱼虾', emoji: '🥓' },
  { id: 'f_sausage', name: '香肠', unit: '1根(约80g)', kcal: 250, cat: '肉蛋鱼虾', emoji: '🌭' },
  { id: 'f_egg', name: '鸡蛋', unit: '1个(约50g)', kcal: 72, cat: '肉蛋鱼虾', emoji: '🥚' },
  { id: 'f_eggwhite', name: '蛋白', unit: '1个(约30g)', kcal: 16, cat: '肉蛋鱼虾', emoji: '🥚' },
  { id: 'f_fish', name: '清蒸鱼', unit: '1份(约150g)', kcal: 165, cat: '肉蛋鱼虾', emoji: '🐟' },
  { id: 'f_salmon', name: '三文鱼', unit: '1份(约120g)', kcal: 250, cat: '肉蛋鱼虾', emoji: '🐟' },
  { id: 'f_tuna', name: '金枪鱼(水浸)', unit: '1罐(约80g)', kcal: 110, cat: '肉蛋鱼虾', emoji: '🥫' },
  { id: 'f_shrimp', name: '虾仁', unit: '1份(约120g)', kcal: 119, cat: '肉蛋鱼虾', emoji: '🦐' },
  { id: 'f_crab', name: '螃蟹', unit: '1只(约200g)', kcal: 180, cat: '肉蛋鱼虾', emoji: '🦀' },

  // ===== 豆奶制品 =====
  { id: 'f_tofu', name: '北豆腐', unit: '1盒(约300g)', kcal: 240, cat: '豆奶制品', emoji: '🧊' },
  { id: 'f_tofu_soft', name: '嫩豆腐', unit: '1盒(约300g)', kcal: 150, cat: '豆奶制品', emoji: '🧊' },
  { id: 'f_drytofu', name: '豆腐干', unit: '1块(约50g)', kcal: 70, cat: '豆奶制品', emoji: '🧊' },
  { id: 'f_edamame', name: '毛豆', unit: '1份(约150g)', kcal: 190, cat: '豆奶制品', emoji: '🫛' },
  { id: 'f_soymilk', name: '豆浆(无糖)', unit: '1杯(约300ml)', kcal: 90, cat: '豆奶制品', emoji: '🥛' },
  { id: 'f_milk', name: '牛奶', unit: '1盒(约250ml)', kcal: 135, cat: '豆奶制品', emoji: '🥛' },
  { id: 'f_skimmilk', name: '脱脂牛奶', unit: '1盒(约250ml)', kcal: 85, cat: '豆奶制品', emoji: '🥛' },
  { id: 'f_yogurt', name: '无糖酸奶', unit: '1杯(约200g)', kcal: 144, cat: '豆奶制品', emoji: '🥛' },
  { id: 'f_cheese', name: '奶酪', unit: '1片(约20g)', kcal: 70, cat: '豆奶制品', emoji: '🧀' },

  // ===== 蔬菜菌菇 =====
  { id: 'f_broccoli', name: '西兰花', unit: '1份(约150g)', kcal: 54, cat: '蔬菜菌菇', emoji: '🥦' },
  { id: 'f_salad', name: '沙拉(无酱)', unit: '1份(约150g)', kcal: 38, cat: '蔬菜菌菇', emoji: '🥗' },
  { id: 'f_tomato', name: '番茄', unit: '1个(约200g)', kcal: 36, cat: '蔬菜菌菇', emoji: '🍅' },
  { id: 'f_cucumber', name: '黄瓜', unit: '1根(约200g)', kcal: 32, cat: '蔬菜菌菇', emoji: '🥒' },
  { id: 'f_spinach', name: '菠菜', unit: '1份(约150g)', kcal: 35, cat: '蔬菜菌菇', emoji: '🥬' },
  { id: 'f_lettuce', name: '生菜', unit: '1份(约150g)', kcal: 24, cat: '蔬菜菌菇', emoji: '🥬' },
  { id: 'f_cabbage', name: '卷心菜', unit: '1份(约200g)', kcal: 44, cat: '蔬菜菌菇', emoji: '🥬' },
  { id: 'f_carrot', name: '胡萝卜', unit: '1根(约100g)', kcal: 41, cat: '蔬菜菌菇', emoji: '🥕' },
  { id: 'f_mushroom', name: '香菇', unit: '1份(约100g)', kcal: 34, cat: '蔬菜菌菇', emoji: '🍄' },
  { id: 'f_enoki', name: '金针菇', unit: '1份(约100g)', kcal: 32, cat: '蔬菜菌菇', emoji: '🍄' },
  { id: 'f_woodear', name: '木耳(泡发)', unit: '1份(约100g)', kcal: 27, cat: '蔬菜菌菇', emoji: '🍄' },
  { id: 'f_pepper', name: '青椒', unit: '1个(约100g)', kcal: 22, cat: '蔬菜菌菇', emoji: '🫑' },
  { id: 'f_onion', name: '洋葱', unit: '1个(约150g)', kcal: 60, cat: '蔬菜菌菇', emoji: '🧅' },
  { id: 'f_eggplant', name: '茄子', unit: '1个(约200g)', kcal: 46, cat: '蔬菜菌菇', emoji: '🍆' },
  { id: 'f_celery', name: '芹菜', unit: '1份(约150g)', kcal: 24, cat: '蔬菜菌菇', emoji: '🥬' },
  { id: 'f_chives', name: '韭菜', unit: '1份(约100g)', kcal: 30, cat: '蔬菜菌菇', emoji: '🌿' },
  { id: 'f_kelp', name: '海带', unit: '1份(约100g)', kcal: 43, cat: '蔬菜菌菇', emoji: '🌿' },
  { id: 'f_greenbean', name: '四季豆', unit: '1份(约150g)', kcal: 45, cat: '蔬菜菌菇', emoji: '🫛' },
  { id: 'f_peas', name: '豌豆', unit: '1份(约100g)', kcal: 81, cat: '蔬菜菌菇', emoji: '🫛' },

  // ===== 水果 =====
  { id: 'f_apple', name: '苹果', unit: '1个(约200g)', kcal: 104, cat: '水果', emoji: '🍎' },
  { id: 'f_banana', name: '香蕉', unit: '1根(约120g)', kcal: 107, cat: '水果', emoji: '🍌' },
  { id: 'f_orange', name: '橙子', unit: '1个(约200g)', kcal: 94, cat: '水果', emoji: '🍊' },
  { id: 'f_blueberry', name: '蓝莓', unit: '1盒(约125g)', kcal: 71, cat: '水果', emoji: '🫐' },
  { id: 'f_grape', name: '葡萄', unit: '1串(约150g)', kcal: 105, cat: '水果', emoji: '🍇' },
  { id: 'f_watermelon', name: '西瓜', unit: '1块(约300g)', kcal: 90, cat: '水果', emoji: '🍉' },
  { id: 'f_strawberry', name: '草莓', unit: '1盒(约200g)', kcal: 64, cat: '水果', emoji: '🍓' },
  { id: 'f_kiwi', name: '猕猴桃', unit: '1个(约80g)', kcal: 49, cat: '水果', emoji: '🥝' },
  { id: 'f_mango', name: '芒果', unit: '1个(约200g)', kcal: 130, cat: '水果', emoji: '🥭' },
  { id: 'f_pineapple', name: '菠萝', unit: '1块(约150g)', kcal: 75, cat: '水果', emoji: '🍍' },
  { id: 'f_pear', name: '梨', unit: '1个(约200g)', kcal: 100, cat: '水果', emoji: '🍐' },
  { id: 'f_peach', name: '桃子', unit: '1个(约150g)', kcal: 72, cat: '水果', emoji: '🍑' },
  { id: 'f_lemon', name: '柠檬', unit: '1个(约100g)', kcal: 35, cat: '水果', emoji: '🍋' },
  { id: 'f_grapefruit', name: '西柚', unit: '1个(约200g)', kcal: 66, cat: '水果', emoji: '🍊' },
  { id: 'f_avocado', name: '牛油果', unit: '1个(约150g)', kcal: 240, cat: '水果', emoji: '🥑' },
  { id: 'f_cherries', name: '樱桃', unit: '1把(约100g)', kcal: 63, cat: '水果', emoji: '🍒' },
  { id: 'f_dragonfruit', name: '火龙果', unit: '1个(约300g)', kcal: 165, cat: '水果', emoji: '🐉' },

  // ===== 饮品 =====
  { id: 'f_water', name: '白开水', unit: '1杯(约250ml)', kcal: 0, cat: '饮品', emoji: '💧' },
  { id: 'f_tea', name: '清茶(无糖)', unit: '1杯(约250ml)', kcal: 2, cat: '饮品', emoji: '🍵' },
  { id: 'f_coffee', name: '黑咖啡', unit: '1杯(约250ml)', kcal: 2, cat: '饮品', emoji: '☕' },
  { id: 'f_latte', name: '拿铁', unit: '1杯(约350ml)', kcal: 180, cat: '饮品', emoji: '☕' },
  { id: 'f_juice', name: '橙汁', unit: '1杯(约250ml)', kcal: 112, cat: '饮品', emoji: '🧃' },
  { id: 'f_sportsdrink', name: '运动饮料', unit: '1瓶(约500ml)', kcal: 130, cat: '饮品', emoji: '🥤' },
  { id: 'f_coke', name: '可乐', unit: '1杯(约330ml)', kcal: 140, cat: '饮品', emoji: '🥤' },
  { id: 'f_dietcoke', name: '无糖可乐', unit: '1杯(约330ml)', kcal: 0, cat: '饮品', emoji: '🥤' },
  { id: 'f_milktea', name: '奶茶', unit: '1杯(约500ml)', kcal: 350, cat: '饮品', emoji: '🧋' },
  { id: 'f_beer', name: '啤酒', unit: '1罐(约330ml)', kcal: 130, cat: '饮品', emoji: '🍺' },
  { id: 'f_redwine', name: '红酒', unit: '1杯(约150ml)', kcal: 125, cat: '饮品', emoji: '🍷' },
  { id: 'f_liquor', name: '白酒', unit: '1两(约50ml)', kcal: 175, cat: '饮品', emoji: '🥃' },

  // ===== 坚果零食 =====
  { id: 'f_nuts', name: '混合坚果', unit: '1把(约30g)', kcal: 180, cat: '坚果零食', emoji: '🥜' },
  { id: 'f_almond', name: '杏仁', unit: '1把(约30g)', kcal: 175, cat: '坚果零食', emoji: '🥜' },
  { id: 'f_walnut', name: '核桃', unit: '2个(约30g)', kcal: 195, cat: '坚果零食', emoji: '🌰' },
  { id: 'f_cashew', name: '腰果', unit: '1把(约30g)', kcal: 165, cat: '坚果零食', emoji: '🥜' },
  { id: 'f_peanut', name: '花生', unit: '1把(约30g)', kcal: 170, cat: '坚果零食', emoji: '🥜' },
  { id: 'f_pistachio', name: '开心果', unit: '1把(约30g)', kcal: 155, cat: '坚果零食', emoji: '🥜' },
  { id: 'f_chocolate', name: '牛奶巧克力', unit: '1块(约20g)', kcal: 110, cat: '坚果零食', emoji: '🍫' },
  { id: 'f_chips', name: '薯片', unit: '1袋(约50g)', kcal: 270, cat: '坚果零食', emoji: '🥔' },
  { id: 'f_cookie', name: '饼干', unit: '2片(约20g)', kcal: 100, cat: '坚果零食', emoji: '🍪' },
  { id: 'f_cake', name: '蛋糕', unit: '1块(约100g)', kcal: 350, cat: '坚果零食', emoji: '🍰' },
  { id: 'f_icecream', name: '冰淇淋', unit: '1个(约100g)', kcal: 200, cat: '坚果零食', emoji: '🍦' },
  { id: 'f_popsicle', name: '雪糕', unit: '1根(约70g)', kcal: 110, cat: '坚果零食', emoji: '🍧' },
  { id: 'f_popcorn', name: '爆米花', unit: '1份(约50g)', kcal: 190, cat: '坚果零食', emoji: '🍿' },
  { id: 'f_seaweed', name: '海苔', unit: '1包(约10g)', kcal: 35, cat: '坚果零食', emoji: '🍥' },
  { id: 'f_honey', name: '蜂蜜', unit: '1勺(约20g)', kcal: 60, cat: '坚果零食', emoji: '🍯' },

  // ===== 速食正餐 =====
  { id: 'f_hamburger', name: '汉堡', unit: '1个(约200g)', kcal: 550, cat: '速食正餐', emoji: '🍔' },
  { id: 'f_pizza', name: '披萨', unit: '1块(约100g)', kcal: 285, cat: '速食正餐', emoji: '🍕' },
  { id: 'f_friedchicken', name: '炸鸡', unit: '1块(约100g)', kcal: 300, cat: '速食正餐', emoji: '🍗' },
  { id: 'f_fries', name: '薯条', unit: '中份(约150g)', kcal: 340, cat: '速食正餐', emoji: '🍟' },
  { id: 'f_sushi', name: '寿司', unit: '1份(6贯,约180g)', kcal: 250, cat: '速食正餐', emoji: '🍣' },
  { id: 'f_hotpot', name: '火锅(清汤)', unit: '1餐(约500g)', kcal: 600, cat: '速食正餐', emoji: '🍲' },
  { id: 'f_hotpot_spicy', name: '火锅(麻辣)', unit: '1餐(约500g)', kcal: 900, cat: '速食正餐', emoji: '🍲' },
  { id: 'f_bbq', name: '烧烤', unit: '1餐(约500g)', kcal: 800, cat: '速食正餐', emoji: '🍢' },
  { id: 'f_homeMeal', name: '家常便饭', unit: '1餐(约500g)', kcal: 650, cat: '速食正餐', emoji: '🍱' },
  { id: 'f_subway', name: '三明治', unit: '1个(约200g)', kcal: 350, cat: '速食正餐', emoji: '🥪' },
  { id: 'f_friedrice', name: '蛋炒饭', unit: '1盘(约300g)', kcal: 500, cat: '速食正餐', emoji: '🍚' },
  { id: 'f_noodlesoup', name: '汤面', unit: '1碗(约400g)', kcal: 450, cat: '速食正餐', emoji: '🍜' },
  { id: 'f_salad_dressing', name: '沙拉(含酱)', unit: '1份(约200g)', kcal: 220, cat: '速食正餐', emoji: '🥗' },

  // ===== 中式菜肴 =====
  { id: 'f_kungpao', name: '宫保鸡丁', unit: '1份(约250g)', kcal: 480, cat: '中式菜肴', emoji: '🍗' },
  { id: 'f_redbraised', name: '红烧肉', unit: '1份(约200g)', kcal: 650, cat: '中式菜肴', emoji: '🥩' },
  { id: 'f_mapo', name: '麻婆豆腐', unit: '1份(约250g)', kcal: 350, cat: '中式菜肴', emoji: '🌶️' },
  { id: 'f_tomatoegg', name: '番茄炒蛋', unit: '1份(约250g)', kcal: 320, cat: '中式菜肴', emoji: '🍅' },
  { id: 'f_sweet_sour', name: '糖醋排骨', unit: '1份(约200g)', kcal: 550, cat: '中式菜肴', emoji: '🍖' },
  { id: 'f_yuxiang', name: '鱼香肉丝', unit: '1份(约250g)', kcal: 450, cat: '中式菜肴', emoji: '🥩' },
  { id: 'f_braisedfish', name: '红烧鱼', unit: '1份(约250g)', kcal: 380, cat: '中式菜肴', emoji: '🐟' },
  { id: 'f_chickensoup', name: '鸡汤', unit: '1碗(约300ml)', kcal: 180, cat: '中式菜肴', emoji: '🍲' },
  { id: 'f_tomatosoup', name: '番茄蛋汤', unit: '1碗(约300ml)', kcal: 90, cat: '中式菜肴', emoji: '🍲' },
  { id: 'f_cucumbersalad', name: '拍黄瓜', unit: '1份(约200g)', kcal: 80, cat: '中式菜肴', emoji: '🥒' },
  { id: 'f_coldnoodle', name: '凉面', unit: '1碗(约250g)', kcal: 400, cat: '中式菜肴', emoji: '🍜' },
  { id: 'f_friednoodle', name: '炒面', unit: '1盘(约300g)', kcal: 550, cat: '中式菜肴', emoji: '🍜' },
  { id: 'f_drybean', name: '干煸四季豆', unit: '1份(约200g)', kcal: 260, cat: '中式菜肴', emoji: '🫛' },
  { id: 'f_porkcabbage', name: '手撕包菜', unit: '1份(约200g)', kcal: 180, cat: '中式菜肴', emoji: '🥬' },
  { id: 'f_steamedegg', name: '蒸蛋羹', unit: '1份(约200g)', kcal: 130, cat: '中式菜肴', emoji: '🥚' },
  { id: 'f_luwei', name: '卤味拼盘', unit: '1份(约200g)', kcal: 350, cat: '中式菜肴', emoji: '🍢' },
  { id: 'f_frieddumpling', name: '煎饺', unit: '8个(约200g)', kcal: 480, cat: '中式菜肴', emoji: '🥟' },

  // ===== 饕餮 =====
  // 自助餐、大席等一次吃得很多的情况，按「一整餐」估算，可继续用份数叠加
  { id: 'f_feast', name: '饕餮盛宴', unit: '1餐(约1500g)', kcal: 2000, cat: '饕餮', emoji: '🍽️' },
];

export const EXERCISE_CATEGORIES = ['有氧', '力量', '日常', '球类', '其他'];

// 运动能耗依据 MET：kcal = MET × 体重(kg) × 时长(h)
// met 参考 2024 Compendium of Physical Activities / 中国成年人身体活动能量消耗参考值；
// weightAlpha 表示体重敏感度：1=负重移动完全线性，0=固定阻力/核心/柔韧基本无关，中间值=部分相关。
// rate 为 65kg 参考体重下每分钟 kcal，仅作兼容与展示基准。
export const EXERCISES = [
  { id: 'e_walk', name: '散步', unit: '分钟', rate: 3.8, met: 3.5, weightAlpha: 1, cat: '日常', emoji: '🚶' },
  { id: 'e_briskwalk', name: '快走', unit: '分钟', rate: 4.9, met: 4.5, weightAlpha: 1, cat: '有氧', emoji: '🚶‍♂️' },
  { id: 'e_run', name: '跑步', unit: '分钟', rate: 9.8, met: 9.0, weightAlpha: 1, cat: '有氧', emoji: '🏃' },
  { id: 'e_jog', name: '慢跑', unit: '分钟', rate: 7.6, met: 7.0, weightAlpha: 1, cat: '有氧', emoji: '🏃‍♀️' },
  { id: 'e_cycle', name: '骑行', unit: '分钟', rate: 7.4, met: 6.8, weightAlpha: 0.7, cat: '有氧', emoji: '🚴' },
  { id: 'e_swim', name: '游泳', unit: '分钟', rate: 7.6, met: 7.0, weightAlpha: 0.7, cat: '有氧', emoji: '🏊' },
  { id: 'e_rope', name: '跳绳', unit: '分钟', rate: 11.9, met: 11.0, weightAlpha: 1, cat: '有氧', emoji: '🪢' },
  { id: 'e_elliptical', name: '椭圆机', unit: '分钟', rate: 5.4, met: 5.0, weightAlpha: 0.8, cat: '有氧', emoji: '🏋️' },
  { id: 'e_hiit', name: 'HIIT', unit: '分钟', rate: 9.8, met: 9.0, weightAlpha: 1, cat: '有氧', emoji: '🔥' },
  { id: 'e_strength', name: '力量训练', unit: '分钟', rate: 5.4, met: 5.0, weightAlpha: 0.5, cat: '力量', emoji: '💪' },
  { id: 'e_pushup', name: '俯卧撑', unit: '分钟', rate: 6.0, met: 5.5, weightAlpha: 0.6, cat: '力量', emoji: '🤸' },
  { id: 'e_plank', name: '平板支撑', unit: '分钟', rate: 3.0, met: 2.8, weightAlpha: 0.6, cat: '力量', emoji: '🧘' },
  { id: 'e_yoga', name: '瑜伽', unit: '分钟', rate: 2.7, met: 2.5, weightAlpha: 0.25, cat: '力量', emoji: '🧘‍♀️' },
  { id: 'e_stairs', name: '爬楼梯', unit: '分钟', rate: 9.1, met: 8.4, weightAlpha: 1, cat: '日常', emoji: '🪜' },
  { id: 'e_housework', name: '家务', unit: '分钟', rate: 3.6, met: 3.3, weightAlpha: 0.8, cat: '日常', emoji: '🧹' },
  { id: 'e_basketball', name: '篮球', unit: '分钟', rate: 8.7, met: 8.0, weightAlpha: 1, cat: '球类', emoji: '🏀' },
  { id: 'e_badminton', name: '羽毛球', unit: '分钟', rate: 5.5, met: 5.1, weightAlpha: 0.9, cat: '球类', emoji: '🏸' },
  { id: 'e_football', name: '足球', unit: '分钟', rate: 8.3, met: 7.7, weightAlpha: 1, cat: '球类', emoji: '⚽' },
  { id: 'e_tennis', name: '网球', unit: '分钟', rate: 7.2, met: 6.6, weightAlpha: 0.9, cat: '球类', emoji: '🎾' },
  { id: 'e_pingpong', name: '乒乓球', unit: '分钟', rate: 4.6, met: 4.2, weightAlpha: 0.6, cat: '球类', emoji: '🏓' },
  { id: 'e_dance', name: '跳舞', unit: '分钟', rate: 6.0, met: 5.5, weightAlpha: 0.9, cat: '其他', emoji: '💃' },
];

// 根据 id 查食物 / 运动（含用户自定义项，由调用方传入额外列表）
export const getFood = (id, extra = []) => FOODS.find((f) => f.id === id) || extra.find((f) => f.id === id);
export const getExercise = (id, extra = []) => EXERCISES.find((e) => e.id === id) || extra.find((e) => e.id === id);
