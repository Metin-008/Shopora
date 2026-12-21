import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { PropsWithChildren, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CartItem, Product } from '@/types/product';
import { setRuntimeLanguage } from '@/constants/i18n';
import { isValidEmail } from '@/utils/email';

export type UserProfile = {
  avatarUri?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  height: string;
  weight: string;
  gender: string;
  corporateOffers: boolean;
};

export type AppLanguage = 'az' | 'tr' | 'en' | 'ru';
export type AppNotification = { id: string; title: string; message: string; time: string; icon: string; read: boolean };
export type ToastKind = 'success' | 'error' | 'warning' | 'info' | 'cart' | 'coupon' | 'delete' | 'location' | 'message' | 'payment';
export type ToastState = { message: string; kind: ToastKind; icon: keyof typeof Ionicons.glyphMap };
type AuthResult = { ok: boolean; message?: string };
type StoredAccount = { email: string; passwordHash: string };

type ShopContextValue = {
  cart: CartItem[];
  wishlist: string[];
  addToCart: (product: Product) => void;
  changeQuantity: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  removeCartItems: (ids: string[]) => void;
  toggleWishlist: (id: string) => void;
  cartCount: number;
  cartTotal: number;
  profile: UserProfile;
  updateProfile: (profile: UserProfile) => void;
  toastMessage: ToastState | null;
  showToast: (message: string, kind?: ToastKind, icon?: ToastState['icon']) => void;
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  notifications: AppNotification[];
  addNotification: (title: string, message: string, icon?: string) => void;
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  isAuthenticated: boolean;
  authReady: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (firstName: string, lastName: string, phone: string, email: string, password: string) => Promise<AuthResult>;
  resetPassword: (email: string, password: string) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const ShopContext = createContext<ShopContextValue | null>(null);
const PROFILE_STORAGE_KEY = '@shopora/profile';
const LANGUAGE_STORAGE_KEY = '@shopora/language';
const NOTIFICATION_STORAGE_KEY = '@shopora/app-notifications';
const CART_STORAGE_KEY = '@shopora/cart';
const WISHLIST_STORAGE_KEY = '@shopora/wishlist';
const ACCOUNT_STORAGE_KEY = '@shopora/account';
const SESSION_STORAGE_KEY = '@shopora/session';

// Local prototype hash. Production builds should delegate credentials to a secure auth API.
const hashPassword = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
};
const starterNotifications: AppNotification[] = [
  { id: 'welcome-order', title: 'Sifarişin yola çıxdı', message: '#SHP-20392 sifarişin kuryerə təhvil verildi.', time: '5 dəqiqə əvvəl', icon: 'cube-outline', read: false },
  { id: 'welcome-coupon', title: 'Sənə özəl 20% kupon', message: 'Seçilmiş məhsullarda bu gün istifadə edə bilərsən.', time: '2 saat əvvəl', icon: 'ticket-outline', read: false },
  { id: 'welcome-sale', title: 'Flaş endirim başladı', message: 'Elektronikada gecə yarısınadək xüsusi qiymətlər.', time: 'Dünən', icon: 'flash-outline', read: true },
];

export function ShopProvider({ children }: PropsWithChildren) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['2']);
  const [profile, setProfile] = useState<UserProfile>({
    firstName: 'Nərgiz', lastName: 'Məmmədova', email: 'nergiz@example.com',
    phone: '+994505555555', birthDate: '27.05.2004', height: '165', weight: '65',
    gender: 'Qadın', corporateOffers: false, avatarUri: '',
  });
  const [toastMessage, setToastMessage] = useState<ToastState | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>('az');
  const [notifications, setNotifications] = useState<AppNotification[]>(starterNotifications);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    // One storage read; a damaged entry must not prevent other data loading.
    AsyncStorage.multiGet([
      PROFILE_STORAGE_KEY, SESSION_STORAGE_KEY, CART_STORAGE_KEY,
      WISHLIST_STORAGE_KEY, LANGUAGE_STORAGE_KEY, NOTIFICATION_STORAGE_KEY,
    ]).then((entries) => {
      if (!active) return;
      for (const [key, saved] of entries) {
        if (saved === null) continue;
        try {
          switch (key) {
            case PROFILE_STORAGE_KEY: {
              const value = JSON.parse(saved);
              if (value && typeof value === 'object' && !Array.isArray(value)) setProfile((current) => ({ ...current, ...value }));
              break;
            }
            case SESSION_STORAGE_KEY: setIsAuthenticated(saved === 'active'); break;
            case CART_STORAGE_KEY: {
              const value = JSON.parse(saved);
              if (Array.isArray(value)) setCart(value.filter((item) => item && typeof item.id === 'string' && Number.isFinite(item.price) && Number.isInteger(item.quantity) && item.quantity > 0));
              break;
            }
            case WISHLIST_STORAGE_KEY: {
              const value = JSON.parse(saved);
              if (Array.isArray(value)) setWishlist([...new Set(value.filter((id): id is string => typeof id === 'string'))]);
              break;
            }
            case LANGUAGE_STORAGE_KEY:
              if (saved === 'az' || saved === 'tr' || saved === 'en' || saved === 'ru') {
                setLanguageState(saved); setRuntimeLanguage(saved);
              }
              break;
            case NOTIFICATION_STORAGE_KEY: {
              const value = JSON.parse(saved);
              if (Array.isArray(value)) setNotifications(value.filter((item) => item && typeof item.id === 'string').slice(0, 30));
              break;
            }
          }
        } catch { /* Keep defaults for an unreadable entry. */ }
      }
    }).catch(() => undefined).finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  const updateProfile = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile)).catch(() => undefined);
    AsyncStorage.getItem(ACCOUNT_STORAGE_KEY).then((saved) => {
      if (!saved) return;
      const account = JSON.parse(saved) as StoredAccount;
      const normalizedEmail = nextProfile.email.trim().toLowerCase();
      if (account.email !== normalizedEmail) {
        return AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ ...account, email: normalizedEmail }));
      }
    }).catch(() => undefined);
  };

  const toastAppearance = (message: string): Pick<ToastState, 'kind' | 'icon'> => {
    const text = message.toLocaleLowerCase('az');
    if (/düzgün deyil|yanlışdır|tapılmadı|saxlanmadı|mümkün olmadı|icazəsi verilmədi|keçərli deyil|müddəti bitib/.test(text)) return { kind: 'error', icon: 'close-circle-outline' };
    if (/daxil et|əvvəlcə|tamamla|ən azı|ən çox|lazımdır/.test(text)) return { kind: 'warning', icon: 'alert-circle-outline' };
    if (/artıq.*hesab|artıq.*mövcud/.test(text)) return { kind: 'info', icon: 'information-circle-outline' };
    if (/silindi|təmizləndi|çıxarıldı|ləğv edildi|bitirildi/.test(text)) return { kind: 'delete', icon: 'trash-outline' };
    if (/kupon|endirim/.test(text)) return { kind: 'coupon', icon: 'ticket-outline' };
    if (/səbət/.test(text)) return { kind: 'cart', icon: 'bag-handle-outline' };
    if (/ünvan|mövqe|xəritə|çatdırılma/.test(text)) return { kind: 'location', icon: 'location-outline' };
    if (/mesaj|göndərildi|yazışma/.test(text)) return { kind: 'message', icon: 'chatbubble-ellipses-outline' };
    if (/ödəniş|balans|kart/.test(text)) return { kind: 'payment', icon: 'card-outline' };
    if (/kopyalandı/.test(text)) return { kind: 'info', icon: 'copy-outline' };
    if (/dil/.test(text)) return { kind: 'info', icon: 'language-outline' };
    if (/dayandırıldı|deaktiv/.test(text)) return { kind: 'info', icon: 'pause-circle-outline' };
    if (/aktiv|yeniləndi|əlavə edildi|hazırdır|yadda saxlanıldı|uğurla|oxundu|izlənir/.test(text)) return { kind: 'success', icon: 'checkmark-circle-outline' };
    return { kind: 'info', icon: 'notifications-outline' };
  };

  const showToast = (message: string, kind?: ToastKind, icon?: ToastState['icon']) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const inferred = toastAppearance(message);
    setToastMessage({ message, kind: kind ?? inferred.kind, icon: icon ?? inferred.icon });
    toastTimer.current = setTimeout(() => setToastMessage(null), 2200);
  };

  const addNotification = (title: string, message: string, icon = 'notifications-outline') => {
    setNotifications((current) => {
      const next = [{ id: String(Date.now()), title, message, time: 'İndi', icon, read: false }, ...current].slice(0, 30);
      AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  };

  const setLanguage = (nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    setRuntimeLanguage(nextLanguage);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage).catch(() => undefined);
    addNotification('Dil yeniləndi', 'Tətbiqin interfeys dili uğurla dəyişdirildi.', 'language-outline');
  };

  const login = async (email: string, password: string): Promise<AuthResult> => {
    if (!isValidEmail(email)) return { ok: false, message: 'E-poçt @gmail.com, @google.com və ya @icloud.com ilə bitməlidir' };
    if (!password.trim()) return { ok: false, message: 'Şifrəni daxil et' };

    const normalizedEmail = email.trim().toLowerCase();
    const [savedAccount, savedProfile] = await AsyncStorage.multiGet([ACCOUNT_STORAGE_KEY, PROFILE_STORAGE_KEY]);
    if (!savedAccount[1]) return { ok: false, message: 'Bu e-poçtla qeydiyyatdan keçmiş hesab tapılmadı' };

    const account = JSON.parse(savedAccount[1]) as StoredAccount;
    if (account.email !== normalizedEmail || account.passwordHash !== hashPassword(password)) {
      return { ok: false, message: 'E-poçt və ya şifrə yanlışdır' };
    }

    if (savedProfile[1]) setProfile(JSON.parse(savedProfile[1]) as UserProfile);
    await AsyncStorage.setItem(SESSION_STORAGE_KEY, 'active');
    setIsAuthenticated(true);
    return { ok: true };
  };

  const register = async (firstName: string, lastName: string, phone: string, email: string, password: string): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) return { ok: false, message: 'E-poçt @gmail.com, @google.com və ya @icloud.com ilə bitməlidir' };
    const saved = await AsyncStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (saved && (JSON.parse(saved) as StoredAccount).email === normalizedEmail) {
      return { ok: false, message: 'Bu e-poçt artıq qeydiyyatdan keçib' };
    }
    const nextProfile: UserProfile = {
      firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim(), email: normalizedEmail,
      birthDate: '', height: '', weight: '', gender: 'Hamısı', corporateOffers: false, avatarUri: '',
    };
    await AsyncStorage.multiSet([
      [ACCOUNT_STORAGE_KEY, JSON.stringify({ email: normalizedEmail, passwordHash: hashPassword(password) })],
      [PROFILE_STORAGE_KEY, JSON.stringify(nextProfile)],
      [SESSION_STORAGE_KEY, 'active'],
    ]);
    setProfile(nextProfile);
    setIsAuthenticated(true);
    return { ok: true };
  };

  const resetPassword = async (email: string, password: string): Promise<AuthResult> => {
    if (!isValidEmail(email)) return { ok: false, message: 'E-poçt @gmail.com, @google.com və ya @icloud.com ilə bitməlidir' };
    const saved = await AsyncStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (!saved || (JSON.parse(saved) as StoredAccount).email !== email.trim().toLowerCase()) {
      return { ok: false, message: 'Bu e-poçtla hesab tapılmadı' };
    }
    const account = JSON.parse(saved) as StoredAccount;
    await AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ ...account, passwordHash: hashPassword(password) }));
    return { ok: true };
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
    if (!currentPassword.trim()) return { ok: false, message: 'Cari şifrəni daxil et' };
    const saved = await AsyncStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (saved) {
      const account = JSON.parse(saved) as StoredAccount;
      if (account.passwordHash !== hashPassword(currentPassword)) return { ok: false, message: 'Cari şifrə yanlışdır' };
    }
    await AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ email: profile.email.toLowerCase(), passwordHash: hashPassword(newPassword) }));
    return { ok: true };
  };

  const logout = async () => {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    setIsAuthenticated(false);
  };

  const deleteAccount = async () => {
    await AsyncStorage.multiRemove([
      ACCOUNT_STORAGE_KEY, SESSION_STORAGE_KEY, PROFILE_STORAGE_KEY, NOTIFICATION_STORAGE_KEY,
      WISHLIST_STORAGE_KEY, '@shopora/security', '@shopora/security-devices', '@shopora/settings',
      '@shopora/addresses', '@shopora/cards', '@shopora/reviewed', '@shopora/reviews-v2', '@shopora/review-drafts',
      '@shopora/used-coupons', '@shopora/selected-coupon', '@shopora/added-coupons', '@shopora/messages-v2',
      '@shopora/wallet', '@shopora/plus-membership', '@shopora/followed-stores', '@shopora/view-history-v2',
      '@shopora/history-enabled', '@shopora/product-reviews-v2', '@shopora/orders-v2',
    ]);
    setIsAuthenticated(false);
    setWishlist([]);
    setNotifications([]);
    setProfile({ firstName: '', lastName: '', email: '', phone: '+994', birthDate: '', height: '', weight: '', gender: 'Hamısı', corporateOffers: false, avatarUri: '' });
  };

  const markNotificationsRead = () => setNotifications((current) => {
    const next = current.map((item) => ({ ...item, read: true }));
    AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });

  const markNotificationRead = (id: string) => setNotifications((current) => {
    const next = current.map((item) => item.id === id ? { ...item, read: true } : item);
    AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });

  const removeNotification = (id: string) => setNotifications((current) => {
    const next = current.filter((item) => item.id !== id);
    AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });

  const clearNotifications = () => {
    setNotifications([]);
    AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, '[]').catch(() => undefined);
  };

  const addToCart = (product: Product) => {
    setCart((current) => {
      const found = current.find((item) => item.id === product.id);
      const next = found
        ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { ...product, quantity: 1 }];
      AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
    showToast('Məhsul səbətə əlavə edildi');
  };

  const changeQuantity = (id: string, delta: number) => setCart((current) => {
    const next = current.flatMap((item) => item.id !== id ? [item] : item.quantity + delta <= 0 ? [] : [{ ...item, quantity: item.quantity + delta }]);
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });
  const removeFromCart = (id: string) => {
    setCart((current) => {
      const next = current.filter((item) => item.id !== id);
      AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
    showToast('Məhsul səbətdən silindi');
  };
  const clearCart = () => {
    setCart([]);
    AsyncStorage.removeItem(CART_STORAGE_KEY).catch(() => undefined);
  };
  const removeCartItems = (ids: string[]) => setCart((current) => {
    const next = current.filter((item) => !ids.includes(item.id));
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });
  const toggleWishlist = (id: string) => setWishlist((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    AsyncStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });

  const value = useMemo(() => ({
    cart, wishlist, addToCart, changeQuantity, removeFromCart, clearCart, removeCartItems, toggleWishlist,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    cartTotal: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    profile, updateProfile, toastMessage, showToast, language, setLanguage,
    notifications, addNotification, markNotificationsRead, markNotificationRead, removeNotification, clearNotifications,
    isAuthenticated, authReady, login, register, resetPassword, changePassword, logout, deleteAccount,
  }), [cart, wishlist, profile, toastMessage, language, notifications, isAuthenticated, authReady]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error('useShop must be used inside ShopProvider');
  return value;
}
