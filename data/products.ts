import { Product } from '@/types/product';

export const categories = [
  { id: 'all', name: 'Hamısı', icon: 'grid-outline', color: '#FFE8E1' },
  { id: 'electronics', name: 'Elektronika', icon: 'phone-portrait-outline', color: '#E8F0FF' },
  { id: 'fashion', name: 'Geyim', icon: 'shirt-outline', color: '#F3E8FF' },
  { id: 'home', name: 'Ev', icon: 'home-outline', color: '#E6F8EE' },
  { id: 'sports', name: 'İdman', icon: 'bicycle-outline', color: '#FFF4D9' },
] as const;

const featuredProducts: Product[] = [
  {
    id: '1', name: 'Air Max Pulse', category: 'fashion', price: 189.99, oldPrice: 229.99, isFlash: true,
    rating: 4.8, reviews: 128, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',
    description: 'Gündəlik rahatlıq və müasir görünüş üçün hazırlanmış yüngül, nəfəsalan idman ayaqqabısı.',
    colors: ['#E94135', '#111111', '#ECECEC'],
  },
  {
    id: '2', name: 'Minimal Qulaqlıq', category: 'electronics', price: 79.90,
    rating: 4.6, reviews: 86, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900',
    description: 'Dərin bas, aydın səs və uzun batareya ömrü ilə simsiz dinləmə təcrübəsi.',
    colors: ['#E8C7A5', '#222222', '#FFFFFF'],
  },
  {
    id: '3', name: 'Smart Watch S8', category: 'electronics', price: 129.00, oldPrice: 149.00,
    rating: 4.7, reviews: 214, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900',
    description: 'Aktivliyinizi izləyin, bildirişləri görün və gününüzü daha rahat planlaşdırın.',
    colors: ['#111111', '#D9D9D9', '#E7B6AA'],
  },
  {
    id: '4', name: 'Dəri Bel Çantası', category: 'fashion', price: 54.50,
    rating: 4.5, reviews: 57, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900',
    description: 'Zərif dizaynlı, gündəlik əşyalarınız üçün funksional və keyfiyyətli çanta.',
    colors: ['#8B5E3C', '#1B1B1B', '#D0B49F'],
  },
  {
    id: '5', name: 'Keramika Vaza', category: 'home', price: 39.99,
    rating: 4.9, reviews: 43, image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=900',
    description: 'İnteryerdə sakit və minimalist atmosfer yaradan əl işi keramika vaza.',
    colors: ['#E7DFD5', '#A8A29E'],
  },
  {
    id: '6', name: 'Yoga Mat Pro', category: 'sports', price: 44.00,
    rating: 4.7, reviews: 92, image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=900',
    description: 'Sürüşməyən səth və rahat qalınlıq ilə evdə və zalda məşq üçün ideal seçim.',
    colors: ['#7C6BAE', '#628E75', '#D98472'],
  },
];

type CatalogCategory = Exclude<(typeof categories)[number]['id'], 'all'>;

const catalog: Record<CatalogCategory, {
  types: string[];
  keywords: string[];
  styles: string[];
  models: string[];
  images: string[];
  prices: number[];
  description: string;
  palettes: string[][];
}> = {
  electronics: {
    types: ['Simsiz Qulaqlıq', 'Ağıllı Saat', 'Portativ Dinamik', 'Powerbank', 'Planşet'],
    keywords: ['wireless-headphones', 'smart-watch', 'portable-speaker', 'power-bank', 'tablet-device'],
    styles: ['Nova', 'Pulse', 'Aero', 'Quantum', 'Vision'],
    models: ['Mini', 'Pro', 'Max', 'Air', 'Ultra'],
    images: [
      'photo-1505740420928-5e560c06d30e', 'photo-1523275335684-37898b6baf30',
      'photo-1608043152269-423dbba4e7e1', 'photo-1609592424824-64d234c3c10c',
      'photo-1544244015-0df4b3ffc6b0',
    ],
    prices: [59.9, 129.9, 79.9, 44.9, 289.9],
    description: 'Gündəlik istifadə üçün güclü performans, müasir dizayn və uzunmüddətli enerji təklif edən texnoloji məhsul.',
    palettes: [['#111827', '#64748B', '#F8FAFC'], ['#1E3A8A', '#38BDF8', '#FFFFFF'], ['#18181B', '#A1A1AA', '#F4F4F5']],
  },
  fashion: {
    types: ['İdman Ayaqqabısı', 'Şəhər Çantası', 'Oversize Köynək', 'Klassik Gödəkçə', 'Günəş Eynəyi'],
    keywords: ['sneakers', 'fashion-bag', 'oversize-shirt', 'fashion-jacket', 'sunglasses'],
    styles: ['Urban', 'Aura', 'Velvet', 'Motion', 'Icon'],
    models: ['Classic', 'Studio', 'Essential', 'Limited', 'Premium'],
    images: [
      'photo-1542291026-7eec264c27ff', 'photo-1553062407-98eeb64c6a62',
      'photo-1521572163474-6864f9cf17ab', 'photo-1551028719-00167b16eac5',
      'photo-1511499767150-a48a237f0083',
    ],
    prices: [94.9, 54.9, 32.9, 109.9, 39.9],
    description: 'Rahatlıq və müasir görünüşü birləşdirən, gündəlik kombinlərə asanlıqla uyğunlaşan dəbli seçim.',
    palettes: [['#111111', '#E5E7EB', '#FFFFFF'], ['#7C2D12', '#D6B48C', '#F5F0E8'], ['#312E81', '#C4B5FD', '#FAFAFA']],
  },
  home: {
    types: ['Dekorativ Vaza', 'Masa Lampası', 'Yumşaq Yastıq', 'Saxlama Səbəti', 'Divar Saatı'],
    keywords: ['decorative-vase', 'table-lamp', 'decorative-pillow', 'storage-basket', 'wall-clock'],
    styles: ['Nordic', 'Serene', 'Luna', 'Terra', 'Harmony'],
    models: ['Natural', 'Modern', 'Soft', 'Artisan', 'Signature'],
    images: [
      'photo-1618220179428-22790b461013', 'photo-1507473885765-e6ed057f782c',
      'photo-1584100936595-c0654b55a2e2', 'photo-1523413651479-597eb2da0ad6',
      'photo-1563861826100-9cb868fdbe1c',
    ],
    prices: [34.9, 49.9, 27.9, 22.9, 44.9],
    description: 'Evinizə isti və zərif atmosfer qatan, funksionallığı sadə və estetik dizaynla birləşdirən interyer məhsulu.',
    palettes: [['#D6C7B2', '#F5F1EA', '#8B7355'], ['#A8A29E', '#E7E5E4', '#57534E'], ['#78909C', '#ECEFF1', '#37474F']],
  },
  sports: {
    types: ['Yoga Matı', 'Fitnes Çantası', 'Su Butulkası', 'Qaçış Ayaqqabısı', 'Məşq Dəsti'],
    keywords: ['yoga-mat', 'gym-bag', 'sports-water-bottle', 'running-shoes', 'fitness-equipment'],
    styles: ['Active', 'Sprint', 'Balance', 'Peak', 'Energy'],
    models: ['Flex', 'Core', 'Move', 'Elite', 'Endurance'],
    images: [
      'photo-1601925260368-ae2f83cf8b7f', 'photo-1553062407-98eeb64c6a62',
      'photo-1602143407151-7111542de6e8', 'photo-1542291026-7eec264c27ff',
      'photo-1517836357463-d25dfeac3438',
    ],
    prices: [39.9, 49.9, 19.9, 99.9, 44.9],
    description: 'Məşq zamanı rahat hərəkət və etibarlı istifadə üçün hazırlanmış davamlı, yüngül və praktik idman məhsulu.',
    palettes: [['#166534', '#86EFAC', '#F0FDF4'], ['#7E22CE', '#D8B4FE', '#FAF5FF'], ['#9F1239', '#FDA4AF', '#FFF1F2']],
  },
};

const productPhotoUrl = (photo: string, sequence: number, variantIndex = 0, imageIndex = 0) => {
  const crops = ['center', 'left', 'right', 'top', 'bottom', 'faces', 'entropy'];
  return `https://images.unsplash.com/${photo}?w=900&h=900&auto=format&fit=crop&q=88&crop=${crops[imageIndex % crops.length]}&ixid=shopora-product-${sequence}-${variantIndex}-${imageIndex}`;
};

const generatedProducts: Product[] = (Object.entries(catalog) as [CatalogCategory, typeof catalog[CatalogCategory]][]).flatMap(([category, group], categoryIndex) =>
  group.types.flatMap((type, typeIndex) =>
    group.styles.flatMap((style, styleIndex) =>
      group.models.map((model, modelIndex) => {
        const sequence = categoryIndex * 125 + typeIndex * 25 + styleIndex * 5 + modelIndex + 1;
        const price = Number((group.prices[typeIndex] + styleIndex * 4.5 + modelIndex * 6.25 + (sequence % 5) * 1.1).toFixed(2));
        const hasDiscount = sequence % 3 === 0 || sequence % 7 === 0;
        const photo = group.images[typeIndex];
        const palette = group.palettes[(styleIndex + modelIndex) % group.palettes.length];
        const variants = palette.map((color, colorIndex) => {
          const imageCount = 3 + ((sequence + colorIndex * 2) % 5);
          return {
            color,
            images: Array.from({ length: imageCount }, (_, imageIndex) => productPhotoUrl(photo, sequence, colorIndex, imageIndex)),
          };
        });
        const gallery = variants[0].images;
        return {
          id: `catalog-${sequence}`,
          name: `${style} ${type} ${model}`,
          category,
          price,
          oldPrice: hasDiscount ? Number((price * (1.12 + (sequence % 4) * 0.04)).toFixed(2)) : undefined,
          isFlash: hasDiscount && sequence % 11 === 0,
          rating: Number((4.1 + (sequence % 9) * 0.1).toFixed(1)),
          reviews: 18 + (sequence * 37) % 2480,
          image: gallery[0],
          images: gallery,
          variants,
          description: `${style} ${type} ${model}. ${group.description}`,
          colors: palette,
        } satisfies Product;
      })
    )
  )
);

const withGallery = (product: Product): Product => {
  if (product.variants?.length) return product;
  const seed = Number(product.id.replace(/\D/g, '')) || 1;
  const crops = ['center', 'left', 'right', 'top', 'bottom', 'faces', 'entropy'];
  const separator = product.image.includes('?') ? '&' : '?';
  const variants = product.colors.map((color, colorIndex) => {
    const imageCount = 3 + ((seed + colorIndex * 2) % 5);
    return { color, images: Array.from({ length: imageCount }, (_, imageIndex) => `${product.image}${separator}auto=format&fit=crop&w=1200&h=1200&q=88&crop=${crops[imageIndex]}&blend=${color.replace('#', '')}&bm=multiply&balph=${colorIndex === 2 ? 12 : 24}&ixid=shopora-featured-${seed}-${colorIndex}-${imageIndex}`) };
  });
  return { ...product, image: variants[0].images[0], images: variants[0].images, variants };
};

export const products: Product[] = [...featuredProducts, ...generatedProducts].map(withGallery);

export const findProduct = (id: string) => products.find((item) => item.id === id);
