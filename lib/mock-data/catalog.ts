import type { Product, Supplier } from '@/types'

export const SUPPLIERS: Supplier[] = [
  { id: 'sup-01', name: 'Peach State Supply Co.', contactName: 'Dana Whitfield', email: 'orders@peachstatesupply.com', phone: '(404) 555-0142', leadTimeDays: 2, onTimeRate: 0.96, rating: 4.8, categories: ['Bathroom', 'Kitchen', 'Cleaning'], website: 'peachstatesupply.com' },
  { id: 'sup-02', name: 'Southern Linen Works', contactName: 'Marcus Bell', email: 'service@southernlinen.com', phone: '(678) 555-0199', leadTimeDays: 5, onTimeRate: 0.89, rating: 4.5, categories: ['Bedroom', 'Bathroom'], website: 'southernlinen.com' },
  { id: 'sup-03', name: 'CleanSource Distributors', contactName: 'Priya Natarajan', email: 'hello@cleansource.co', phone: '(770) 555-0118', leadTimeDays: 3, onTimeRate: 0.93, rating: 4.6, categories: ['Cleaning', 'Laundry'], website: 'cleansource.co' },
  { id: 'sup-04', name: 'Atlanta Hospitality Goods', contactName: 'Tom Reyes', email: 'sales@atlhospitality.com', phone: '(404) 555-0177', leadTimeDays: 4, onTimeRate: 0.91, rating: 4.4, categories: ['Guest amenities', 'Kitchen'], website: 'atlhospitality.com' },
  { id: 'sup-05', name: 'BrightHome Wholesale', contactName: 'Alicia Moore', email: 'b2b@brighthome.com', phone: '(470) 555-0103', leadTimeDays: 3, onTimeRate: 0.94, rating: 4.7, categories: ['Kitchen', 'Bathroom', 'Laundry'], website: 'brighthome.com' },
  { id: 'sup-06', name: 'GreenLeaf Amenities', contactName: 'Jordan Kim', email: 'team@greenleafamenities.com', phone: '(404) 555-0165', leadTimeDays: 6, onTimeRate: 0.86, rating: 4.3, categories: ['Guest amenities', 'Bathroom'], website: 'greenleafamenities.com' },
  { id: 'sup-07', name: 'Metro Facility Supply', contactName: 'Ray Donovan', email: 'orders@metrofacility.com', phone: '(678) 555-0121', leadTimeDays: 7, onTimeRate: 0.82, rating: 4.1, categories: ['Maintenance'], website: 'metrofacility.com' },
  { id: 'sup-08', name: 'Hearth & Haven Provisions', contactName: 'Elena Park', email: 'care@hearthhaven.co', phone: '(770) 555-0186', leadTimeDays: 4, onTimeRate: 0.9, rating: 4.5, categories: ['Guest amenities', 'Bedroom'], website: 'hearthhaven.co' },
]

type ProductSeed = Omit<Product, 'id' | 'sku'>

const PRODUCT_SEEDS: ProductSeed[] = [
  { name: 'Toilet Paper', category: 'Bathroom', group: 'Paper products', unit: 'roll', unitPlural: 'rolls', unitCost: 0.68, supplierId: 'sup-01', aliases: ['toilet paper', 'tp', 'toilet roll', 'loo roll'] },
  { name: 'Shampoo', category: 'Bathroom', group: 'Toiletries', unit: 'bottle', unitPlural: 'bottles', unitCost: 2.4, supplierId: 'sup-06', aliases: ['shampoo'] },
  { name: 'Conditioner', category: 'Bathroom', group: 'Toiletries', unit: 'bottle', unitPlural: 'bottles', unitCost: 2.4, supplierId: 'sup-06', aliases: ['conditioner'] },
  { name: 'Body Wash', category: 'Bathroom', group: 'Toiletries', unit: 'bottle', unitPlural: 'bottles', unitCost: 2.65, supplierId: 'sup-06', aliases: ['body wash', 'shower gel'] },
  { name: 'Hand Soap', category: 'Bathroom', group: 'Toiletries', unit: 'bottle', unitPlural: 'bottles', unitCost: 1.95, supplierId: 'sup-05', aliases: ['hand soap', 'soap'] },
  { name: 'Facial Tissues', category: 'Bathroom', group: 'Paper products', unit: 'box', unitPlural: 'boxes', unitCost: 1.45, supplierId: 'sup-01', aliases: ['tissues', 'tissue', 'kleenex', 'facial tissues'] },
  { name: 'Bath Towels', category: 'Bathroom', group: 'Linens', unit: 'towel', unitPlural: 'towels', unitCost: 9.5, supplierId: 'sup-02', aliases: ['bath towels', 'bath towel', 'towels', 'towel'] },
  { name: 'Hand Towels', category: 'Bathroom', group: 'Linens', unit: 'towel', unitPlural: 'towels', unitCost: 4.25, supplierId: 'sup-02', aliases: ['hand towels', 'hand towel'] },
  { name: 'Washcloths', category: 'Bathroom', group: 'Linens', unit: 'cloth', unitPlural: 'cloths', unitCost: 1.8, supplierId: 'sup-02', aliases: ['washcloths', 'washcloth', 'face cloths'] },
  { name: 'Queen Sheet Set', category: 'Bedroom', group: 'Linens', unit: 'set', unitPlural: 'sets', unitCost: 28, supplierId: 'sup-02', aliases: ['queen sheets', 'sheet sets', 'sheets', 'queen sheet set'] },
  { name: 'King Sheet Set', category: 'Bedroom', group: 'Linens', unit: 'set', unitPlural: 'sets', unitCost: 34, supplierId: 'sup-02', aliases: ['king sheets', 'king sheet set'] },
  { name: 'Pillowcases', category: 'Bedroom', group: 'Linens', unit: 'pair', unitPlural: 'pairs', unitCost: 7.5, supplierId: 'sup-02', aliases: ['pillowcases', 'pillow cases', 'pillowcase'] },
  { name: 'Duvet Cover', category: 'Bedroom', group: 'Linens', unit: 'cover', unitPlural: 'covers', unitCost: 32, supplierId: 'sup-08', aliases: ['duvet cover', 'duvet covers', 'duvet'] },
  { name: 'Pillows', category: 'Bedroom', group: 'Linens', unit: 'pillow', unitPlural: 'pillows', unitCost: 14, supplierId: 'sup-08', aliases: ['pillows', 'pillow'] },
  { name: 'Dish Soap', category: 'Kitchen', group: 'Kitchen essentials', unit: 'bottle', unitPlural: 'bottles', unitCost: 2.2, supplierId: 'sup-05', aliases: ['dish soap', 'dishwashing liquid', 'washing up liquid'] },
  { name: 'Dishwasher Pods', category: 'Kitchen', group: 'Kitchen essentials', unit: 'pack', unitPlural: 'packs', unitCost: 8.9, supplierId: 'sup-05', aliases: ['dishwasher pods', 'dishwasher tablets', 'dishwasher detergent'] },
  { name: 'Coffee Pods', category: 'Kitchen', group: 'Kitchen essentials', unit: 'box', unitPlural: 'boxes', unitCost: 7.8, supplierId: 'sup-04', aliases: ['coffee pods', 'coffee', 'k cups', 'k-cups'] },
  { name: 'Paper Towels', category: 'Kitchen', group: 'Paper products', unit: 'roll', unitPlural: 'rolls', unitCost: 1.15, supplierId: 'sup-01', aliases: ['paper towels', 'paper towel', 'kitchen roll'] },
  { name: 'Trash Bags', category: 'Kitchen', group: 'Kitchen essentials', unit: 'box', unitPlural: 'boxes', unitCost: 6.4, supplierId: 'sup-01', aliases: ['trash bags', 'garbage bags', 'bin bags', 'trash bag'] },
  { name: 'Sponges', category: 'Kitchen', group: 'Cleaning supplies', unit: 'pack', unitPlural: 'packs', unitCost: 3.1, supplierId: 'sup-03', aliases: ['sponges', 'sponge'] },
  { name: 'Aluminum Foil', category: 'Kitchen', group: 'Kitchen essentials', unit: 'roll', unitPlural: 'rolls', unitCost: 4.6, supplierId: 'sup-05', aliases: ['aluminum foil', 'foil', 'tin foil'] },
  { name: 'All-Purpose Cleaner', category: 'Cleaning', group: 'Cleaning supplies', unit: 'bottle', unitPlural: 'bottles', unitCost: 3.6, supplierId: 'sup-03', aliases: ['all purpose cleaner', 'all-purpose cleaner', 'surface spray', 'cleaner'] },
  { name: 'Glass Cleaner', category: 'Cleaning', group: 'Cleaning supplies', unit: 'bottle', unitPlural: 'bottles', unitCost: 3.2, supplierId: 'sup-03', aliases: ['glass cleaner', 'windex', 'window cleaner'] },
  { name: 'Disinfecting Wipes', category: 'Cleaning', group: 'Cleaning supplies', unit: 'canister', unitPlural: 'canisters', unitCost: 4.4, supplierId: 'sup-03', aliases: ['disinfecting wipes', 'wipes', 'clorox wipes'] },
  { name: 'Bathroom Cleaner', category: 'Cleaning', group: 'Cleaning supplies', unit: 'bottle', unitPlural: 'bottles', unitCost: 3.9, supplierId: 'sup-03', aliases: ['bathroom cleaner', 'toilet cleaner'] },
  { name: 'Floor Cleaner', category: 'Cleaning', group: 'Cleaning supplies', unit: 'bottle', unitPlural: 'bottles', unitCost: 5.2, supplierId: 'sup-03', aliases: ['floor cleaner', 'mop solution'] },
  { name: 'Microfiber Cloths', category: 'Cleaning', group: 'Cleaning supplies', unit: 'pack', unitPlural: 'packs', unitCost: 6.5, supplierId: 'sup-03', aliases: ['microfiber cloths', 'microfiber', 'cleaning cloths'] },
  { name: 'Laundry Detergent', category: 'Laundry', group: 'Cleaning supplies', unit: 'jug', unitPlural: 'jugs', unitCost: 11.5, supplierId: 'sup-05', aliases: ['laundry detergent', 'detergent', 'laundry soap'] },
  { name: 'Dryer Sheets', category: 'Laundry', group: 'Cleaning supplies', unit: 'box', unitPlural: 'boxes', unitCost: 4.8, supplierId: 'sup-05', aliases: ['dryer sheets', 'dryer sheet'] },
  { name: 'Stain Remover', category: 'Laundry', group: 'Cleaning supplies', unit: 'bottle', unitPlural: 'bottles', unitCost: 5.4, supplierId: 'sup-03', aliases: ['stain remover', 'oxiclean'] },
  { name: 'Bleach', category: 'Laundry', group: 'Cleaning supplies', unit: 'jug', unitPlural: 'jugs', unitCost: 3.8, supplierId: 'sup-03', aliases: ['bleach'] },
  { name: 'Welcome Snack Kit', category: 'Guest amenities', group: 'Guest amenities', unit: 'kit', unitPlural: 'kits', unitCost: 6.75, supplierId: 'sup-04', aliases: ['welcome kits', 'snack kits', 'welcome snack kit', 'snacks'] },
  { name: 'Bottled Water', category: 'Guest amenities', group: 'Guest amenities', unit: 'bottle', unitPlural: 'bottles', unitCost: 0.45, supplierId: 'sup-04', aliases: ['bottled water', 'water bottles', 'water'] },
  { name: 'Tea Assortment', category: 'Guest amenities', group: 'Guest amenities', unit: 'box', unitPlural: 'boxes', unitCost: 5.2, supplierId: 'sup-08', aliases: ['tea', 'tea bags', 'tea assortment'] },
  { name: 'Dental Kit', category: 'Guest amenities', group: 'Toiletries', unit: 'kit', unitPlural: 'kits', unitCost: 1.2, supplierId: 'sup-06', aliases: ['dental kits', 'toothbrush', 'toothbrushes', 'dental kit'] },
  { name: 'Guest Slippers', category: 'Guest amenities', group: 'Guest amenities', unit: 'pair', unitPlural: 'pairs', unitCost: 2.9, supplierId: 'sup-08', aliases: ['slippers', 'guest slippers'] },
  { name: 'Shower Caps', category: 'Guest amenities', group: 'Toiletries', unit: 'cap', unitPlural: 'caps', unitCost: 0.35, supplierId: 'sup-06', aliases: ['shower caps', 'shower cap'] },
  { name: 'LED Light Bulbs', category: 'Maintenance', group: 'Maintenance', unit: 'bulb', unitPlural: 'bulbs', unitCost: 3.4, supplierId: 'sup-07', aliases: ['light bulbs', 'bulbs', 'light bulb'] },
  { name: 'AA Batteries', category: 'Maintenance', group: 'Maintenance', unit: 'pack', unitPlural: 'packs', unitCost: 7.2, supplierId: 'sup-07', aliases: ['batteries', 'aa batteries', 'battery'] },
  { name: 'HVAC Air Filters', category: 'Maintenance', group: 'Maintenance', unit: 'filter', unitPlural: 'filters', unitCost: 12.5, supplierId: 'sup-07', aliases: ['air filters', 'air filter', 'hvac filter', 'filters'] },
]

const CATEGORY_CODE: Record<Product['category'], string> = {
  Bathroom: 'BTH',
  Bedroom: 'BED',
  Kitchen: 'KIT',
  Cleaning: 'CLN',
  Laundry: 'LDY',
  'Guest amenities': 'AMN',
  Maintenance: 'MNT',
}

export const PRODUCTS: Product[] = PRODUCT_SEEDS.map((p, i) => ({
  ...p,
  id: `prd-${String(i + 1).padStart(2, '0')}`,
  sku: `SP-${CATEGORY_CODE[p.category]}-${String(1000 + i * 7).padStart(4, '0')}`,
}))

export const productByName = (name: string) => PRODUCTS.find((p) => p.name === name)!

/** Products every property keeps on hand, with base daily usage per bedroom. */
export const CORE_STOCK: { name: string; perBedroom: number }[] = [
  { name: 'Toilet Paper', perBedroom: 1.4 },
  { name: 'Shampoo', perBedroom: 0.55 },
  { name: 'Conditioner', perBedroom: 0.45 },
  { name: 'Body Wash', perBedroom: 0.45 },
  { name: 'Hand Soap', perBedroom: 0.25 },
  { name: 'Bath Towels', perBedroom: 0.6 },
  { name: 'Hand Towels', perBedroom: 0.4 },
  { name: 'Queen Sheet Set', perBedroom: 0.12 },
  { name: 'Dish Soap', perBedroom: 0.1 },
  { name: 'Dishwasher Pods', perBedroom: 0.06 },
  { name: 'Coffee Pods', perBedroom: 0.18 },
  { name: 'Paper Towels', perBedroom: 0.5 },
  { name: 'Trash Bags', perBedroom: 0.08 },
  { name: 'All-Purpose Cleaner', perBedroom: 0.1 },
  { name: 'Laundry Detergent', perBedroom: 0.05 },
  { name: 'Bottled Water', perBedroom: 1.2 },
]

export const OPTIONAL_STOCK: { name: string; perBedroom: number }[] = [
  { name: 'Facial Tissues', perBedroom: 0.15 },
  { name: 'Washcloths', perBedroom: 0.35 },
  { name: 'Pillowcases', perBedroom: 0.1 },
  { name: 'Sponges', perBedroom: 0.06 },
  { name: 'Glass Cleaner', perBedroom: 0.05 },
  { name: 'Disinfecting Wipes', perBedroom: 0.08 },
  { name: 'Bathroom Cleaner', perBedroom: 0.07 },
  { name: 'Dryer Sheets', perBedroom: 0.05 },
  { name: 'Welcome Snack Kit', perBedroom: 0.2 },
  { name: 'Tea Assortment', perBedroom: 0.05 },
  { name: 'Dental Kit', perBedroom: 0.3 },
  { name: 'Guest Slippers', perBedroom: 0.25 },
  { name: 'LED Light Bulbs', perBedroom: 0.02 },
  { name: 'AA Batteries', perBedroom: 0.02 },
  { name: 'King Sheet Set', perBedroom: 0.08 },
  { name: 'Microfiber Cloths', perBedroom: 0.04 },
  { name: 'Floor Cleaner', perBedroom: 0.04 },
  { name: 'Shower Caps', perBedroom: 0.3 },
  { name: 'Aluminum Foil', perBedroom: 0.02 },
  { name: 'Stain Remover', perBedroom: 0.02 },
  { name: 'Bleach', perBedroom: 0.02 },
  { name: 'Duvet Cover', perBedroom: 0.03 },
  { name: 'Pillows', perBedroom: 0.03 },
  { name: 'HVAC Air Filters', perBedroom: 0.01 },
]
