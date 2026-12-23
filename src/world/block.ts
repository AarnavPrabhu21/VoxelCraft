import * as THREE from 'three';

export const BlockType = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  GLASS: 7,
  COAL: 8,
  IRON: 9,
  DIAMOND: 10,
  BRICK: 11,
  WATER: 12,
  CANDLE: 13,
  SWORD: 14,
  GDHA: 15,
  ARROW: 16,
  FIRE_ARROW: 17,
  GUN: 18,
  RPG: 19,
  AK47: 20,
  TORCH: 21,
  STICKY_BOMB: 22,
  ATOM_BOMB: 23,
  HYDROGEN_BOMB: 24,
  GRENADE: 25,
  TIME_BOMB: 26,
  MASTER_WEAPON: 27,
  AXE: 28,
  // Minecraft Engine Block types
  CACTUS: 29,
  SNOW: 30,
  ICE: 31,
  SNOWY_GRASS: 32,
  SPRUCE_WOOD: 33,
  SPRUCE_LEAVES: 34,
  RED_FLOWER: 35,
  YELLOW_FLOWER: 36,
  DEAD_BUSH: 37,
  BIRCH_WOOD: 38,
  BIRCH_LEAVES: 39,
  APPLE: 40,
  APPLE_SEED: 41,
  WHEAT_SEED: 42,
  RICE_SEED: 43,
  MANGO_SEED: 44,
  WHEAT: 45,
  RICE: 46,
  MANGO: 47,
  CROP_SPROUT: 48,
  CROP_GROWING: 49,
  SPAWN_DOG: 50,
  SPAWN_CAT: 51,
  SPAWN_HORSE: 52,
  SPAWN_UNICORN: 53,
  SPAWN_BUFFALO: 54,
  SPAWN_DONKEY: 55,
  SPAWN_RAT: 56,
  WATERING_CAN: 57,
  SNIPER: 58,
  DETONATOR: 59,
  MOBILE_PHONE: 60,
  ELEVATOR_PULLEY: 61,
  SCAFFOLDING: 62,
  SLEDGEHAMMER: 63,
  SAFETY_CONE: 64,
  WARNING_BARRIER: 65,
  HARD_HAT: 66,
  NAME_PLATE: 67,
  SPAWN_BULLDOZER: 68,
  SPAWN_SPORTS_CAR: 69,
  SPAWN_HELICOPTER: 70,
  SPAWN_TANK: 71,
  SPAWN_BOAT: 72,
  SPAWN_AIRPLANE: 73,
  OXYGEN_MASK: 74,
  SPAWN_SUBMARINE: 75,
  SEAWEED: 76,
  LAPTOP: 77,
  SPAWN_SPACEX_ROCKET: 78,
  SPAWN_ALIEN_UFO: 79,
  DUNGEON_PORTAL: 80,
  BLUEPRINT_SCANNER: 81,
  MYTHIC_SCYTHE: 82,
  BLOOD_MOON_RELIC: 83,
  LASER_RIFLE: 84,
  FLAMETHROWER: 85,
  PLASMA_MORTAR: 86,
  PORTAL_GUN: 87,
  SUPPLY_CRATE: 88,
  MEAT: 89
} as const;

export type BlockType = typeof BlockType[keyof typeof BlockType];

export interface BlockConfig {
  id: BlockType;
  name: string;
  solid: boolean;
  transparent: boolean;
  // Face texture indexes in the atlas (0 to 15 in a 4x4 grid)
  textures: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    front: number;
    back: number;
  };
}

export const BLOCKS: Record<BlockType, BlockConfig> = {
  [BlockType.AIR]: {
    id: BlockType.AIR,
    name: 'Air',
    solid: false,
    transparent: true,
    textures: { top: 0, bottom: 0, left: 0, right: 0, front: 0, back: 0 }
  },
  [BlockType.GRASS]: {
    id: BlockType.GRASS,
    name: 'Grass Block',
    solid: true,
    transparent: false,
    textures: { top: 0, bottom: 2, left: 1, right: 1, front: 1, back: 1 }
  },
  [BlockType.DIRT]: {
    id: BlockType.DIRT,
    name: 'Dirt',
    solid: true,
    transparent: false,
    textures: { top: 2, bottom: 2, left: 2, right: 2, front: 2, back: 2 }
  },
  [BlockType.STONE]: {
    id: BlockType.STONE,
    name: 'Stone',
    solid: true,
    transparent: false,
    textures: { top: 3, bottom: 3, left: 3, right: 3, front: 3, back: 3 }
  },
  [BlockType.SAND]: {
    id: BlockType.SAND,
    name: 'Sand',
    solid: true,
    transparent: false,
    textures: { top: 4, bottom: 4, left: 4, right: 4, front: 4, back: 4 }
  },
  [BlockType.WOOD]: {
    id: BlockType.WOOD,
    name: 'Oak Wood',
    solid: true,
    transparent: false,
    textures: { top: 6, bottom: 6, left: 5, right: 5, front: 5, back: 5 }
  },
  [BlockType.LEAVES]: {
    id: BlockType.LEAVES,
    name: 'Oak Leaves',
    solid: true,
    transparent: true, // Semi-transparent (has gaps)
    textures: { top: 7, bottom: 7, left: 7, right: 7, front: 7, back: 7 }
  },
  [BlockType.GLASS]: {
    id: BlockType.GLASS,
    name: 'Glass',
    solid: true,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.COAL]: {
    id: BlockType.COAL,
    name: 'Coal Ore',
    solid: true,
    transparent: false,
    textures: { top: 9, bottom: 9, left: 9, right: 9, front: 9, back: 9 }
  },
  [BlockType.IRON]: {
    id: BlockType.IRON,
    name: 'Iron Ore',
    solid: true,
    transparent: false,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.DIAMOND]: {
    id: BlockType.DIAMOND,
    name: 'Diamond Ore',
    solid: true,
    transparent: false,
    textures: { top: 11, bottom: 11, left: 11, right: 11, front: 11, back: 11 }
  },
  [BlockType.BRICK]: {
    id: BlockType.BRICK,
    name: 'Brick',
    solid: true,
    transparent: false,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.WATER]: {
    id: BlockType.WATER,
    name: 'Water',
    solid: false,
    transparent: true,
    textures: { top: 13, bottom: 13, left: 13, right: 13, front: 13, back: 13 }
  },
  [BlockType.CANDLE]: {
    id: BlockType.CANDLE,
    name: 'Candle',
    solid: false,
    transparent: true,
    textures: { top: 14, bottom: 14, left: 14, right: 14, front: 14, back: 14 }
  },
  [BlockType.SWORD]: {
    id: BlockType.SWORD,
    name: 'Sword',
    solid: false,
    transparent: true,
    textures: { top: 16, bottom: 16, left: 16, right: 16, front: 16, back: 16 }
  },
  [BlockType.GDHA]: {
    id: BlockType.GDHA,
    name: 'Gdha (Mace)',
    solid: false,
    transparent: true,
    textures: { top: 17, bottom: 17, left: 17, right: 17, front: 17, back: 17 }
  },
  [BlockType.ARROW]: {
    id: BlockType.ARROW,
    name: 'Bow & Arrow',
    solid: false,
    transparent: true,
    textures: { top: 18, bottom: 18, left: 18, right: 18, front: 18, back: 18 }
  },
  [BlockType.FIRE_ARROW]: {
    id: BlockType.FIRE_ARROW,
    name: 'Fire Bow',
    solid: false,
    transparent: true,
    textures: { top: 19, bottom: 19, left: 19, right: 19, front: 19, back: 19 }
  },
  [BlockType.GUN]: {
    id: BlockType.GUN,
    name: 'Pistol',
    solid: false,
    transparent: true,
    textures: { top: 20, bottom: 20, left: 20, right: 20, front: 20, back: 20 }
  },
  [BlockType.RPG]: {
    id: BlockType.RPG,
    name: 'RPG Launcher',
    solid: false,
    transparent: true,
    textures: { top: 21, bottom: 21, left: 21, right: 21, front: 21, back: 21 }
  },
  [BlockType.AK47]: {
    id: BlockType.AK47,
    name: 'AK-47 Rifle',
    solid: false,
    transparent: true,
    textures: { top: 22, bottom: 22, left: 22, right: 22, front: 22, back: 22 }
  },
  [BlockType.TORCH]: {
    id: BlockType.TORCH,
    name: 'Torch',
    solid: false,
    transparent: true,
    textures: { top: 23, bottom: 23, left: 23, right: 23, front: 23, back: 23 }
  },
  [BlockType.STICKY_BOMB]: {
    id: BlockType.STICKY_BOMB,
    name: 'Sticky Bomb',
    solid: false,
    transparent: true,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.ATOM_BOMB]: {
    id: BlockType.ATOM_BOMB,
    name: 'Atom Bomb',
    solid: false,
    transparent: true,
    textures: { top: 9, bottom: 9, left: 9, right: 9, front: 9, back: 9 }
  },
  [BlockType.HYDROGEN_BOMB]: {
    id: BlockType.HYDROGEN_BOMB,
    name: 'Hydrogen Bomb',
    solid: false,
    transparent: true,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.GRENADE]: {
    id: BlockType.GRENADE,
    name: 'Grenade',
    solid: false,
    transparent: true,
    textures: { top: 7, bottom: 7, left: 7, right: 7, front: 7, back: 7 }
  },
  [BlockType.TIME_BOMB]: {
    id: BlockType.TIME_BOMB,
    name: 'Time Bomb',
    solid: false,
    transparent: true,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.MASTER_WEAPON]: {
    id: BlockType.MASTER_WEAPON,
    name: '⚡ Alien Plasma Raygun',
    solid: false,
    transparent: true,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.SPAWN_SPACEX_ROCKET]: {
    id: BlockType.SPAWN_SPACEX_ROCKET,
    name: '🚀 SpaceX Saturn V Rocket',
    solid: false,
    transparent: true,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.SPAWN_ALIEN_UFO]: {
    id: BlockType.SPAWN_ALIEN_UFO,
    name: '🛸 Alien Flying Saucer UFO',
    solid: false,
    transparent: true,
    textures: { top: 13, bottom: 13, left: 13, right: 13, front: 13, back: 13 }
  },
  [BlockType.AXE]: {
    id: BlockType.AXE,
    name: 'Axe',
    solid: false,
    transparent: true,
    textures: { top: 5, bottom: 5, left: 5, right: 5, front: 5, back: 5 }
  },
  [BlockType.CACTUS]: {
    id: BlockType.CACTUS,
    name: 'Cactus',
    solid: true,
    transparent: true,
    textures: { top: 24, bottom: 24, left: 25, right: 25, front: 25, back: 25 }
  },
  [BlockType.SNOW]: {
    id: BlockType.SNOW,
    name: 'Snow Block',
    solid: true,
    transparent: false,
    textures: { top: 26, bottom: 26, left: 26, right: 26, front: 26, back: 26 }
  },
  [BlockType.ICE]: {
    id: BlockType.ICE,
    name: 'Ice',
    solid: true,
    transparent: true,
    textures: { top: 27, bottom: 27, left: 27, right: 27, front: 27, back: 27 }
  },
  [BlockType.SNOWY_GRASS]: {
    id: BlockType.SNOWY_GRASS,
    name: 'Snowy Grass',
    solid: true,
    transparent: false,
    textures: { top: 26, bottom: 2, left: 28, right: 28, front: 28, back: 28 }
  },
  [BlockType.SPRUCE_WOOD]: {
    id: BlockType.SPRUCE_WOOD,
    name: 'Spruce Wood',
    solid: true,
    transparent: false,
    textures: { top: 30, bottom: 30, left: 29, right: 29, front: 29, back: 29 }
  },
  [BlockType.SPRUCE_LEAVES]: {
    id: BlockType.SPRUCE_LEAVES,
    name: 'Spruce Leaves',
    solid: true,
    transparent: true,
    textures: { top: 31, bottom: 31, left: 31, right: 31, front: 31, back: 31 }
  },
  [BlockType.RED_FLOWER]: {
    id: BlockType.RED_FLOWER,
    name: 'Red Flower',
    solid: false,
    transparent: true,
    textures: { top: 32, bottom: 32, left: 32, right: 32, front: 32, back: 32 }
  },
  [BlockType.YELLOW_FLOWER]: {
    id: BlockType.YELLOW_FLOWER,
    name: 'Yellow Flower',
    solid: false,
    transparent: true,
    textures: { top: 33, bottom: 33, left: 33, right: 33, front: 33, back: 33 }
  },
  [BlockType.DEAD_BUSH]: {
    id: BlockType.DEAD_BUSH,
    name: 'Dead Bush',
    solid: false,
    transparent: true,
    textures: { top: 34, bottom: 34, left: 34, right: 34, front: 34, back: 34 }
  },
  [BlockType.BIRCH_WOOD]: {
    id: BlockType.BIRCH_WOOD,
    name: 'Birch Wood',
    solid: true,
    transparent: false,
    textures: { top: 36, bottom: 36, left: 35, right: 35, front: 35, back: 35 }
  },
  [BlockType.BIRCH_LEAVES]: {
    id: BlockType.BIRCH_LEAVES,
    name: 'Birch Leaves',
    solid: true,
    transparent: true,
    textures: { top: 37, bottom: 37, left: 37, right: 37, front: 37, back: 37 }
  },
  [BlockType.APPLE]: {
    id: BlockType.APPLE,
    name: 'Apple 🍎',
    solid: false,
    transparent: true,
    textures: { top: 15, bottom: 15, left: 15, right: 15, front: 15, back: 15 }
  },
  [BlockType.APPLE_SEED]: {
    id: BlockType.APPLE_SEED,
    name: 'Apple Seed 🌱',
    solid: false,
    transparent: true,
    textures: { top: 22, bottom: 22, left: 22, right: 22, front: 22, back: 22 }
  },
  [BlockType.WHEAT_SEED]: {
    id: BlockType.WHEAT_SEED,
    name: 'Wheat Seed 🌾',
    solid: false,
    transparent: true,
    textures: { top: 23, bottom: 23, left: 23, right: 23, front: 23, back: 23 }
  },
  [BlockType.RICE_SEED]: {
    id: BlockType.RICE_SEED,
    name: 'Rice Seed 🍚',
    solid: false,
    transparent: true,
    textures: { top: 24, bottom: 24, left: 24, right: 24, front: 24, back: 24 }
  },
  [BlockType.MANGO_SEED]: {
    id: BlockType.MANGO_SEED,
    name: 'Mango Seed 🥭',
    solid: false,
    transparent: true,
    textures: { top: 25, bottom: 25, left: 25, right: 25, front: 25, back: 25 }
  },
  [BlockType.WHEAT]: {
    id: BlockType.WHEAT,
    name: 'Wheat Crop 🌾',
    solid: false,
    transparent: true,
    textures: { top: 26, bottom: 26, left: 26, right: 26, front: 26, back: 26 }
  },
  [BlockType.RICE]: {
    id: BlockType.RICE,
    name: 'Rice Crop 🍚',
    solid: false,
    transparent: true,
    textures: { top: 27, bottom: 27, left: 27, right: 27, front: 27, back: 27 }
  },
  [BlockType.MANGO]: {
    id: BlockType.MANGO,
    name: 'Mango Crop 🥭',
    solid: false,
    transparent: true,
    textures: { top: 28, bottom: 28, left: 28, right: 28, front: 28, back: 28 }
  },
  [BlockType.CROP_SPROUT]: {
    id: BlockType.CROP_SPROUT,
    name: 'Crop Sprout 🌱',
    solid: false,
    transparent: true,
    textures: { top: 29, bottom: 29, left: 29, right: 29, front: 29, back: 29 }
  },
  [BlockType.CROP_GROWING]: {
    id: BlockType.CROP_GROWING,
    name: 'Crop Growing 🌿',
    solid: false,
    transparent: true,
    textures: { top: 30, bottom: 30, left: 30, right: 30, front: 30, back: 30 }
  },
  [BlockType.WATERING_CAN]: {
    id: BlockType.WATERING_CAN,
    name: 'Watering Can 💧',
    solid: false,
    transparent: true,
    textures: { top: 31, bottom: 31, left: 31, right: 31, front: 31, back: 31 }
  },
  [BlockType.SPAWN_DOG]: {
    id: BlockType.SPAWN_DOG,
    name: 'Spawn Dog 🐶',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_CAT]: {
    id: BlockType.SPAWN_CAT,
    name: 'Spawn Cat 🐱',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_HORSE]: {
    id: BlockType.SPAWN_HORSE,
    name: 'Spawn Horse 🐴',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_UNICORN]: {
    id: BlockType.SPAWN_UNICORN,
    name: 'Spawn Unicorn 🦄',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_BUFFALO]: {
    id: BlockType.SPAWN_BUFFALO,
    name: 'Spawn Buffalo 🐃',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_DONKEY]: {
    id: BlockType.SPAWN_DONKEY,
    name: 'Spawn Donkey 🫏',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SPAWN_RAT]: {
    id: BlockType.SPAWN_RAT,
    name: 'Spawn Rat 🐭',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.SNIPER]: {
    id: BlockType.SNIPER,
    name: 'Sniper Rifle 🔭',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.DETONATOR]: {
    id: BlockType.DETONATOR,
    name: 'Detonator Remote 🕹️',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.MOBILE_PHONE]: {
    id: BlockType.MOBILE_PHONE,
    name: 'Mobile Phone 📱',
    solid: false,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.ELEVATOR_PULLEY]: {
    id: BlockType.ELEVATOR_PULLEY,
    name: 'Elevator Pulley ⚙️',
    solid: true,
    transparent: true,
    textures: { top: 53, bottom: 53, left: 53, right: 53, front: 53, back: 53 }
  },
  [BlockType.SCAFFOLDING]: {
    id: BlockType.SCAFFOLDING,
    name: 'Scaffolding 🪜',
    solid: false, // Climbable ladder type
    transparent: true,
    textures: { top: 48, bottom: 48, left: 48, right: 48, front: 48, back: 48 }
  },
  [BlockType.SLEDGEHAMMER]: {
    id: BlockType.SLEDGEHAMMER,
    name: 'Sledgehammer 🔨',
    solid: false,
    transparent: true,
    textures: { top: 49, bottom: 49, left: 49, right: 49, front: 49, back: 49 }
  },
  [BlockType.SAFETY_CONE]: {
    id: BlockType.SAFETY_CONE,
    name: 'Safety Cone 🚧',
    solid: false,
    transparent: true,
    textures: { top: 50, bottom: 50, left: 50, right: 50, front: 50, back: 50 }
  },
  [BlockType.WARNING_BARRIER]: {
    id: BlockType.WARNING_BARRIER,
    name: 'Warning Barrier 🚷',
    solid: true,
    transparent: true,
    textures: { top: 51, bottom: 51, left: 51, right: 51, front: 51, back: 51 }
  },
  [BlockType.HARD_HAT]: {
    id: BlockType.HARD_HAT,
    name: 'Hard Hat 🪖',
    solid: false,
    transparent: true,
    textures: { top: 52, bottom: 52, left: 52, right: 52, front: 52, back: 52 }
  },
  [BlockType.NAME_PLATE]: {
    id: BlockType.NAME_PLATE,
    name: 'Custom Nameplate 🏷️',
    solid: false,
    transparent: true,
    textures: { top: 53, bottom: 53, left: 53, right: 53, front: 53, back: 53 }
  },
  [BlockType.SPAWN_BULLDOZER]: {
    id: BlockType.SPAWN_BULLDOZER,
    name: 'Spawn Bulldozer 🚜',
    solid: false,
    transparent: true,
    textures: { top: 54, bottom: 54, left: 54, right: 54, front: 54, back: 54 }
  },
  [BlockType.SPAWN_SPORTS_CAR]: {
    id: BlockType.SPAWN_SPORTS_CAR,
    name: 'Spawn Sports Car 🚗',
    solid: false,
    transparent: true,
    textures: { top: 55, bottom: 55, left: 55, right: 55, front: 55, back: 55 }
  },
  [BlockType.SPAWN_HELICOPTER]: {
    id: BlockType.SPAWN_HELICOPTER,
    name: 'Spawn Helicopter 🚁',
    solid: false,
    transparent: true,
    textures: { top: 56, bottom: 56, left: 56, right: 56, front: 56, back: 56 }
  },
  [BlockType.SPAWN_TANK]: {
    id: BlockType.SPAWN_TANK,
    name: 'Spawn Tank 🪖',
    solid: false,
    transparent: true,
    textures: { top: 57, bottom: 57, left: 57, right: 57, front: 57, back: 57 }
  },
  [BlockType.SPAWN_BOAT]: {
    id: BlockType.SPAWN_BOAT,
    name: 'Spawn Boat 🚢',
    solid: false,
    transparent: true,
    textures: { top: 58, bottom: 58, left: 58, right: 58, front: 58, back: 58 }
  },
  [BlockType.SPAWN_AIRPLANE]: {
    id: BlockType.SPAWN_AIRPLANE,
    name: 'Spawn Airplane ✈️',
    solid: false,
    transparent: true,
    textures: { top: 59, bottom: 59, left: 59, right: 59, front: 59, back: 59 }
  },
  [BlockType.OXYGEN_MASK]: {
    id: BlockType.OXYGEN_MASK,
    name: 'Oxygen Mask 🤿',
    solid: false,
    transparent: true,
    textures: { top: 43, bottom: 43, left: 43, right: 43, front: 43, back: 43 }
  },
  [BlockType.SPAWN_SUBMARINE]: {
    id: BlockType.SPAWN_SUBMARINE,
    name: 'Spawn Submarine 🛥️',
    solid: false,
    transparent: true,
    textures: { top: 44, bottom: 44, left: 44, right: 44, front: 44, back: 44 }
  },
  [BlockType.SEAWEED]: {
    id: BlockType.SEAWEED,
    name: 'Seaweed 🌿',
    solid: false,
    transparent: true,
    textures: { top: 45, bottom: 45, left: 45, right: 45, front: 45, back: 45 }
  },
  [BlockType.LAPTOP]: {
    id: BlockType.LAPTOP,
    name: 'VoxelBook Laptop 💻',
    solid: false,
    transparent: true,
    textures: { top: 46, bottom: 46, left: 46, right: 46, front: 46, back: 46 }
  },
  [BlockType.DUNGEON_PORTAL]: {
    id: BlockType.DUNGEON_PORTAL,
    name: 'Boss Dungeon Portal 🌀',
    solid: false,
    transparent: true,
    textures: { top: 47, bottom: 47, left: 47, right: 47, front: 47, back: 47 }
  },
  [BlockType.BLUEPRINT_SCANNER]: {
    id: BlockType.BLUEPRINT_SCANNER,
    name: 'Blueprint Builder 📐',
    solid: false,
    transparent: true,
    textures: { top: 48, bottom: 48, left: 48, right: 48, front: 48, back: 48 }
  },
  [BlockType.MYTHIC_SCYTHE]: {
    id: BlockType.MYTHIC_SCYTHE,
    name: 'Mythic Laser Scythe ⚡',
    solid: false,
    transparent: true,
    textures: { top: 49, bottom: 49, left: 49, right: 49, front: 49, back: 49 }
  },
  [BlockType.BLOOD_MOON_RELIC]: {
    id: BlockType.BLOOD_MOON_RELIC,
    name: 'Blood Moon Relic 🩸',
    solid: false,
    transparent: true,
    textures: { top: 50, bottom: 50, left: 50, right: 50, front: 50, back: 50 }
  },
  [BlockType.LASER_RIFLE]: {
    id: BlockType.LASER_RIFLE,
    name: 'Laser Rifle ⚡',
    solid: false,
    transparent: true,
    textures: { top: 51, bottom: 51, left: 51, right: 51, front: 51, back: 51 }
  },
  [BlockType.FLAMETHROWER]: {
    id: BlockType.FLAMETHROWER,
    name: 'Flame Thrower 🔥',
    solid: false,
    transparent: true,
    textures: { top: 52, bottom: 52, left: 52, right: 52, front: 52, back: 52 }
  },
  [BlockType.PLASMA_MORTAR]: {
    id: BlockType.PLASMA_MORTAR,
    name: 'Plasma Mortar 💥',
    solid: false,
    transparent: true,
    textures: { top: 53, bottom: 53, left: 53, right: 53, front: 53, back: 53 }
  },
  [BlockType.PORTAL_GUN]: {
    id: BlockType.PORTAL_GUN,
    name: 'Portal Gun 🌀',
    solid: false,
    transparent: true,
    textures: { top: 54, bottom: 54, left: 54, right: 54, front: 54, back: 54 }
  },
  [BlockType.SUPPLY_CRATE]: {
    id: BlockType.SUPPLY_CRATE,
    name: 'Supply Air Drop Crate 🪂',
    solid: true,
    transparent: false,
    textures: { top: 11, bottom: 11, left: 11, right: 11, front: 11, back: 11 }
  },
  [BlockType.MEAT]: {
    id: BlockType.MEAT,
    name: 'Raw Meat 🥩',
    solid: false,
    transparent: true,
    textures: { top: 62, bottom: 62, left: 62, right: 62, front: 62, back: 62 } // Assuming texture 62 is used or we can use any non-solid transparent item logic
  }
};

// Generates the texture atlas procedurally on canvas
export function createTextureAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.imageSmoothingEnabled = false;

  // Draws a pixel art square with specified noise and custom colors
  const drawNoiseSquare = (
    x: number,
    y: number,
    baseColor: [number, number, number],
    noiseAmount: number,
    specials?: (cCtx: CanvasRenderingContext2D, cx: number, cy: number) => void
  ) => {
    for (let px = 0; px < 16; px++) {
      for (let py = 0; py < 16; py++) {
        const noise = (Math.random() - 0.5) * noiseAmount;
        const r = Math.min(255, Math.max(0, baseColor[0] + noise));
        const g = Math.min(255, Math.max(0, baseColor[1] + noise));
        const b = Math.min(255, Math.max(0, baseColor[2] + noise));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)})`;
        ctx.fillRect(x * 16 + px, y * 16 + py, 1, 1);
      }
    }
    if (specials) {
      specials(ctx, x * 16, y * 16);
    }
  };

  // Setup Atlas Grid (4x4 layout)
  // Row 0: Grass Top (0,0), Grass Side (1,0), Dirt (2,0), Stone (3,0)
  // Row 1: Sand (0,1), Wood Side (1,1), Wood Top (2,1), Leaves (3,1)
  // Row 2: Glass (0,2), Coal Ore (1,2), Iron Ore (2,2), Diamond Ore (3,2)
  // Row 3: Brick (0,3), Water (1,3)

  // 0. Grass Top (Bright retro green)
  drawNoiseSquare(0, 0, [92, 166, 46], 12);

  // 1. Grass Side
  drawNoiseSquare(1, 0, [121, 85, 61], 15, (c, cx, cy) => {
    // Add grass hanging down at top
    c.fillStyle = '#5ca62e';
    c.fillRect(cx, cy, 16, 4);
    // Jagged hanging grass
    for (let i = 0; i < 16; i++) {
      if (i % 2 === 0) c.fillRect(cx + i, cy + 4, 1, 1 + (i % 3 === 0 ? 1 : 0));
    }
  });

  // 2. Dirt
  drawNoiseSquare(2, 0, [121, 85, 61], 15);

  // 3. Stone
  drawNoiseSquare(3, 0, [120, 120, 120], 12);

  // 4. Sand
  drawNoiseSquare(0, 1, [225, 211, 165], 8);

  // 5. Wood Side
  drawNoiseSquare(1, 1, [103, 76, 49], 8, (c, cx, cy) => {
    // Vertical dark brown bands
    c.fillStyle = '#4e3822';
    for (let x = 0; x < 16; x += 4) {
      c.fillRect(cx + x + Math.floor(Math.random() * 2), cy, 1, 16);
    }
  });

  // 6. Wood Top
  drawNoiseSquare(2, 1, [178, 148, 107], 5, (c, cx, cy) => {
    // Concentric rings of dark bark brown
    c.fillStyle = '#674c31';
    c.strokeRect(cx + 2, cy + 2, 12, 12);
    c.strokeRect(cx + 5, cy + 5, 6, 6);
  });

  // 7. Leaves (Semi-transparent dark green)
  ctx.fillStyle = 'rgba(0,0,0,0)'; // Clear cell
  ctx.fillRect(3 * 16, 1 * 16, 16, 16);
  for (let px = 0; px < 16; px++) {
    for (let py = 0; py < 16; py++) {
      if (Math.random() > 0.3) {
        const noise = (Math.random() - 0.5) * 20;
        const g = Math.min(255, Math.max(0, 80 + noise));
        const r = Math.min(255, Math.max(0, 40 + noise * 0.5));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},40)`;
        ctx.fillRect(3 * 16 + px, 1 * 16 + py, 1, 1);
      }
    }
  }

  // 8. Glass (Mostly transparent)
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0 * 16, 2 * 16, 16, 16);
  // Highlight border
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(0 * 16, 2 * 16, 16, 16);
  // Diagonal shine
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0 * 16 + 3, 2 * 16 + 3, 1, 1);
  ctx.fillRect(0 * 16 + 4, 2 * 16 + 4, 1, 1);
  ctx.fillRect(0 * 16 + 5, 2 * 16 + 5, 1, 1);
  ctx.fillRect(0 * 16 + 10, 2 * 16 + 10, 2, 1);
  ctx.fillRect(0 * 16 + 11, 2 * 16 + 11, 1, 1);

  // 9. Coal Ore
  drawNoiseSquare(1, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#222222'; // Coal spots
    c.fillRect(cx + 3, cy + 3, 2, 2);
    c.fillRect(cx + 9, cy + 5, 3, 2);
    c.fillRect(cx + 5, cy + 10, 2, 2);
    c.fillRect(cx + 11, cy + 11, 2, 2);
  });

  // 10. Iron Ore
  drawNoiseSquare(2, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#d8af93'; // Peach/orange iron spots
    c.fillRect(cx + 4, cy + 3, 3, 2);
    c.fillRect(cx + 9, cy + 4, 2, 2);
    c.fillRect(cx + 3, cy + 10, 2, 3);
    c.fillRect(cx + 10, cy + 10, 3, 2);
  });

  // 11. Diamond Ore
  drawNoiseSquare(3, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#55e3dd'; // Cyan diamond spots
    c.fillRect(cx + 3, cy + 4, 2, 2);
    c.fillRect(cx + 10, cy + 3, 3, 2);
    c.fillRect(cx + 5, cy + 9, 2, 2);
    c.fillRect(cx + 11, cy + 11, 2, 2);
  });

  // 12. Brick
  drawNoiseSquare(0, 3, [160, 60, 50], 10, (c, cx, cy) => {
    c.fillStyle = '#b0b0b0'; // Mortar lines
    c.fillRect(cx, cy + 4, 16, 1);
    c.fillRect(cx, cy + 9, 16, 1);
    c.fillRect(cx, cy + 14, 16, 1);
    // Vertical seams
    c.fillRect(cx + 4, cy, 1, 4);
    c.fillRect(cx + 12, cy, 1, 4);
    c.fillRect(cx + 8, cy + 5, 1, 4);
    c.fillRect(cx + 4, cy + 10, 1, 4);
    c.fillRect(cx + 12, cy + 10, 1, 4);
  });

  // 13. Water (Semi-transparent Blue)
  ctx.fillStyle = 'rgba(40, 80, 200, 0.6)';
  ctx.fillRect(1 * 16, 3 * 16, 16, 16);
  // Add some light blue wave sparkles
  for (let i = 0; i < 6; i++) {
    const wx = Math.floor(Math.random() * 14);
    const wy = Math.floor(Math.random() * 14);
    ctx.fillStyle = 'rgba(100, 160, 255, 0.8)';
    ctx.fillRect(1 * 16 + wx, 3 * 16 + wy, 2, 1);
  }

  // 14. Candle (Cream Wax & Flame with transparent background)
  const cx = 2 * 16;
  const cy = 3 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(cx, cy, 16, 16);
  // Wax Stick
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx + 6, cy + 7, 4, 9);
  // Wick
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(cx + 7, cy + 5, 2, 2);
  // Flame
  ctx.fillStyle = '#f97316';
  ctx.fillRect(cx + 7, cy + 2, 2, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + 8, cy + 3, 1, 1);

  // 15. Apple (col 3, row 3 in 4x4 grid, i.e. index 15)
  const ax = 3 * 16;
  const ay = 3 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(ax, ay, 16, 16);
  // Red Apple body
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ax + 5, ay + 5, 6, 7);
  ctx.fillRect(ax + 6, ay + 4, 4, 9);
  // Green Leaf
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(ax + 8, ay + 2, 2, 1);
  // Brown Stem
  ctx.fillStyle = '#78350f';
  ctx.fillRect(ax + 7, ay + 3, 1, 2);

  // 15. Sword (col 4, row 0)
  const sx = 4 * 16;
  const sy = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(sx, sy, 16, 16);
  ctx.fillStyle = '#d1d5db';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(sx + 3 + i, sy + 12 - i, 2, 2);
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(sx + 2, sy + 12, 3, 2);
  ctx.fillRect(sx + 3, sy + 11, 2, 3);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(sx + 1, sy + 14, 2, 2);
  ctx.fillRect(sx, sy + 15, 1, 1);

  // 16. Gdha (col 5, row 0)
  const gx = 5 * 16;
  const gy = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(gx, gy, 16, 16);
  ctx.fillStyle = '#78350f';
  for (let i = 0; i < 11; i++) {
    ctx.fillRect(gx + i, gy + 15 - i, 1, 1);
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(gx + 10, gy + 2, 4, 4);
  ctx.fillRect(gx + 9, gy + 3, 6, 2);
  ctx.fillRect(gx + 11, gy + 1, 2, 6);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(gx + 8, gy + 4, 1, 1);
  ctx.fillRect(gx + 15, gy + 4, 1, 1);
  ctx.fillRect(gx + 12, gy + 0, 1, 1);
  ctx.fillRect(gx + 12, gy + 7, 1, 1);

  // 17. Bow (col 6, row 0)
  const bx = 6 * 16;
  const by = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(bx, by, 16, 16);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(bx + 4, by + 1, 8, 1);
  ctx.fillRect(bx + 2, by + 2, 2, 2);
  ctx.fillRect(bx + 1, by + 4, 1, 8);
  ctx.fillRect(bx + 2, by + 12, 2, 2);
  ctx.fillRect(bx + 4, by + 14, 8, 1);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(bx + 11, by + 2, 1, 12);
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(bx + 6, by + 7, 8, 1);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(bx + 5, by + 7, 1, 1);
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(bx + 13, by + 6, 1, 3);

  // 18. Fire Bow (col 7, row 0)
  const fbx = 7 * 16;
  const fby = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(fbx, fby, 16, 16);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(fbx + 4, fby + 1, 8, 1);
  ctx.fillRect(fbx + 2, fby + 2, 2, 2);
  ctx.fillRect(fbx + 1, fby + 4, 1, 8);
  ctx.fillRect(fbx + 2, fby + 12, 2, 2);
  ctx.fillRect(fbx + 4, fby + 14, 8, 1);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(fbx + 11, fby + 2, 1, 12);
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(fbx + 6, fby + 7, 8, 1);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(fbx + 13, fby + 6, 1, 3);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(fbx + 3, fby + 6, 3, 3);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(fbx + 2, fby + 7, 1, 1);

  // 19. Gun (col 4, row 1)
  const gunx = 4 * 16;
  const guny = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(gunx, guny, 16, 16);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(gunx + 3, guny + 4, 10, 3);
  ctx.fillRect(gunx + 9, guny + 7, 3, 6);
  ctx.fillStyle = '#71717a';
  ctx.fillRect(gunx + 7, guny + 7, 2, 2);

  // 20. RPG Launcher (col 5, row 1)
  const rpgx = 5 * 16;
  const rpgy = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(rpgx, rpgy, 16, 16);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(rpgx + 1, rpgy + 6, 11, 4);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(rpgx + 4, rpgy + 10, 3, 3);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(rpgx + 12, rpgy + 6, 2, 4);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(rpgx + 14, rpgy + 7, 2, 2);

  // 21. AK47 (col 6, row 1)
  const akx = 6 * 16;
  const aky = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(akx, aky, 16, 16);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(akx + 2, aky + 6, 12, 2);
  ctx.fillRect(akx + 14, aky + 6, 2, 1);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(akx, aky + 7, 3, 3);
  ctx.fillRect(akx + 8, aky + 8, 3, 1);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(akx + 6, aky + 8, 2, 5);

  // 22. Torch (col 7, row 1)
  const tx = 7 * 16;
  const ty = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(tx, ty, 16, 16);
  // Brown shaft stick
  ctx.fillStyle = '#78350f';
  ctx.fillRect(tx + 7, ty + 7, 2, 9);
  // Grey tip charcoal
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(tx + 7, ty + 5, 2, 2);
  // Yellow/Orange Flame
  ctx.fillStyle = '#f97316';
  ctx.fillRect(tx + 6, ty + 2, 4, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(tx + 7, ty + 3, 2, 2);

  // ==========================================
  // Minecraft Engine Block Textures (Cols 4-7, Rows 2-5)
  // ==========================================

  // 24. Cactus Top (col 4, row 2)
  drawNoiseSquare(4, 2, [46, 125, 50], 10, (c, cx, cy) => {
    // Draw cross ridges in cactus top
    c.fillStyle = '#1b5e20';
    c.fillRect(cx + 7, cy + 2, 2, 12);
    c.fillRect(cx + 2, cy + 7, 12, 2);
    // Draw some white spots (spines)
    c.fillStyle = '#ffffff';
    c.fillRect(cx + 4, cy + 4, 1, 1);
    c.fillRect(cx + 11, cy + 4, 1, 1);
    c.fillRect(cx + 4, cy + 11, 1, 1);
    c.fillRect(cx + 11, cy + 11, 1, 1);
  });

  // 25. Cactus Side (col 5, row 2)
  drawNoiseSquare(5, 2, [46, 125, 50], 10, (c, cx, cy) => {
    // Vertical dark green bands
    c.fillStyle = '#1b5e20';
    c.fillRect(cx + 2, cy, 2, 16);
    c.fillRect(cx + 7, cy, 2, 16);
    c.fillRect(cx + 12, cy, 2, 16);
    // White spine stars
    c.fillStyle = '#ffffff';
    for (let y = 2; y < 16; y += 4) {
      c.fillRect(cx + 1, cy + y, 1, 1);
      c.fillRect(cx + 5, cy + y + 2, 1, 1);
      c.fillRect(cx + 10, cy + y + 1, 1, 1);
      c.fillRect(cx + 15, cy + y + 3, 1, 1);
    }
  });

  // 26. Snow (col 6, row 2)
  drawNoiseSquare(6, 2, [240, 248, 255], 6);

  // 27. Ice (col 7, row 2)
  // Transparent pale blue
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.fillRect(7 * 16, 2 * 16, 16, 16);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7 * 16 + 2, 2 * 16 + 2);
  ctx.lineTo(7 * 16 + 14, 2 * 16 + 14);
  ctx.moveTo(7 * 16 + 10, 2 * 16 + 2);
  ctx.lineTo(7 * 16 + 14, 2 * 16 + 6);
  ctx.stroke();

  // 28. Snowy Grass Side (col 4, row 3)
  drawNoiseSquare(4, 3, [121, 85, 61], 15, (c, cx, cy) => {
    // Draw snowy top hanging down
    c.fillStyle = '#f0f8ff';
    c.fillRect(cx, cy, 16, 5);
    for (let i = 0; i < 16; i++) {
      if (i % 3 === 0) c.fillRect(cx + i, cy + 5, 1, 1);
      if (i % 5 === 0) c.fillRect(cx + i, cy + 6, 1, 1);
    }
  });

  // 29. Spruce Wood Side (col 5, row 3)
  drawNoiseSquare(5, 3, [62, 39, 35], 6, (c, cx, cy) => {
    // Thick vertical bark texture
    c.fillStyle = '#2d1510';
    for (let x = 0; x < 16; x += 3) {
      c.fillRect(cx + x + Math.floor(Math.sin(x) * 1.5), cy, 1, 16);
    }
  });

  // 30. Spruce Wood Top (col 6, row 3)
  drawNoiseSquare(6, 3, [109, 76, 65], 4, (c, cx, cy) => {
    c.fillStyle = '#4e342e';
    c.strokeRect(cx + 2, cy + 2, 12, 12);
    c.strokeRect(cx + 5, cy + 5, 6, 6);
  });

  // 31. Spruce Leaves (col 7, row 3)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(7 * 16, 3 * 16, 16, 16);
  for (let px = 0; px < 16; px++) {
    for (let py = 0; py < 16; py++) {
      if (Math.random() > 0.25) {
        const noise = (Math.random() - 0.5) * 15;
        const g = Math.min(255, Math.max(0, 50 + noise));
        const r = Math.min(255, Math.max(0, 20 + noise * 0.5));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},30)`;
        ctx.fillRect(7 * 16 + px, 3 * 16 + py, 1, 1);
      }
    }
  }

  // 32. Red Flower (col 4, row 4)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(4 * 16, 4 * 16, 16, 16);
  // Green stem
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(4 * 16 + 7, 4 * 16 + 6, 2, 10);
  ctx.fillRect(4 * 16 + 5, 4 * 16 + 10, 2, 1);
  ctx.fillRect(4 * 16 + 9, 4 * 16 + 8, 2, 1);
  // Red petals
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(4 * 16 + 5, 4 * 16 + 2, 6, 4);
  ctx.fillRect(4 * 16 + 6, 4 * 16 + 1, 4, 6);
  // Yellow center
  ctx.fillStyle = '#facc15';
  ctx.fillRect(4 * 16 + 7, 4 * 16 + 3, 2, 2);

  // 33. Yellow Flower (col 5, row 4)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(5 * 16, 4 * 16, 16, 16);
  // Green stem
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(5 * 16 + 7, 4 * 16 + 7, 2, 9);
  // Yellow head
  ctx.fillStyle = '#facc15';
  ctx.fillRect(5 * 16 + 5, 4 * 16 + 3, 6, 4);
  ctx.fillRect(5 * 16 + 6, 4 * 16 + 2, 4, 6);
  // Brown center
  ctx.fillStyle = '#78350f';
  ctx.fillRect(5 * 16 + 7, 4 * 16 + 4, 2, 2);

  // 34. Dead Bush (col 6, row 4)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(6 * 16, 4 * 16, 16, 16);
  // Twigs
  ctx.fillStyle = '#a16207';
  // Central branch
  ctx.fillRect(6 * 16 + 7, 4 * 16 + 8, 2, 8);
  ctx.fillRect(6 * 16 + 5, 4 * 16 + 5, 1, 5);
  ctx.fillRect(6 * 16 + 10, 4 * 16 + 6, 1, 4);
  // Diagonals
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(6 * 16 + 7 - i, 4 * 16 + 12 - i, 1, 1);
    ctx.fillRect(6 * 16 + 8 + i, 4 * 16 + 12 - i, 1, 1);
  }

  // 35. Birch Wood Side (col 7, row 4)
  drawNoiseSquare(7, 4, [230, 230, 230], 5, (c, cx, cy) => {
    // Horizontal dark bark scars
    c.fillStyle = '#3a3a3a';
    c.fillRect(cx + 1, cy + 3, 5, 1);
    c.fillRect(cx + 10, cy + 6, 4, 1);
    c.fillRect(cx + 3, cy + 11, 6, 1);
    c.fillRect(cx + 9, cy + 13, 5, 1);
  });

  // 36. Birch Wood Top (col 4, row 5)
  drawNoiseSquare(4, 5, [210, 205, 195], 3, (c, cx, cy) => {
    c.fillStyle = '#5c5c5c';
    c.strokeRect(cx + 3, cy + 3, 10, 10);
    c.strokeRect(cx + 6, cy + 6, 4, 4);
  });

  // 37. Birch Leaves (col 5, row 5)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(5 * 16, 5 * 16, 16, 16);
  for (let px = 0; px < 16; px++) {
    for (let py = 0; py < 16; py++) {
      if (Math.random() > 0.28) {
        const noise = (Math.random() - 0.5) * 15;
        const g = Math.min(255, Math.max(0, 120 + noise));
        const r = Math.min(255, Math.max(0, 85 + noise * 0.5));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},30)`;
        ctx.fillRect(5 * 16 + px, 5 * 16 + py, 1, 1);
      }
    }
  }

  // ==========================================
  // Farming Block Textures (Row 5: col 6-7, Row 6: col 4-7, Row 7: col 4-7)
  // ==========================================

  // 22. Apple Seed (col 6, row 5)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(6 * 16, 5 * 16, 16, 16);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(6 * 16 + 5, 5 * 16 + 8, 2, 2);
  ctx.fillRect(6 * 16 + 9, 5 * 16 + 5, 2, 2);

  // 23. Wheat Seed (col 7, row 5)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(7 * 16, 5 * 16, 16, 16);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(7 * 16 + 4, 5 * 16 + 10, 1, 2);
  ctx.fillRect(7 * 16 + 11, 5 * 16 + 4, 1, 2);
  ctx.fillRect(7 * 16 + 8, 5 * 16 + 8, 2, 1);

  // 24. Rice Seed (col 4, row 6)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(4 * 16, 6 * 16, 16, 16);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(4 * 16 + 3, 6 * 16 + 11, 1, 2);
  ctx.fillRect(4 * 16 + 10, 6 * 16 + 5, 1, 2);

  // 25. Mango Seed (col 5, row 6)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(5 * 16, 6 * 16, 16, 16);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(5 * 16 + 5, 6 * 16 + 6, 6, 4);
  ctx.fillStyle = '#ca8a04';
  ctx.strokeRect(5 * 16 + 5, 6 * 16 + 6, 6, 4);

  // 26. Wheat Crop (col 6, row 6)
  drawNoiseSquare(6, 6, [121, 85, 61], 10, (c, cx, cy) => {
    c.fillStyle = '#eab308';
    c.fillRect(cx + 3, cy + 2, 2, 10);
    c.fillRect(cx + 11, cy + 3, 2, 9);
    c.fillRect(cx + 7, cy + 1, 2, 11);
  });

  // 27. Rice Crop (col 7, row 6)
  drawNoiseSquare(7, 6, [121, 85, 61], 10, (c, cx, cy) => {
    c.fillStyle = '#22c55e';
    c.fillRect(cx + 4, cy + 4, 1, 8);
    c.fillRect(cx + 8, cy + 2, 1, 10);
    c.fillRect(cx + 12, cy + 5, 1, 7);
  });

  // 28. Mango Crop (col 4, row 7)
  drawNoiseSquare(4, 7, [121, 85, 61], 10, (c, cx, cy) => {
    c.fillStyle = '#16a34a';
    c.fillRect(cx + 6, cy + 4, 4, 8);
    c.fillStyle = '#f97316';
    c.fillRect(cx + 5, cy + 6, 2, 2);
    c.fillRect(cx + 9, cy + 8, 2, 2);
  });

  // 29. Crop Sprout (col 5, row 7)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(5 * 16, 7 * 16, 16, 16);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(5 * 16 + 7, 7 * 16 + 10, 2, 6);
  ctx.fillRect(5 * 16 + 5, 7 * 16 + 8, 2, 2);
  ctx.fillRect(5 * 16 + 9, 7 * 16 + 8, 2, 2);

  // 30. Crop Growing (col 6, row 7)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(6 * 16, 7 * 16, 16, 16);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(6 * 16 + 7, 7 * 16 + 6, 2, 10);
  ctx.fillRect(6 * 16 + 4, 7 * 16 + 5, 3, 3);
  ctx.fillRect(6 * 16 + 9, 7 * 16 + 7, 3, 3);

  // 31. Watering Can (col 7, row 7)
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(7 * 16, 7 * 16, 16, 16);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(7 * 16 + 4, 7 * 16 + 6, 8, 8);
  ctx.fillRect(7 * 16 + 12, 7 * 16 + 4, 2, 6);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(7 * 16 + 2, 7 * 16 + 8, 2, 4);

  // ==========================================
  // Construction Equipment Textures
  // ==========================================

  // Scaffolding (col 0, row 4)
  const scx = 0 * 16;
  const scy = 4 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(scx, scy, 16, 16);
  ctx.fillStyle = '#ca8a04'; // yellow metal
  ctx.strokeRect(scx + 1, scy + 1, 14, 14);
  ctx.fillRect(scx + 1, scy + 1, 1, 14);
  ctx.fillRect(scx + 14, scy + 1, 1, 14);
  ctx.beginPath();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1;
  ctx.moveTo(scx + 1, scy + 1); ctx.lineTo(scx + 15, scy + 15);
  ctx.moveTo(scx + 14, scy + 1); ctx.lineTo(scx + 1, scy + 15);
  ctx.stroke();

  // Sledgehammer (col 1, row 4)
  const shx = 1 * 16;
  const shy = 4 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(shx, shy, 16, 16);
  ctx.fillStyle = '#78350f';
  for (let i = 0; i < 11; i++) {
    ctx.fillRect(shx + i + 1, shy + 14 - i, 1, 1);
  }
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(shx + 10, shy + 2, 5, 4);
  ctx.fillStyle = '#374151';
  ctx.fillRect(shx + 9, shy + 1, 6, 2);
  ctx.fillRect(shx + 11, shy + 4, 3, 2);

  // Safety Cone (col 2, row 4)
  const sccx = 2 * 16;
  const sccy = 4 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(sccx, sccy, 16, 16);
  ctx.fillStyle = '#ea580c'; // bright orange
  ctx.fillRect(sccx + 2, sccy + 13, 12, 2);
  ctx.fillRect(sccx + 4, sccy + 9, 8, 4);
  ctx.fillStyle = '#ffffff'; // white stripe
  ctx.fillRect(sccx + 5, sccy + 6, 6, 3);
  ctx.fillStyle = '#ea580c'; // top
  ctx.fillRect(sccx + 6, sccy + 3, 4, 3);

  // Warning Barrier (col 3, row 4)
  const wbx = 3 * 16;
  const wby = 4 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(wbx, wby, 16, 16);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(wbx + 1, wby + 2, 14, 12);
  ctx.fillStyle = '#18181b';
  for (let i = 0; i < 16; i += 4) {
    ctx.beginPath();
    ctx.moveTo(wbx + i, wby + 2);
    ctx.lineTo(wbx + i + 4, wby + 14);
    ctx.lineTo(wbx + i + 2, wby + 14);
    ctx.lineTo(wbx + i - 2, wby + 2);
    ctx.fill();
  }

  // Hard Hat (col 0, row 5)
  const hhx = 0 * 16;
  const hhy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(hhx, hhy, 16, 16);
  ctx.fillStyle = '#eab308'; // bright yellow
  ctx.fillRect(hhx + 3, hhy + 6, 10, 6); // dome
  ctx.fillRect(hhx + 2, hhy + 11, 12, 2); // brim
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(hhx + 7, hhy + 5, 2, 6); // ridge
  ctx.fillStyle = '#fef08a'; // highlight
  ctx.fillRect(hhx + 5, hhy + 7, 2, 2);

  // Elevator Pulley (col 1, row 5)
  const epx = 1 * 16;
  const epy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(epx, epy, 16, 16);
  ctx.fillStyle = '#4b5563'; // outer ring
  ctx.beginPath();
  ctx.arc(epx + 8, epy + 8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d1d5db'; // inner wheel
  ctx.beginPath();
  ctx.arc(epx + 8, epy + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827'; // center spindle
  ctx.fillRect(epx + 7, epy + 7, 2, 2);

  // Name Plate (col 2, row 5)
  const npx = 2 * 16;
  const npy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(npx, npy, 16, 16);
  ctx.fillStyle = '#7c2d12'; // wood border
  ctx.fillRect(npx + 1, npy + 3, 14, 10);
  ctx.fillStyle = '#ffedd5'; // paper body
  ctx.fillRect(npx + 2, npy + 4, 12, 8);
  ctx.fillStyle = '#1e293b'; // written ink lines
  ctx.fillRect(npx + 4, npy + 6, 8, 1);
  ctx.fillRect(npx + 5, npy + 9, 6, 1);

  // Oxygen Mask (col 3, row 5)
  const omx = 3 * 16;
  const omy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(omx, omy, 16, 16);
  ctx.fillStyle = '#06b6d4'; // Cyan respirator cup
  ctx.fillRect(omx + 5, omy + 6, 6, 6);
  ctx.fillStyle = '#ffffff'; // White air filter canisters on sides
  ctx.fillRect(omx + 3, omy + 8, 2, 3);
  ctx.fillRect(omx + 11, omy + 8, 2, 3);
  ctx.fillStyle = '#1e293b'; // Dark straps
  ctx.fillRect(omx + 1, omy + 5, 4, 1);
  ctx.fillRect(omx + 11, omy + 5, 4, 1);

  // Spawn Submarine (col 4, row 5)
  const ssx = 4 * 16;
  const ssy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(ssx, ssy, 16, 16);
  ctx.fillStyle = '#eab308'; // yellow body
  ctx.fillRect(ssx + 3, ssy + 6, 10, 5);
  ctx.fillStyle = '#1e293b'; // black tower
  ctx.fillRect(ssx + 7, ssy + 3, 3, 3);

  // Seaweed (col 5, row 5)
  const swx = 5 * 16;
  const swy = 5 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(swx, swy, 16, 16);
  ctx.fillStyle = '#22c55e'; // Bright green blades
  ctx.fillRect(swx + 4, swy + 2, 2, 14);
  ctx.fillRect(swx + 10, swy + 4, 2, 12);
  ctx.fillStyle = '#15803d'; // Dark green shade
  ctx.fillRect(swx + 7, swy + 7, 2, 9);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  return texture;
}

// Helper to get texture coordinate UV array for a specific face of a block type
// The texture atlas is an 8x8 grid (columns index 0 to 7, rows index 0 to 7)
export function getFaceUVs(blockId: BlockType, face: keyof BlockConfig['textures']): number[] {
  const config = BLOCKS[blockId] || BLOCKS[BlockType.DIRT];
  const textureIndex = config.textures[face];

  // Grid width/height is 8 cells (128x128 canvas)
  const totalCols = 8;
  const totalRows = 8;
  
  // Calculate col and row based on our index mapping
  let col = 0;
  let row = 0;
  if (textureIndex >= 48) {
    col = (textureIndex - 48) % 4;
    row = 4 + Math.floor((textureIndex - 48) / 4);
  } else if (textureIndex < 16) {
    col = textureIndex % 4;
    row = Math.floor(textureIndex / 4);
  } else {
    // Weapons map to grid columns 4-7
    const wIndex = textureIndex - 16;
    col = 4 + (wIndex % 4);
    row = Math.floor(wIndex / 4);
  }

  const uMin = col / totalCols;
  const uMax = (col + 1) / totalCols;
  const vMin = 1 - (row + 1) / totalRows;
  const vMax = 1 - row / totalRows;

  // Return UV mapping for a quad (4 vertices):
  return [
    uMin, vMin,
    uMax, vMin,
    uMin, vMax,
    uMax, vMax
  ];
}
