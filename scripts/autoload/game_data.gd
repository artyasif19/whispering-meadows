extends Node

const MAP_W := 64
const MAP_H := 48
const TILE_PX := 96

const ZONE_NAMES := {
	"farm": "Whispering Farmstead",
	"pond": "Lotus Blossom Pond",
	"river": "Willowbend River & Bridges",
	"village": "Meadowbrook Square",
	"forest": "Whispering Pine Woods",
	"mountain": "Suncrest Mountain Quarry",
	"lake": "Lantern Lake",
}

const TOOL_ORDER := [
	"hoe",
	"watering_can",
	"seeds",
	"axe",
	"pickaxe",
	"scythe",
	"fishing_rod",
	"torch",
	"hand",
]

const TOOL_LABELS := {
	"hoe": "Hoe",
	"watering_can": "Water Can",
	"seeds": "Seeds",
	"axe": "Axe",
	"pickaxe": "Pickaxe",
	"scythe": "Scythe",
	"fishing_rod": "Rod",
	"torch": "Fire Torch",
	"hand": "Hand",
}

# Tile IDs matching terrain_atlas.png (8 cols x 2 rows)
enum TileId {
	GRASS = 0,
	FLOWER_GRASS = 1,
	DIRT = 2,
	TILLED = 3,
	WATERED = 4,
	PATH = 5,
	ROAD = 6,
	COBBLE = 7,
	BRIDGE = 8,
	WATER = 9,
	DEEP_WATER = 10,
	SAND = 11,
	FOREST_FLOOR = 12,
	MOUNTAIN_FLOOR = 13,
	CLIFF = 14,
	WINTER_SNOW = 15,
}

const CROPS := {
	"carrot": {
		"name": "Carrot",
		"seed_id": "seed_carrot",
		"row": 0,
		"seasons": ["Summer", "Winter"],
		"growth_days": 2,
		"sell_price": 44,
		"seed_price": 16,
	},
	"sunflower": {
		"name": "Sunflower",
		"seed_id": "seed_sunflower",
		"row": 1,
		"seasons": ["Summer"],
		"growth_days": 2,
		"sell_price": 64,
		"seed_price": 22,
	},
	"strawberry": {
		"name": "Strawberry",
		"seed_id": "seed_strawberry",
		"row": 2,
		"seasons": ["Summer"],
		"growth_days": 3,
		"sell_price": 88,
		"seed_price": 30,
	},
	"tomato": {
		"name": "Tomato",
		"seed_id": "seed_tomato",
		"row": 3,
		"seasons": ["Summer"],
		"growth_days": 3,
		"sell_price": 72,
		"seed_price": 26,
	},
	"corn": {
		"name": "Golden Corn",
		"seed_id": "seed_corn",
		"row": 4,
		"seasons": ["Summer"],
		"growth_days": 4,
		"sell_price": 96,
		"seed_price": 32,
	},
	"watermelon": {
		"name": "Watermelon",
		"seed_id": "seed_watermelon",
		"row": 5,
		"seasons": ["Summer"],
		"growth_days": 4,
		"sell_price": 145,
		"seed_price": 52,
	},
	"snowdrop": {
		"name": "Snowdrop Herb",
		"seed_id": "seed_snowdrop",
		"row": 6,
		"seasons": ["Winter"],
		"growth_days": 2,
		"sell_price": 82,
		"seed_price": 28,
	},
	"hearth_radish": {
		"name": "Hearth Radish",
		"seed_id": "seed_hearth_radish",
		"row": 7,
		"seasons": ["Winter"],
		"growth_days": 3,
		"sell_price": 94,
		"seed_price": 34,
	},
}

const ITEMS := {
	"seed_carrot": {"name": "Carrot Seeds", "cat": "seed", "crop": "carrot", "buy": 16, "sell": 8, "desc": "Fast-growing all-season crisp carrots (2 days)."},
	"seed_sunflower": {"name": "Sunflower Seeds", "cat": "seed", "crop": "sunflower", "buy": 22, "sell": 11, "desc": "Bright golden Cozy Grove summer blooms (2 days)."},
	"seed_strawberry": {"name": "Strawberry Seeds", "cat": "seed", "crop": "strawberry", "buy": 30, "sell": 15, "desc": "Sweet red summer berries (3 days)."},
	"seed_tomato": {"name": "Tomato Seeds", "cat": "seed", "crop": "tomato", "buy": 26, "sell": 13, "desc": "Plump sun-ripened vine tomatoes (3 days)."},
	"seed_corn": {"name": "Golden Corn Seeds", "cat": "seed", "crop": "corn", "buy": 32, "sell": 16, "desc": "Tall golden farmstead stalks (4 days)."},
	"seed_watermelon": {"name": "Watermelon Seeds", "cat": "seed", "crop": "watermelon", "buy": 52, "sell": 26, "desc": "Prize summer orchard melons (4 days)."},
	"seed_snowdrop": {"name": "Snowdrop Herb Seeds", "cat": "seed", "crop": "snowdrop", "buy": 28, "sell": 14, "desc": "Frost-hardy winter blooms (2 days)."},
	"seed_hearth_radish": {"name": "Hearth Radish Seeds", "cat": "seed", "crop": "hearth_radish", "buy": 34, "sell": 17, "desc": "Warm winter soup radishes (3 days)."},
	"carrot": {"name": "Carrot", "cat": "crop", "sell": 44, "energy": 18, "desc": "Crisp orange farmstead carrot."},
	"sunflower": {"name": "Sunflower", "cat": "crop", "sell": 64, "energy": 0, "desc": "Warm sunlit blossom."},
	"strawberry": {"name": "Strawberry", "cat": "crop", "sell": 88, "energy": 25, "desc": "Fragrant summer berry."},
	"tomato": {"name": "Tomato", "cat": "crop", "sell": 72, "energy": 20, "desc": "Juicy heirloom vine tomato."},
	"corn": {"name": "Golden Corn", "cat": "crop", "sell": 96, "energy": 24, "desc": "Sweet golden ear of corn."},
	"watermelon": {"name": "Watermelon", "cat": "crop", "sell": 145, "energy": 45, "desc": "Big refreshing summer melon."},
	"snowdrop": {"name": "Snowdrop Herb", "cat": "crop", "sell": 82, "energy": 16, "desc": "Frost-silvered aromatic herb."},
	"hearth_radish": {"name": "Hearth Radish", "cat": "crop", "sell": 94, "energy": 28, "desc": "Warm spicy winter root."},
	"wood": {"name": "Timber Wood", "cat": "material", "sell": 12, "buy": 24, "desc": "Sturdy wood chopped from valley trees."},
	"stone": {"name": "Field Stone", "cat": "material", "sell": 10, "buy": 22, "desc": "Stone cleared or quarried from boulders."},
	"fiber": {"name": "Meadow Fiber", "cat": "material", "sell": 8, "desc": "Silky grass fiber used for crafting & ropes."},
	"coal": {"name": "Hearth Coal", "cat": "ore", "sell": 16, "buy": 32, "desc": "Fuel for forging bars & winter lanterns."},
	"iron_ore": {"name": "Iron Ore", "cat": "ore", "sell": 26, "desc": "Mountain quarry ore refined at the Stone Grinder."},
	"quartz": {"name": "Echo Quartz", "cat": "ore", "sell": 48, "desc": "Pastel mountain crystal."},
	"stone_flour": {"name": "Polished Mortar", "cat": "refined", "sell": 28, "desc": "Ground fine mortar from the Grinder Mill."},
	"iron_bar": {"name": "Refined Iron Bar", "cat": "refined", "sell": 82, "desc": "Forged metal bar from Mountain Ore."},
	"cut_quartz": {"name": "Cut Lotus Gem", "cat": "refined", "sell": 145, "desc": "Gleaming pastel jewel polished at Suncrest Mill."},
	"wild_berry": {"name": "Wild Berries", "cat": "forage", "sell": 22, "energy": 18, "desc": "Plucked fresh from hedgerow bushes."},
	"wild_flower": {"name": "Meadow Blossom", "cat": "forage", "sell": 24, "energy": 0, "desc": "Bright pasture bloom loved by villagers."},
	"herb": {"name": "Pine Thyme", "cat": "forage", "sell": 26, "energy": 14, "desc": "Fragrant mountain culinary herb."},
	"egg": {"name": "Farm Egg", "cat": "animal_product", "sell": 36, "energy": 16, "desc": "Speckled morning egg."},
	"milk": {"name": "Fresh Milk", "cat": "animal_product", "sell": 68, "energy": 26, "desc": "Creamy cow milk from the Red Barn."},
	"fish_guppy": {"name": "Lotus Guppy", "cat": "fish", "sell": 35, "energy": 14, "desc": "Tiny pastel fish from the Lotus Pond."},
	"fish_trout": {"name": "Willowbend Trout", "cat": "fish", "sell": 68, "energy": 24, "desc": "Silver river trout."},
	"fish_koi": {"name": "Golden Lantern Koi", "cat": "fish", "sell": 135, "energy": 32, "desc": "Rare glowing Lantern Lake koi."},
	"honey_bread": {"name": "Honey Loaf", "cat": "food", "buy": 65, "sell": 48, "energy": 55, "desc": "Warm crusty bread from Mabel's Bakery."},
	"berry_tart": {"name": "Berry Tart", "cat": "food", "buy": 90, "sell": 68, "energy": 75, "desc": "Sweet hedgerow berry cottage pastry."},
	"carrot_soup": {"name": "Sunlit Carrot Soup", "cat": "food", "buy": 115, "sell": 92, "energy": 80, "desc": "Velvety home-cooked potage (+80 Energy)."},
	"sunflower_salad": {"name": "Meadow Salad", "cat": "food", "buy": 130, "sell": 105, "energy": 90, "desc": "Fresh sunflower blossom greens (+90 Energy)."},
	"cocoa_mug": {"name": "Spiced Winter Cocoa", "cat": "food", "buy": 95, "sell": 76, "energy": 85, "desc": "Steaming winter cocoa mug (+85 Energy)."},
	"furn_lamp": {"name": "Amber Lamp", "cat": "furniture", "buy": 130, "sell": 65, "furn": "lamp", "desc": "Warm cozy lamp for your Farmhouse."},
	"furn_radio": {"name": "1965 Vintage Radio", "cat": "furniture", "buy": 240, "sell": 120, "furn": "retro_radio", "desc": "Walnut mid-century radio playing acoustic tunes."},
	"furn_sofa": {"name": "Pastel Cozy Sofa", "cat": "furniture", "buy": 250, "sell": 125, "furn": "sofa", "desc": "Soft cushioned cottage sofa."},
	"furn_bookshelf": {"name": "Story Bookshelf", "cat": "furniture", "buy": 200, "sell": 100, "furn": "bookshelf", "desc": "Oak shelf packed with almanacs."},
}

const SHOP_STOCK := {
	"general": ["seed_carrot", "seed_sunflower", "seed_strawberry", "seed_tomato", "seed_corn", "seed_watermelon", "seed_snowdrop", "seed_hearth_radish"],
	"bakery": ["honey_bread", "berry_tart", "carrot_soup", "sunflower_salad", "cocoa_mug"],
	"carpenter": ["wood", "stone", "furn_lamp", "furn_radio", "furn_sofa", "furn_bookshelf"],
	"blacksmith": ["coal", "wood", "stone"],
}

const COOKING_RECIPES := [
	{"id": "cook_carrot_soup", "item": "carrot_soup", "name": "Sunlit Carrot Soup", "desc": "2 Carrots + 1 Milk (+80 Energy)", "ingredients": {"carrot": 2, "milk": 1}},
	{"id": "cook_berry_tart", "item": "berry_tart", "name": "Berry Hearth Tart", "desc": "2 Wild Berries + 1 Farm Egg (+75 Energy)", "ingredients": {"wild_berry": 2, "egg": 1}},
	{"id": "cook_sunflower_salad", "item": "sunflower_salad", "name": "Meadow Salad", "desc": "1 Sunflower + 1 Blossom (+90 Energy)", "ingredients": {"sunflower": 1, "wild_flower": 1}},
	{"id": "cook_cocoa", "item": "cocoa_mug", "name": "Spiced Winter Cocoa", "desc": "1 Milk + 1 Wild Berry (+85 Energy)", "ingredients": {"milk": 1, "wild_berry": 1}},
]

const GRINDER_RECIPES := [
	{"id": "grind_stone", "name": "Grind Polished Mortar", "in": {"stone": 4}, "out": "stone_flour", "out_qty": 2},
	{"id": "grind_iron", "name": "Refine Iron Bar", "in": {"iron_ore": 3, "coal": 1}, "out": "iron_bar", "out_qty": 1},
	{"id": "grind_quartz", "name": "Polish Lotus Gem", "in": {"quartz": 2}, "out": "cut_quartz", "out_qty": 1},
]

const NPCS := [
	{"id": "mira", "idx": 0, "name": "Mira", "role": "General Shopkeeper", "home": "Clover General Store", "shop": "general", "fav": ["carrot_soup", "sunflower"], "greeting": "Welcome to Clover General Store! Check my counter anytime for seasonal seeds and supplies.", "lines": ["Summer seeds thrive in sunlight; Snowdrop & Hearth Radish grow right through Winter snow!", "Press I anytime to open your Backpack, or click soil to till & plant!"], "x": 40.5, "y": 21.0, "night_x": 45.0, "night_y": 25.5},
	{"id": "rowan", "idx": 1, "name": "Rowan", "role": "Veteran Farmer & Mentor", "home": "Whispering Orchard", "shop": "", "fav": ["carrot", "honey_bread"], "greeting": "Good morning! Use your Hoe on any open Farmstead grass, drop in seeds, water daily, and rest in your Farmhouse bed.", "lines": ["Till ground -> Plant Seed -> Water Crop -> Advance Day -> Harvest!", "You can store stacks inside your Farmhouse Oak Chest or cook warm soup on the stove."], "x": 22.0, "y": 17.5, "night_x": 46.5, "night_y": 26.2},
	{"id": "elio", "idx": 2, "name": "Elio", "role": "Quiet Fisherman", "home": "Lotus Pond Pier", "shop": "", "fav": ["fish_koi", "berry_tart"], "greeting": "The pink lotuses look peaceful today. Cast your Fishing Rod (slot 7) along the pond, river, or lake!", "lines": ["Frogs hop near dusk, and rare Golden Koi swim in Lantern Lake."], "x": 26.5, "y": 26.8, "night_x": 48.0, "night_y": 27.5},
	{"id": "nora", "idx": 3, "name": "Nora", "role": "Village Florist", "home": "Clover General Store", "shop": "general", "fav": ["wild_flower", "sunflower"], "greeting": "May your garden overflow with blooms! I help Mira keep flower and crop seeds stocked fresh.", "lines": ["Try Sunflower blooms in Summer or silver Snowdrop herbs in Winter!"], "x": 42.5, "y": 21.4, "night_x": 45.8, "night_y": 27.8},
	{"id": "theo", "idx": 4, "name": "Theo", "role": "Master Carpenter", "home": "Theo's Carpentry Workshop", "shop": "carpenter", "fav": ["wood", "stone_flour"], "greeting": "Building or decorating? Step inside my Carpentry workshop for lamps, retro radios, sofas, and timber!", "lines": ["Every cottage building has a walkable interior and solid walls you never clip through."], "x": 52.0, "y": 29.0, "night_x": 49.2, "night_y": 26.2},
	{"id": "mabel", "idx": 5, "name": "Mabel", "role": "Town Baker", "home": "Honeycrust Bakery", "shop": "bakery", "fav": ["strawberry", "milk"], "greeting": "Warm loaves fresh out of the stone oven! Grab pastry for extra energy on long mining days.", "lines": ["Or you can simmer Carrot Soup right in your own Farmhouse Kitchen!"], "x": 48.5, "y": 21.0, "night_x": 44.2, "night_y": 26.4},
	{"id": "bram", "idx": 6, "name": "Bram", "role": "Blacksmith", "home": "Ember Blacksmith", "shop": "blacksmith", "fav": ["iron_bar", "coal"], "greeting": "Crack mountain boulders north of the river and crush ore at the Stone Grinder Mill!", "lines": ["Refined Iron Bars and Cut Lotus Gems fetch generous coins at the Shipping Bin."], "x": 52.0, "y": 24.5, "night_x": 50.0, "night_y": 27.0},
	{"id": "pippa", "idx": 7, "name": "Pippa", "role": "Livestock Keeper", "home": "Meadow Pasture", "shop": "", "fav": ["corn", "carrot"], "greeting": "Give your dog or cat and barn animals daily pats for fresh eggs, milk, and extra happiness!", "lines": ["Press F anytime to call and pet your companion right beside you."], "x": 24.0, "y": 15.0, "night_x": 47.2, "night_y": 25.0},
	{"id": "arthur", "idx": 8, "name": "Grandpa Arthur", "role": "Vintage Collector", "home": "Meadowbrook Lane", "shop": "", "fav": ["cocoa_mug", "iron_bar"], "greeting": "Hear that 1957 coupe cruising down the road? Good folk, classic engines, and lanterns after dusk.", "lines": ["Light stone braziers with your Fire Torch (slot 8) when twilight arrives!"], "x": 38.5, "y": 24.8, "night_x": 46.0, "night_y": 24.8},
	{"id": "mae", "idx": 9, "name": "Aunt Mae", "role": "Weaver & Storyteller", "home": "Aunt Mae's Ivy Cottage", "shop": "", "fav": ["wild_flower", "cut_quartz"], "greeting": "Come visit my Ivy Cottage south of the plaza whenever you need warm company or woven blankets.", "lines": ["Our valley feels brightest when neighbors gather beneath the night festival lanterns."], "x": 41.0, "y": 36.2, "night_x": 45.2, "night_y": 28.5},
	{"id": "kid_leo", "idx": 10, "name": "Leo", "role": "Village Kid", "home": "Meadowbrook Square", "shop": "", "fav": ["strawberry", "honey_bread"], "greeting": "Bet my red tricycle beats the 1960s bicycle across the wooden river bridge!", "lines": ["At night the square lights up in orange, mint, and coral lanterns!"], "x": 44.0, "y": 27.5, "night_x": 47.6, "night_y": 26.8},
	{"id": "kid_maya", "idx": 11, "name": "Maya", "role": "Village Kid", "home": "Meadowbrook Square", "shop": "", "fav": ["wild_berry", "berry_tart"], "greeting": "Did you see the pink lotuses and frogs jumping near the pond?", "lines": ["You can switch dresses and straw hats inside your Farmhouse wardrobe!"], "x": 46.5, "y": 28.2, "night_x": 48.5, "night_y": 25.8},
	{"id": "kid_sam", "idx": 12, "name": "Sam", "role": "Village Kid", "home": "Meadowbrook Square", "shop": "", "fav": ["carrot", "corn"], "greeting": "Chop woodland apple trees with your Axe and watch the songbirds flutter up!", "lines": ["I love Snowy Winter when every hill turns frosty blue and white."], "x": 43.0, "y": 30.0, "night_x": 44.8, "night_y": 28.0},
	{"id": "kid_lily", "idx": 13, "name": "Lily", "role": "Village Kid", "home": "Meadowbrook Square", "shop": "", "fav": ["wild_flower", "cocoa_mug"], "greeting": "Look at the pretty clouds drifting over your farmhouse roof!", "lines": ["Goodnight torches help guide the vintage cars home after 6:00 PM."], "x": 47.0, "y": 30.2, "night_x": 46.8, "night_y": 28.4},
]

const BUILDINGS := [
	{"id": "farmhouse", "name": "Your Farmhouse", "atlas_col": 0, "atlas_row": 0, "tx": 9.0, "ty": 10.0, "w": 4.5, "h": 4.2, "door_x": 11.2, "door_y": 14.3, "enter": "farmhouse"},
	{"id": "general_store", "name": "Clover General Store", "atlas_col": 1, "atlas_row": 0, "tx": 39.0, "ty": 16.0, "w": 4.5, "h": 4.2, "door_x": 41.2, "door_y": 20.3, "enter": "general_store"},
	{"id": "bakery", "name": "Honeycrust Bakery", "atlas_col": 2, "atlas_row": 0, "tx": 46.0, "ty": 16.0, "w": 4.5, "h": 4.2, "door_x": 48.2, "door_y": 20.3, "enter": "bakery"},
	{"id": "blacksmith", "name": "Ember Blacksmith", "atlas_col": 0, "atlas_row": 1, "tx": 53.0, "ty": 21.0, "w": 4.5, "h": 4.2, "door_x": 55.2, "door_y": 25.3, "enter": "blacksmith"},
	{"id": "carpenter", "name": "Theo's Carpentry Workshop", "atlas_col": 3, "atlas_row": 0, "tx": 53.0, "ty": 27.0, "w": 4.5, "h": 4.2, "door_x": 55.2, "door_y": 31.3, "enter": "carpenter"},
	{"id": "mae_cottage", "name": "Aunt Mae's Ivy Cottage", "atlas_col": 1, "atlas_row": 1, "tx": 39.0, "ty": 32.0, "w": 4.5, "h": 4.2, "door_x": 41.2, "door_y": 36.3, "enter": "mae_cottage"},
	{"id": "barn", "name": "Storybook Red Barn", "atlas_col": 2, "atlas_row": 1, "tx": 22.0, "ty": 10.5, "w": 4.2, "h": 3.8, "door_x": 24.1, "door_y": 14.5, "enter": ""},
	{"id": "greenhouse", "name": "Glass Greenhouse", "atlas_col": 3, "atlas_row": 1, "tx": 4.0, "ty": 17.5, "w": 3.8, "h": 3.6, "door_x": 5.9, "door_y": 21.3, "enter": ""},
	{"id": "coop", "name": "Chicken Coop", "atlas_col": 0, "atlas_row": 2, "tx": 18.0, "ty": 11.2, "w": 2.4, "h": 2.6, "door_x": 19.2, "door_y": 14.0, "enter": ""},
	{"id": "grinder_mill", "name": "Suncrest Stone Grinder Mill", "atlas_col": 2, "atlas_row": 2, "tx": 48.0, "ty": 9.2, "w": 2.8, "h": 3.0, "door_x": 49.4, "door_y": 12.4, "enter": ""},
	{"id": "gazebo", "name": "Night Lantern Gazebo", "atlas_col": 3, "atlas_row": 2, "tx": 45.5, "ty": 25.0, "w": 2.8, "h": 2.8, "door_x": 46.9, "door_y": 28.0, "enter": ""},
]

const INTERIORS := {
	"farmhouse": {
		"title": "Your Farmhouse",
		"bg": "res://assets/interiors/farmhouse.png",
		"shop": "",
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "bed", "label": "Sleep in Bed (Next Day)", "pos": Vector2(220.0, 310.0), "action": "sleep"},
			{"id": "kitchen", "label": "Kitchen Stove (Cook)", "pos": Vector2(640.0, 240.0), "action": "menu:kitchen"},
			{"id": "chest", "label": "Oak Storage Chest", "pos": Vector2(1040.0, 320.0), "action": "menu:chest"},
			{"id": "wardrobe", "label": "Carved Wardrobe (Dress)", "pos": Vector2(220.0, 520.0), "action": "menu:wardrobe"},
			{"id": "radio", "label": "1965 Vintage Radio", "pos": Vector2(1040.0, 520.0), "action": "radio"},
			{"id": "decor", "label": "Arrange Cottage Furniture", "pos": Vector2(640.0, 460.0), "action": "menu:house"},
		],
	},
	"general_store": {
		"title": "Clover General Store (Mira & Nora)",
		"bg": "res://assets/interiors/general_store.png",
		"shop": "general",
		"npc_idx": 0,
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "counter", "label": "Open General Store Counter (Buy Seeds)", "pos": Vector2(640.0, 290.0), "action": "shop:general"},
			{"id": "mira", "label": "Talk to Mira", "pos": Vector2(460.0, 290.0), "action": "talk:mira"},
		],
	},
	"bakery": {
		"title": "Honeycrust Bakery (Mabel)",
		"bg": "res://assets/interiors/bakery.png",
		"shop": "bakery",
		"npc_idx": 5,
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "counter", "label": "Browse Bakery Display (Buy Food)", "pos": Vector2(640.0, 290.0), "action": "shop:bakery"},
			{"id": "mabel", "label": "Talk to Mabel", "pos": Vector2(460.0, 290.0), "action": "talk:mabel"},
		],
	},
	"carpenter": {
		"title": "Theo's Carpentry Workshop",
		"bg": "res://assets/interiors/carpenter.png",
		"shop": "carpenter",
		"npc_idx": 4,
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "counter", "label": "Carpentry Counter (Buy Timber & Furniture)", "pos": Vector2(640.0, 290.0), "action": "shop:carpenter"},
			{"id": "theo", "label": "Talk to Theo", "pos": Vector2(460.0, 290.0), "action": "talk:theo"},
		],
	},
	"blacksmith": {
		"title": "Ember Blacksmith (Bram)",
		"bg": "res://assets/interiors/blacksmith.png",
		"shop": "blacksmith",
		"npc_idx": 6,
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "counter", "label": "Forge Anvil Counter (Buy Coal & Stone)", "pos": Vector2(640.0, 290.0), "action": "shop:blacksmith"},
			{"id": "grinder", "label": "Smelt & Refine Ore", "pos": Vector2(860.0, 290.0), "action": "menu:grinder"},
		],
	},
	"mae_cottage": {
		"title": "Aunt Mae's Ivy Cottage",
		"bg": "res://assets/interiors/mae_cottage.png",
		"shop": "",
		"npc_idx": 9,
		"spawn": Vector2(640.0, 620.0),
		"exit_rect": Rect2(520.0, 650.0, 240.0, 90.0),
		"hotspots": [
			{"id": "mae", "label": "Talk to Aunt Mae", "pos": Vector2(640.0, 310.0), "action": "talk:mae"},
			{"id": "hearth", "label": "Simmer Soup at Ivy Hearth", "pos": Vector2(420.0, 320.0), "action": "menu:kitchen"},
		],
	},
}

static func get_zone_at(tx: int, ty: int) -> String:
	if tx >= 38 and ty <= 14:
		return "mountain"
	if tx <= 28 and ty <= 9:
		return "forest"
	if tx >= 18 and tx <= 29 and ty >= 26 and ty <= 37:
		return "pond"
	if tx >= 30 and tx <= 37:
		return "river"
	if tx >= 48 and ty >= 36:
		return "lake"
	if tx >= 38 and ty >= 15:
		return "village"
	return "farm"

static func generate_world_tiles() -> Array:
	var grid := []
	for y in range(MAP_H):
		var row := []
		for x in range(MAP_W):
			var h: float = fposmod(sin(x * 127.1 + y * 311.7) * 43758.54, 1.0)
			row.append(TileId.FLOWER_GRASS if h > 0.78 else TileId.GRASS)
		grid.append(row)

	# Forest floors NW
	for y in range(2, 9):
		for x in range(1, 28):
			grid[y][x] = TileId.FOREST_FLOOR

	# Mountain quarry NE
	for y in range(0, 14):
		for x in range(38, MAP_W):
			grid[y][x] = TileId.CLIFF if (y <= 1 or x >= MAP_W - 1) else TileId.MOUNTAIN_FLOOR

	# Winding Willowbend River
	for y in range(MAP_H):
		var center := int(round(34.0 + sin(y * 0.16) * 1.8))
		for dx in range(-2, 3):
			var rx := center + dx
			if rx >= 0 and rx < MAP_W:
				if dx == 0:
					grid[y][rx] = TileId.DEEP_WATER
				elif abs(dx) == 1:
					grid[y][rx] = TileId.WATER
				else:
					grid[y][rx] = TileId.SAND

	# Lotus Pond
	for y in range(27, 34):
		for x in range(19, 28):
			var d := Vector2((x - 23.5) / 3.8, (y - 30.5) / 2.8).length()
			if d <= 0.65:
				grid[y][x] = TileId.DEEP_WATER
			elif d <= 0.98:
				grid[y][x] = TileId.WATER
			elif d <= 1.25:
				grid[y][x] = TileId.SAND

	# Lantern Lake SE
	for y in range(37, 46):
		for x in range(49, 61):
			var d := Vector2((x - 55.0) / 5.0, (y - 41.0) / 3.8).length()
			if d <= 0.65:
				grid[y][x] = TileId.DEEP_WATER
			elif d <= 0.98:
				grid[y][x] = TileId.WATER
			elif d <= 1.2:
				grid[y][x] = TileId.SAND

	# 1950s Country Road (y = 22..23) + Town Loop
	for y in range(22, 24):
		for x in range(0, MAP_W):
			grid[y][x] = TileId.ROAD
	for y in range(23, 35):
		grid[y][56] = TileId.ROAD
		grid[y][57] = TileId.ROAD
	for x in range(38, 58):
		grid[34][x] = TileId.ROAD
		grid[35][x] = TileId.ROAD

	# Farm courtyard paths & Village square cobble
	for x in range(9, 26):
		grid[15][x] = TileId.PATH
	for y in range(15, 23):
		grid[y][11] = TileId.PATH
	for y in range(24, 32):
		for x in range(40, 52):
			grid[y][x] = TileId.COBBLE

	# 3 River Bridges (y=9..10, y=22..23, y=33..34)
	for by_start in [9, 22, 33]:
		for y in range(by_start, by_start + 2):
			for x in range(31, 38):
				if grid[y][x] in [TileId.WATER, TileId.DEEP_WATER, TileId.SAND, TileId.ROAD]:
					grid[y][x] = TileId.BRIDGE

	return grid
