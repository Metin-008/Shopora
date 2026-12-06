export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  isFlash?: boolean;
  rating: number;
  reviews: number;
  image: string;
  images?: string[];
  variants?: { color: string; images: string[] }[];
  description: string;
  colors: string[];
};

export type CartItem = Product & { quantity: number };
