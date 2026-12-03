import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, ImageSourcePropType, ScrollView, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { LocalizedText as Text } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { products } from '@/data/products';

type ProductCategory = 'fashion' | 'home' | 'electronics' | 'sports';
type CategoryConfig = { title: string; subtitle: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string; productCategory: ProductCategory; sections: string[] };

const configs: Record<string, CategoryConfig> = {
  women: { title: 'Qadın', subtitle: 'Yeni mövsüm geyimləri, ayaqqabılar və aksesuarlar', icon: 'woman-outline', color: '#FF4FA3', productCategory: 'fashion', sections: ['Geyim', 'Ayaqqabı və çanta', 'Saat və aksesuar', 'Ev və iç geyim', 'Kosmetika'] },
  men: { title: 'Kişi', subtitle: 'Gündəlik və klassik üslub üçün seçilmiş məhsullar', icon: 'man-outline', color: '#2585E8', productCategory: 'fashion', sections: ['Geyim', 'Ayaqqabı və çanta', 'Şəxsi baxım', 'Saat və aksesuar', 'İç geyim'] },
  family: { title: 'Ana və uşaq', subtitle: 'Ana və uşaqlar üçün rahat, etibarlı seçimlər', icon: 'happy-outline', color: '#F59E0B', productCategory: 'fashion', sections: ['Körpə', 'Ana və körpə baxımı', 'Qız uşağı', 'Oğlan uşağı', 'Oyuncaq', 'Uşaq arabası və ləvazimat'] },
  home: { title: 'Ev və mebel', subtitle: 'Evinin hər guşəsi üçün zövqlü və praktik məhsullar', icon: 'home-outline', color: '#00A98F', productCategory: 'home', sections: ['Mətbəx və süfrə', 'Hamam', 'Bağ və həyət', 'Ev tekstili', 'Dekorasiya', 'İşıqlandırma', 'Mebel', 'Məişət əşyaları'] },
  market: { title: 'Supermarket', subtitle: 'Gündəlik ehtiyacların rahat və sürətli alış-verişi', icon: 'basket-outline', color: '#F27A1A', productCategory: 'home', sections: ['Meyvə və tərəvəz', 'Səhər yeməyi', 'İçkilər', 'Qəlyanaltı', 'Təmizlik', 'Şəxsi qulluq', 'Ev ehtiyacları'] },
  beauty: { title: 'Kosmetika', subtitle: 'Baxım, makiyaj və gözəllik üçün seçilənlər', icon: 'sparkles-outline', color: '#D946EF', productCategory: 'fashion', sections: ['Makiyaj', 'Dəriyə qulluq', 'Saç baxımı', 'Ətir', 'Dırnaq', 'Bədən baxımı', 'Gözəllik cihazları'] },
  accessory: { title: 'Saat və aksesuar', subtitle: 'Görünüşünü tamamlayan saat və aksesuarlar', icon: 'watch-outline', color: '#7C5CFF', productCategory: 'fashion', sections: ['Qadın saatı', 'Kişi saatı', 'Günəş eynəyi', 'Zinət əşyaları', 'Kəmər', 'Pulqabı', 'Papaq'] },
  electronics: { title: 'Elektronika', subtitle: 'Texnologiya, ağıllı cihazlar və aksessuarlar', icon: 'phone-portrait-outline', color: '#00A1E4', productCategory: 'electronics', sections: ['Kiçik ev alətləri', 'Telefon', 'Şəxsi baxım alətləri', 'Geyilə bilən texnologiya', 'Böyük məişət texnikası', 'Kompüter və planşet', 'TV, görüntü və səs', 'Elektronika aksesuarları', 'Oyun', 'Foto və kamera'] },
  sports: { title: 'İdman və outdoor', subtitle: 'Aktiv həyat, məşq və outdoor üçün lazım olanlar', icon: 'football-outline', color: '#10A875', productCategory: 'sports', sections: ['Fitnes', 'Qaçış', 'Futbol', 'Outdoor', 'Velosiped', 'Yoga', 'İdman geyimi'] },
  books: { title: 'Kitab, dəftər və hobbi', subtitle: 'Oxu, yaradıcılıq, məktəb və hobbi məhsulları', icon: 'book-outline', color: '#8B5E3C', productCategory: 'home', sections: ['Bədii ədəbiyyat', 'Uşaq kitabları', 'Dərs vəsaiti', 'Dəftər və qələm', 'Rəsm', 'Musiqi', 'Hobbi dəstləri'] },
  auto: { title: 'Avtomobil və motosiklet', subtitle: 'Avtomobil və motosiklet üçün faydalı aksesuarlar', icon: 'car-sport-outline', color: '#475569', productCategory: 'electronics', sections: ['Avtomobil aksesuarı', 'Telefon tutacağı', 'Təmizlik və baxım', 'Elektronika', 'Motosiklet', 'Ehtiyat hissəsi', 'Səyahət'] },
};

const tabs = [{ id: 'special', title: 'Sənə özəl' }, ...Object.entries(configs).map(([id, item]) => ({ id, title: item.title }))];
const sectionIcons: React.ComponentProps<typeof Ionicons>['name'][] = ['sparkles-outline', 'grid-outline', 'bag-handle-outline', 'pricetag-outline', 'heart-outline', 'flash-outline', 'diamond-outline', 'apps-outline'];

const tileCatalog: Record<string, Record<string, string[]>> = {
  women: {
    'Yeni gələnlər': ['Yeni sezon don', 'Oversize köynək', 'Klassik şalvar', 'Midi ətək', 'Cins gödəkçə', 'Trençkot', 'Böyük ölçü geyim', 'Zərif bluz', 'Gündəlik kombin'],
    Geyim: ['Don', 'T-shirt', 'Köynək', 'Şalvar', 'Ətək', 'Cins şalvar', 'Şort', 'Bluz', 'Gödəkçə', 'Trençkot', 'Bodi', 'Dəst geyim'],
    Ayaqqabı: ['Sneaker', 'Hündürdaban ayaqqabı', 'Babet', 'Loafer', 'Sandalet', 'Gündəlik ayaqqabı', 'Bot', 'Çəkmə', 'İdman ayaqqabısı'],
    Çanta: ['Çiyin çantası', 'Əl çantası', 'Bel çantası', 'Səyahət çantası', 'Sırt çantası', 'Mini çanta', 'Noutbuk çantası', 'Pulqabı', 'Kartlıq'],
    Aksesuar: ['Günəş eynəyi', 'Qol saatı', 'Boyunbağı', 'Sırğa', 'Bilərzik', 'Şapka', 'Saç aksesuarı', 'Kəmər', 'Şərf'],
    'Alt geyim': ['Alt geyim dəsti', 'Büstqalter', 'Külot', 'Atlet', 'Gecəlik', 'Pijama dəsti', 'Corab', 'Termal geyim', 'Ev geyimi'],
  },
  men: {
    'Yeni gələnlər': ['Polo köynək', 'T-shirt', 'Klassik köynək', 'Şalvar', 'Şort', 'Sweatshirt', 'Gödəkçə', 'Kostyum', 'Cins şalvar'],
    Köynək: ['Polo köynək', 'Klassik köynək', 'T-shirt', 'Oversize T-shirt', 'Sweatshirt', 'Sviter', 'Atlet', 'Forma', 'Gündəlik köynək'],
    Şalvar: ['Klassik şalvar', 'Cins şalvar', 'Kargo şalvar', 'Şort', 'İdman şalvarı', 'Kətan şalvar', 'Jogger', 'Kostyum şalvarı', 'Bermuda'],
    Ayaqqabı: ['Sneaker', 'Klassik ayaqqabı', 'Loafer', 'Sandalet', 'Krampon', 'Yürüş ayaqqabısı', 'Outdoor ayaqqabı', 'Bot', 'İş ayaqqabısı'],
    Gödəkçə: ['Klassik pencək', 'Dəri gödəkçə', 'Şişmə gödəkçə', 'Cins gödəkçə', 'Palto', 'Jilet', 'Yağmurluq', 'Bomber', 'Kostyum'],
    Saat: ['Qol saatı', 'Ağıllı saat', 'Günəş eynəyi', 'Pulqabı', 'Kəmər', 'Çanta', 'Şapka', 'Bilərzik', 'Kartlıq'],
  },
  family: {
    'Körpə geyimi': ['Körpə dəsti', 'Yeni doğulan geyimi', 'Tulum', 'Bodi', 'Körpə ayaqqabısı', 'Elbisə', 'Şort', 'Pijama', 'Xəstəxana çıxış dəsti'],
    'Uşaq geyimi': ['Uşaq elbisəsi', 'Sweatshirt', 'İdman ayaqqabısı', 'Eşofman', 'Pijama', 'T-shirt', 'Şort', 'Gödəkçə', 'Məktəb çantası'],
    Oyuncaq: ['Öyrədici oyuncaq', 'Oyuncaq maşın', 'Oyuncaq kukla', 'Oyun xəmiri', 'Konstruktor', 'Peluş oyuncaq', 'Fiqur', 'Taxta oyuncaq', 'Puzzle'],
    'Uşaq otağı': ['Uşaq çarpayısı', 'Oyun evi', 'Uşaq masası', 'Gecə lampası', 'Oyuncaq dolabı', 'Yataq dəsti', 'Uşaq xalçası', 'Təhlükəsizlik baryeri', 'Otaq dekoru'],
    Qidalanma: ['Uşaq yeməyi', 'Biberon', 'Əmzik', 'Alışdırma stəkanı', 'Mama önlüyü', 'Yemək qabı', 'Mama stulu', 'Qida termosu', 'Süd nasosu'],
    Məktəb: ['Məktəb çantası', 'Qələm qutusu', 'Dəftər dəsti', 'Rəsm ləvazimatı', 'Su qabı', 'Kitab', 'Masa lampası', 'Lunch box', 'Yazı dəsti'],
    'Ana üçün': ['Süd nasosu', 'Ana çantası', 'Daşıyıcı kenquru', 'Hamilə geyimi', 'Əmizdirmə yastığı', 'Baxım dəsti', 'Uşaq kamerası', 'Ana qucağı', 'Səyahət sistemi'],
  },
  electronics: {
    Telefon: ['iPhone', 'Android telefon', 'Yenilənmiş telefon', 'Şarj cihazı', 'Powerbank', 'Telefon qabı', 'Ekran qoruyucu', 'Telefon tutacağı', 'Data kabeli'],
    Kompüter: ['Noutbuk', 'Masaüstü kompüter', 'Monitor', 'Klaviatura', 'Mouse', 'SSD disk', 'Printer', 'Web kamera', 'Noutbuk çantası'],
    'TV və səs': ['Smart TV', 'Soundbar', 'Bluetooth dinamik', 'Proyektor', 'Ev kinoteatrı', 'Radio', 'TV box', 'Pult', 'Mikrofon'],
    Qulaqlıq: ['Simsiz qulaqlıq', 'Qulaqüstü qulaqlıq', 'Boyun bantlı qulaqlıq', 'Oyun qulaqlığı', 'Studia qulaqlığı', 'Uşaq qulaqlığı', 'Qulaqlıq qabı', 'Adapter', 'Mikrofonlu qulaqlıq'],
    'Ağıllı saat': ['Ağıllı saat', 'Uşaq ağıllı saatı', 'Ağıllı bilərzik', 'Saat qayışı', 'Saat qoruyucusu', 'Fitnes izləyici', 'GPS saat', 'Nəbz ölçən saat', 'Şarj stendi'],
    'Məişət texnikası': ['Tozsoran', 'Ütü', 'Qəhvə maşını', 'Blender', 'Çaydan', 'Airfryer', 'Soyuducu', 'Paltaryuyan', 'Qabyuyan'],
    Oyun: ['Oyun konsolu', 'Gamepad', 'VR eynək', 'Oyun klaviaturası', 'Oyun mouse-u', 'Oyun monitoru', 'Sükan dəsti', 'Oyun kreslosu', 'Yaddaş kartı'],
  },
};

const referenceTileCatalog: Record<string, Record<string, string[]>> = {
  women: {
    Geyim: ['Hamısına bax', 'Don', 'T-shirt', 'Köynək', 'Şalvar', 'Ətək', 'Cins şalvar', 'Şort və bermuda', 'Bluz', 'Gödəkçə', 'Təvazökar geyim', 'Bodi', 'Cins gödəkçə', 'Böyük ölçü', 'Trençkot'],
    'Ayaqqabı və çanta': ['Hamısına bax', 'Sneaker', 'Hündürdaban ayaqqabı', 'Çiyin çantası', 'Tərlik', 'Sandalet', 'Babet', 'Loafer', 'Pulqabı və kartlıq', 'Ziyafət ayaqqabısı', 'Əl çantası', 'Gündəlik ayaqqabı', 'Çamadan', 'Bot', 'Çəkmə'],
    'Saat və aksesuar': ['Hamısına bax', 'Günəş eynəyi', 'Qol saatı', 'Zinət əşyası', 'Şapka', 'Saç aksesuarı', 'Saat dəsti', 'Kəmər'],
    'Ev və iç geyim': ['Hamısına bax', 'Corab', 'Pijama dəsti', 'Külot', 'Büstqalter', 'Atlet', 'Bokser', 'Gecəlik', 'Alt geyim dəsti', 'Ev geyimi'],
    Kosmetika: ['Hamısına bax', 'Dəriyə qulluq', 'Makiyaj', 'Ətir', 'Saç baxımı', 'Günəş məhsulları'],
  },
  men: {
    Geyim: ['Hamısına bax', 'Polo köynək', 'T-shirt', 'Klassik köynək', 'Şalvar', 'Şort', 'Sweatshirt', 'Gödəkçə', 'Kostyum', 'İdman şalvarı', 'Cins şalvar', 'Jilet', 'Forma', 'Sviter', 'Mont'],
    'Ayaqqabı və çanta': ['Hamısına bax', 'Sneaker', 'Gündəlik ayaqqabı', 'Klassik ayaqqabı', 'Tərlik', 'Pulqabı və kartlıq', 'Loafer', 'Sandalet', 'Əl çantası', 'Krampon', 'Sırt çantası', 'Yürüş ayaqqabısı', 'Outdoor ayaqqabı', 'İdman ayaqqabısı', 'İş botu'],
    'Şəxsi baxım': ['Hamısına bax', 'Ətir', 'Şəxsi sağlamlıq', 'Təraş bıçağı', 'Günəş məhsulları'],
    'Saat və aksesuar': ['Hamısına bax', 'Qol saatı', 'Günəş eynəyi', 'Pulqabı', 'Kəmər', 'Çanta', 'Şapka', 'Bilərzik'],
    'İç geyim': ['Hamısına bax', 'Bokser', 'Corab', 'Pijama', 'Atlet'],
  },
  family: {
    Körpə: ['Körpə dəsti', 'Körpə ayaqqabısı', 'Xəstəxana çıxış dəsti', 'Yeni doğulan geyimi', 'Tulum', 'Bodi', 'T-shirt və atlet', 'Elbisə', 'Şort'],
    'Ana və körpə baxımı': ['Körpə bezi', 'Körpə yeməyi', 'Körpə hədiyyəsi', 'Nəm salfet', 'Hamam və tualet', 'Körpə baxımı', 'Körpə əlavə qidası', 'Təmizlik məhsulu', 'Biberon və əmzik', 'Süd nasosu', 'Mama önlüyü', 'Alışdırma stəkanı'],
    'Qız uşağı': ['Elbisə', 'Sweatshirt', 'İdman ayaqqabısı', 'Eşofman', 'Ev geyimi və pijama', 'T-shirt və atlet', 'Tayt', 'Gündəlik ayaqqabı', 'Şort', 'Mont', 'Oyun evi', 'Oyuncaq kukla', 'Ağıllı uşaq saatı'],
    'Oğlan uşağı': ['Sweatshirt', 'İdman ayaqqabısı', 'Eşofman', 'Alt geyim və pijama', 'T-shirt və atlet', 'Gündəlik ayaqqabı', 'Məktəb çantası', 'Şort', 'Köynək', 'Mont', 'Oyuncaq maşın', 'Akkumulyatorlu maşın', 'Ağıllı uşaq saatı'],
    Oyuncaq: ['Öyrədici oyuncaq', 'Oyuncaq maşın', 'Oyuncaq körpə', 'Məktəbə hazırlıq', 'Oyun xəmiri', 'Konstruktor', 'Həyətdə oyun', 'Skuter və pedallı nəqliyyat', 'Peluş oyuncaq', 'Fiqur', 'Taxta oyuncaq', 'Puzzle', 'Rəsm lövhəsi', 'Məntiq oyunu'],
    'Uşaq arabası və ləvazimat': ['Körpə arabası', 'Səyahət sistemi', 'Əkiz uşaq arabası', 'Üçtəkərli velosiped', 'Avtomobil oturacağı', 'Oyun parkı', 'Ana qucağı', 'Mama stulu', 'Kenquru', 'Yürüyəcək', 'Ana çantası', 'Uşaq kamerası'],
  },
  electronics: {
    'Kiçik ev alətləri': ['Tozsoran', 'Ütü', 'Qəhvə maşını', 'Robot tozsoran', 'Blender', 'Çay maşını', 'Tost maşını', 'Airfryer', 'Elektrik çaydanı', 'Hava təmizləyici', 'Nəmləndirici'],
    Telefon: ['iPhone', 'Android telefon', 'Yenilənmiş telefon', 'İdxal telefon', 'Şarj cihazı', 'Powerbank', 'Telefon qabı', 'Ekran qoruyucu'],
    'Şəxsi baxım alətləri': ['Saç düzləşdirici', 'Saç buran', 'Fen', 'Təraş maşını', 'Epilyator', 'Lazer epilyator', 'Tərəzi'],
    'Geyilə bilən texnologiya': ['Ağıllı saat', 'Uşaq ağıllı saatı', 'Ağıllı bilərzik', 'Qulaqdaxili qulaqlıq', 'Qulaqüstü qulaqlıq', 'Boyun bantlı qulaqlıq', 'Saat qayışı', 'Bilərzik aksesuarı', 'VR eynək'],
    'Böyük məişət texnikası': ['Soyuducu', 'Paltaryuyan', 'Qabyuyan', 'Quruducu', 'Dondurucu', 'Kondisioner', 'Kombi', 'Ankastre dəst', 'Qızdırıcı', 'Məişət texnikası dəsti'],
    'Kompüter və planşet': ['Noutbuk', 'Planşet', 'Masaüstü kompüter', 'Monitor', 'Klaviatura', 'Mouse', 'Printer', 'SSD disk', 'Noutbuk çantası'],
    'TV, görüntü və səs': ['Smart TV', 'Soundbar', 'Bluetooth dinamik', 'Proyektor', 'Ev kinoteatrı', 'TV box', 'Mikrofon', 'Pult'],
    'Elektronika aksesuarları': ['Data kabeli', 'Adapter', 'Çoxlayıcı', 'Yaddaş kartı', 'USB yaddaş', 'Batareya', 'Şarj stendi', 'Qoruyucu qab'],
    Oyun: ['Oyun konsolu', 'Gamepad', 'Oyun qulaqlığı', 'Oyun klaviaturası', 'Oyun mouse-u', 'Oyun monitoru', 'Sükan dəsti', 'Oyun kreslosu'],
    'Foto və kamera': ['Fotoaparat', 'Video kamera', 'Obyektiv', 'Tripod', 'Aksiyon kamerası', 'Dron', 'Kamera çantası', 'Studiya işığı'],
  },
};

const fallbackFor = (section: string) => [section, `${section} dəsti`, `${section} aksesuarı`, `Premium ${section}`, `Yeni ${section}`, `Gündəlik ${section}`, `Peşəkar ${section}`, `Mini ${section}`, `Ailə üçün ${section}`, `Səyahət üçün ${section}`, `Ekoloji ${section}`, `Ən çox seçilən ${section}`];
const withViewAll = (items: string[]) => items[0] === 'Hamısına bax' ? items : ['Hamısına bax', ...items];
const stableNumber = (value: string) => value.split('').reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 17);
const remoteImagePools: Record<ProductCategory, string[]> = {
  fashion: products.filter((item) => item.category === 'fashion').map((item) => item.image),
  home: products.filter((item) => item.category === 'home').map((item) => item.image),
  electronics: products.filter((item) => item.category === 'electronics').map((item) => item.image),
  sports: products.filter((item) => item.category === 'sports').map((item) => item.image),
};
const referenceSources: ImageSourcePropType[] = [
  require('../../assets/category-clean/reference-01.jpeg'), require('../../assets/category-clean/reference-02.jpeg'),
  require('../../assets/category-clean/reference-03.jpeg'), require('../../assets/category-clean/reference-04.jpeg'),
  require('../../assets/category-clean/reference-05.jpeg'), require('../../assets/category-clean/reference-06.jpeg'),
  require('../../assets/category-clean/reference-07.jpeg'), require('../../assets/category-clean/reference-08.jpeg'),
  require('../../assets/category-clean/reference-09.jpeg'), require('../../assets/category-clean/reference-10.jpeg'),
  require('../../assets/category-clean/reference-11.jpeg'), require('../../assets/category-clean/reference-12.jpeg'),
  require('../../assets/category-clean/reference-13.jpeg'), require('../../assets/category-clean/reference-14.jpeg'),
  require('../../assets/category-clean/reference-15.jpeg'), require('../../assets/category-clean/reference-16.jpeg'),
  require('../../assets/category-clean/reference-17.jpeg'), require('../../assets/category-clean/reference-18.jpeg'),
  require('../../assets/category-clean/reference-19.jpeg'), require('../../assets/category-clean/reference-20.jpeg'),
  require('../../assets/category-clean/reference-21.jpeg'), require('../../assets/category-clean/reference-22.jpeg'),
];
const referenceMap: Partial<Record<string, number[]>> = {
  women: [1, 0, 6, 2, 3], men: [4, 5, 7, 8, 13], family: [9, 10, 11, 12, 19, 14],
  beauty: [3, 3, 3, 3, 3, 3, 3], accessory: [6, 8, 6, 6, 8, 6, 8], electronics: [15, 16, 17, 18, 21],
};
const cropColumns = [0, 130, 260];
const cropRows = [0, 150, 300, 450, 600];
const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=520&h=520&q=88`;
const curatedInternetPools: Record<string, string[]> = {
  home: [photo('photo-1618220179428-22790b461013'), photo('photo-1507473885765-e6ed057f782c'), photo('photo-1584100936595-c0654b55a2e2'), photo('photo-1523413651479-597eb2da0ad6'), photo('photo-1563861826100-9cb868fdbe1c'), photo('photo-1555041469-a586c61ea9bc'), photo('photo-1484101403633-562f891dc89a'), photo('photo-1493663284031-b7e3aefcae8e')],
  market: [photo('photo-1542838132-92c53300491e'), photo('photo-1610832958506-aa56368176cf'), photo('photo-1606787366850-de6330128bfc'), photo('photo-1543168256-418811576931'), photo('photo-1601598851547-4302969d0614'), photo('photo-1583258292688-d0213dc5a3a8'), photo('photo-1579113800032-c38bd7635818'), photo('photo-1534723452862-4c874018d66d')],
  beauty: [photo('photo-1596462502278-27bfdc403348'), photo('photo-1522335789203-aabd1fc54bc9'), photo('photo-1571781926291-c477ebfd024b'), photo('photo-1598440947619-2c35fc9aa908'), photo('photo-1611930022073-b7a4ba5fcccd'), photo('photo-1512496015851-a90fb38ba796'), photo('photo-1586495777744-4413f21062fa'), photo('photo-1556228578-8c89e6adf883')],
  accessory: [photo('photo-1523170335258-f5ed11844a49'), photo('photo-1511499767150-a48a237f0083'), photo('photo-1584917865442-de89df76afd3'), photo('photo-1537832816519-689ad163238b'), photo('photo-1617038220319-276d3cfab638'), photo('photo-1599643478518-a784e5dc4c8f'), photo('photo-1627293509201-cd0c780043e6'), photo('photo-1523779917675-b6ed3a42a561')],
  sports: [photo('photo-1601925260368-ae2f83cf8b7f'), photo('photo-1517836357463-d25dfeac3438'), photo('photo-1538805060514-97d9cc17730c'), photo('photo-1571019613454-1cb2f99b2d8b'), photo('photo-1518611012118-696072aa579a'), photo('photo-1599058917212-d750089bc07e'), photo('photo-1546519638-68e109498ffc'), photo('photo-1552674605-db6ffd4facb5')],
  books: [photo('photo-1495446815901-a7297e633e8d'), photo('photo-1524995997946-a1c2e315a42f'), photo('photo-1455390582262-044cdead277a'), photo('photo-1517841905240-472988babdf9'), photo('photo-1516979187457-637abb4f9353'), photo('photo-1512820790803-83ca734da794'), photo('photo-1543002588-bfa74002ed7e'), photo('photo-1507842217343-583bb7270b66')],
  auto: [photo('photo-1492144534655-ae79c964c9d7'), photo('photo-1503376780353-7e6692767b70'), photo('photo-1542362567-b07e54358753'), photo('photo-1553440569-bcc63803a83d'), photo('photo-1489824904134-891ab64532f1'), photo('photo-1533473359331-0135ef1b58bf'), photo('photo-1494905998402-395d579af36f'), photo('photo-1549317661-bd32c8ce0db2')],
  electronics: [photo('photo-1505740420928-5e560c06d30e'), photo('photo-1523275335684-37898b6baf30'), photo('photo-1608043152269-423dbba4e7e1'), photo('photo-1544244015-0df4b3ffc6b0'), photo('photo-1496181133206-80ce9b88a853'), photo('photo-1517336714731-489689fd1ca8'), photo('photo-1593642702821-c8da6771f0c6'), photo('photo-1588872657578-7efd1f1555ed')],
};
const imageKeyword = (label: string, categoryId: string) => {
  const value = label.toLocaleLowerCase('az');
  const rules: [string[], string][] = [
    [['soyuducu'], 'refrigerator appliance'], [['paltaryuyan'], 'washing machine'], [['qabyuyan'], 'dishwasher appliance'], [['quruducu'], 'clothes dryer appliance'], [['dondurucu'], 'freezer appliance'], [['kondisioner'], 'air conditioner'], [['tozsoran'], 'vacuum cleaner'], [['ütü'], 'clothes iron'], [['qəhvə'], 'coffee machine'], [['blender'], 'kitchen blender'], [['çaydan', 'çay maşını'], 'electric kettle'], [['airfryer'], 'air fryer'],
    [['telefon'], 'smartphone'], [['noutbuk'], 'laptop computer'], [['kompüter'], 'desktop computer'], [['planşet'], 'tablet device'], [['monitor'], 'computer monitor'], [['klaviatura'], 'computer keyboard'], [['mouse'], 'computer mouse'], [['printer'], 'printer'], [['qulaqlıq'], 'headphones'], [['ağıllı saat'], 'smart watch'], [['bilərzik'], 'smart fitness band'], [['televizor', 'smart tv'], 'smart television'], [['dinamik'], 'bluetooth speaker'], [['kamera', 'fotoaparat'], 'digital camera'], [['dron'], 'camera drone'],
    [['don', 'elbisə'], 'fashion dress'], [['t-shirt', 'köynək'], 'fashion shirt'], [['şalvar'], 'fashion pants'], [['cins'], 'denim jeans'], [['ətək'], 'fashion skirt'], [['şort'], 'fashion shorts'], [['bluz'], 'fashion blouse'], [['gödəkçə', 'mont', 'trençkot'], 'fashion jacket coat'], [['bodi'], 'fashion bodysuit'], [['pijama'], 'pajama clothing'], [['büstqalter'], 'lingerie bra'], [['atlet'], 'tank top clothing'],
    [['sneaker', 'idman ayaqqabısı'], 'sneakers shoes'], [['ayaqqabı'], 'fashion shoes'], [['sandalet'], 'sandals shoes'], [['bot', 'çəkmə'], 'boots shoes'], [['çanta'], 'fashion bag'], [['pulqabı', 'kartlıq'], 'leather wallet'], [['saat'], 'wrist watch'], [['eynək'], 'sunglasses'], [['kəmər'], 'leather belt'], [['şapka'], 'fashion hat'], [['zinət', 'boyunbağı', 'sırğa'], 'jewelry accessories'],
    [['körpə arabası', 'uşaq arabası'], 'baby stroller'], [['körpə'], 'baby product'], [['uşaq'], 'kids product'], [['oyuncaq'], 'children toy'], [['biberon'], 'baby bottle'], [['əmzik'], 'baby pacifier'], [['mama stulu'], 'baby high chair'], [['məktəb çantası'], 'school backpack'],
    [['kitab'], 'books'], [['dəftər'], 'notebook stationery'], [['qələm'], 'pens stationery'], [['rəsm'], 'art supplies'], [['mebel'], 'home furniture'], [['dekor'], 'home decor'], [['mətbəx'], 'kitchenware'], [['hamam'], 'bathroom product'], [['işıq'], 'home lighting'],
    [['futbol'], 'football sports'], [['fitnes'], 'fitness equipment'], [['yoga'], 'yoga equipment'], [['velosiped'], 'bicycle sports'], [['avtomobil', 'maşın'], 'car accessories'], [['motosiklet'], 'motorcycle accessories'], [['kosmetik', 'makiyaj'], 'cosmetics makeup'], [['ətir'], 'perfume bottle'], [['saç'], 'hair care product'], [['dəriyə qulluq'], 'skin care product'],
  ];
  const match = rules.find(([terms]) => terms.some((term) => value.includes(term)));
  return match?.[1] ?? ({ home: 'home decor product', market: 'grocery food product', beauty: 'beauty cosmetic product', accessory: 'fashion accessories', sports: 'sports equipment', books: 'books stationery', auto: 'car accessories', electronics: 'consumer electronics', family: 'baby kids product', women: 'women fashion', men: 'men fashion' }[categoryId] ?? 'shopping product');
};
const realImage = (label: string, category: ProductCategory, offset: number, categoryId: string) => {
  if (label !== 'Hamısına bax') return `https://loremflickr.com/520/520/${encodeURIComponent(imageKeyword(label, categoryId))}?lock=${stableNumber(label) + offset}`;
  const curated = curatedInternetPools[categoryId];
  if (curated?.length) return curated[(stableNumber(label) + offset) % curated.length];
  const pool = remoteImagePools[category];
  return pool[(stableNumber(label) + offset * 11) % pool.length];
};

export default function CategoryPage() {
  const params = useLocalSearchParams<{ id?: string; direction?: string }>();
  const id = typeof params.id === 'string' ? params.id : 'home';
  const config = configs[id] ?? configs.home;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [activeSection, setActiveSection] = useState(0);
  const [query, setQuery] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabsScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const tabsOffset = useRef(0);
  const direction = useRef(params.direction === '-1' ? -1 : 1);
  const enter = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(32)).current;

  const revealActiveTab = (animated = true) => {
    const layout = tabLayouts.current[id];
    if (!layout) return;
    const left = tabsOffset.current + 10;
    const right = tabsOffset.current + width - 10;
    if (layout.x < left) tabsScroll.current?.scrollTo({ x: Math.max(0, layout.x - 10), animated });
    else if (layout.x + layout.width > right) tabsScroll.current?.scrollTo({ x: Math.max(0, layout.x + layout.width - width + 10), animated });
  };

  const changeCategory = (nextId: string) => {
    if (nextId === id) return;
    const currentIndex = tabs.findIndex((item) => item.id === id);
    const nextIndex = tabs.findIndex((item) => item.id === nextId);
    direction.current = nextIndex >= currentIndex ? 1 : -1;
    Animated.parallel([
      Animated.timing(enter, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(slide, { toValue: direction.current * -36, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => nextId === 'special' ? router.replace('/special-categories') : router.replace({ pathname: '/categories/[id]', params: { id: nextId, direction: String(direction.current) } }));
  };

  useEffect(() => {
    setActiveSection(0); setQuery(''); scroll.current?.scrollTo({ y: 0, animated: false });
    direction.current = params.direction === '-1' ? -1 : 1;
    enter.setValue(0);
    slide.setValue(direction.current * 36);
    Animated.parallel([
      Animated.timing(enter, { toValue: 1, duration: 330, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 330, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    requestAnimationFrame(() => revealActiveTab(true));
  }, [enter, id, params.direction, slide]);

  const visible = useMemo(() => {
    const section = config.sections[activeSection];
    const labels = withViewAll(referenceTileCatalog[id]?.[section] ?? tileCatalog[id]?.[section] ?? fallbackFor(section));
    const term = query.trim().toLocaleLowerCase('az');
    return labels.filter((label) => !term || label.toLocaleLowerCase('az').includes(term)).map((label, index) => ({ id: `${id}-${activeSection}-${index}`, label, image: realImage(label, config.productCategory, activeSection + index, id), referenceIndex: referenceMap[id]?.[activeSection], referenceSource: referenceMap[id]?.[activeSection] !== undefined ? referenceSources[referenceMap[id]![activeSection]] : undefined, cropX: cropColumns[index % 3], cropY: cropRows[Math.floor(index / 3) % cropRows.length] })).slice(0, 15);
  }, [activeSection, config.sections, id, query]);
  const columnCount = 3;
  const sidebarWidth = 132;
  const tileWidth = Math.floor((width - sidebarWidth - 32 - (columnCount - 1) * 7) / columnCount);

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <View style={styles.header}><TouchableOpacity style={styles.back} onPress={() => router.replace('/menu')}><Ionicons name="arrow-back" size={24} color={colors.primary} /></TouchableOpacity><View style={styles.search}><Ionicons name="search" size={20} color={colors.primary} /><TextInput value={query} onChangeText={setQuery} placeholder={`${config.title} bölməsində axtar`} placeholderTextColor="#8F899F" style={styles.searchInput} />{query ? <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={19} color={colors.muted} /></TouchableOpacity> : <Ionicons name="scan-outline" size={22} color={colors.primary} />}</View></View>
    <View style={styles.tabsShell}><ScrollView ref={tabsScroll} horizontal directionalLockEnabled bounces={false} alwaysBounceHorizontal={false} alwaysBounceVertical={false} overScrollMode="never" decelerationRate="normal" showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => { tabsOffset.current = event.nativeEvent.contentOffset.x; }} contentContainerStyle={styles.tabs}>{tabs.map((tab) => <TouchableOpacity key={tab.id} activeOpacity={.76} onLayout={(event) => { const { x, width: tabWidth } = event.nativeEvent.layout; tabLayouts.current[tab.id] = { x, width: tabWidth }; if (tab.id === id) requestAnimationFrame(() => revealActiveTab(true)); }} style={[styles.tab, id === tab.id && styles.tabActive]} onPress={() => changeCategory(tab.id)}><Text numberOfLines={1} style={[styles.tabText, id === tab.id && styles.tabTextActive]}>{tab.title}</Text></TouchableOpacity>)}</ScrollView></View>
    <Animated.View style={[styles.flex, { opacity: enter, transform: [{ translateX: slide }] }]}>
      <ScrollView ref={scroll} style={styles.flex} showsVerticalScrollIndicator={false} scrollIndicatorInsets={{ bottom: 80 + insets.bottom }} contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}>
        <View style={[styles.hero, { backgroundColor: `${config.color}12`, borderColor: `${config.color}35` }]}><View style={[styles.heroIcon, { backgroundColor: config.color }]}><Ionicons name={config.icon} size={25} color={colors.white} /></View><View style={styles.heroCopy}><Text style={styles.eyebrow}>SHOPORA KATEQORİYASI</Text><Text style={styles.heroTitle}>{config.title}</Text><Text style={styles.heroText}>{config.subtitle}</Text></View><View style={[styles.count, { backgroundColor: `${config.color}18` }]}><Text style={[styles.countValue, { color: config.color }]}>{visible.length}</Text><Text style={styles.countLabel}>seçim</Text></View></View>
        <View style={[styles.body, { alignItems: 'stretch', position: 'relative' }]}><View pointerEvents="none" style={{ position: 'absolute', left: sidebarWidth - 1, top: 0, bottom: 0, width: 1, backgroundColor: colors.border, zIndex: 5 }} /><View style={[styles.sidebar, { width: sidebarWidth, alignSelf: 'stretch', borderRightWidth: 0 }]}><View style={styles.sidebarHead}><Text style={styles.sidebarKicker}>ALT BÖLMƏLƏR</Text><Text style={styles.sidebarCount}>{config.sections.length} seçim</Text></View>{config.sections.map((section, index) => <SectionButton key={section} title={section} index={index} count={withViewAll(referenceTileCatalog[id]?.[section] ?? tileCatalog[id]?.[section] ?? fallbackFor(section)).length} active={activeSection === index} color={config.color} onPress={() => { setActiveSection(index); scroll.current?.scrollTo({ y: 0, animated: true }); }} />)}</View><View style={styles.productsArea}><View style={[styles.productsHead, { minHeight: 46 }]}><View><Text style={[styles.productsKicker, { color: config.color }]}>SEÇİLMİŞ BÖLMƏ</Text><Text numberOfLines={1} style={styles.productsTitle}>{config.sections[activeSection]}</Text></View><View style={[styles.productsCount, { backgroundColor: `${config.color}12` }]}><Text style={[styles.productsCountText, { color: config.color }]}>{visible.length}</Text></View></View><View style={[styles.grid, { paddingTop: 2 }]}>{visible.map((item, index) => <AnimatedProduct key={`${activeSection}-${item.id}`} item={item} index={index} width={tileWidth} color={config.color} category={config.productCategory} section={config.sections[activeSection]} />)}</View></View></View>
      </ScrollView>
    </Animated.View>
    <BottomNavigation />
  </SafeAreaView>;
}

function SectionButton({ title, index, count, active, color, onPress }: { title: string; index: number; count: number; active: boolean; color: string; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 260, delay: index * 35, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [appear, index]);
  const press = (toValue: number) => Animated.spring(scale, { toValue, friction: 7, tension: 190, useNativeDriver: true }).start();
  return <Animated.View style={{ opacity: appear, transform: [{ translateX: appear.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }, { scale }] }}><TouchableOpacity activeOpacity={1} onPress={onPress} onPressIn={() => press(.96)} onPressOut={() => press(1)} style={[styles.section, active && styles.sectionActive, active && { borderColor: `${color}35`, backgroundColor: `${color}12` }]}>{active && <View style={[styles.sectionAccent, { backgroundColor: color }]} />}<View style={[styles.sectionIcon, active && { backgroundColor: color }]}><Ionicons name={sectionIcons[index % sectionIcons.length]} size={15} color={active ? colors.white : colors.muted} /></View><View style={styles.sectionCopy}><Text numberOfLines={2} style={[styles.sectionText, active && { color, fontWeight: '900' }]}>{title}</Text><Text style={[styles.sectionAmount, active && { color }]}>{count} məhsul</Text></View><Ionicons name="chevron-forward" size={12} color={active ? color : '#B3AEC0'} /></TouchableOpacity></Animated.View>;
}

function AnimatedProduct({ item, index, width, color, category, section }: { item: { id: string; label: string; image: string; referenceIndex?: number; referenceSource?: ImageSourcePropType; cropX: number; cropY: number }; index: number; width: number; color: string; category: ProductCategory; section: string }) {
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 300, delay: Math.min(index, 9) * 35, useNativeDriver: true }).start(); }, [appear, index]);
  const animatePress = (toValue: number) => Animated.spring(press, { toValue, friction: 8, tension: 190, useNativeDriver: true }).start();
  return <Animated.View style={{ width, opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: press }] }}><TouchableOpacity activeOpacity={1} style={styles.product} onPress={() => router.push({ pathname: '/category-results', params: { query: item.label === 'Hamısına bax' ? '' : item.label, section, category, preview: item.label === 'Hamısına bax' ? '' : item.image, referenceIndex: item.label === 'Hamısına bax' || item.referenceIndex === undefined ? '' : String(item.referenceIndex) } })} onPressIn={() => animatePress(.96)} onPressOut={() => animatePress(1)}><View style={styles.imageWrap}>{item.label === 'Hamısına bax' ? <View style={[styles.viewAll, { backgroundColor: `${color}12` }]}><View style={styles.viewAllGrid}>{[0, 1, 2, 3].map((square) => <View key={square} style={[styles.viewAllSquare, { backgroundColor: `${color}${square === 3 ? '55' : '28'}` }]} />)}</View></View> : item.referenceSource ? <ReferenceCrop source={item.referenceSource} x={item.cropX} y={item.cropY} width={width - 8} /> : <RemoteProductImage uri={item.image} fallback={remoteImagePools[category][0]} />}<View style={[styles.open, { backgroundColor: color }]}><Ionicons name="arrow-forward" size={13} color={colors.white} /></View></View><Text numberOfLines={2} style={styles.productName}>{item.label}</Text></TouchableOpacity></Animated.View>;
}

function RemoteProductImage({ uri, fallback }: { uri: string; fallback: string }) {
  const [source, setSource] = useState(uri);
  return <Image source={{ uri: source }} style={styles.image} resizeMode="cover" onError={() => { if (source !== fallback) setSource(fallback); }} fadeDuration={180} />;
}

function ReferenceCrop({ source, x, y, width }: { source: ImageSourcePropType; x: number; y: number; width: number }) {
  const scale = width / 130;
  return <View style={styles.referenceCrop}><Image source={source} resizeMode="stretch" style={{ position: 'absolute', width: 390 * scale, height: 750 * scale, left: -x * scale, top: -y * scale }} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 }, header: { height: 70, backgroundColor: colors.white, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: colors.border }, back: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, search: { flex: 1, height: 47, borderRadius: 24, backgroundColor: '#F5F3FA', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }, searchInput: { flex: 1, height: '100%', color: colors.text, fontSize: 12 },
  tabsShell: { height: 58, flexShrink: 0, justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border }, tabs: { height: 58, alignItems: 'center', gap: 8, paddingHorizontal: 10 }, tab: { height: 39, borderRadius: 21, paddingHorizontal: 17, borderWidth: 1, borderColor: '#D8D0EF', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }, tabActive: { backgroundColor: colors.primary, borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: .22, shadowRadius: 8, elevation: 3 }, tabText: { color: colors.text, fontSize: 10, fontWeight: '700' }, tabTextActive: { color: colors.white, fontWeight: '900' },
  content: { paddingBottom: 28 }, hero: { minHeight: 102, margin: 11, borderRadius: 22, borderWidth: 1, padding: 13, flexDirection: 'row', alignItems: 'center' }, heroIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, heroCopy: { flex: 1, paddingHorizontal: 11 }, eyebrow: { color: colors.muted, fontSize: 7, fontWeight: '900', letterSpacing: 1 }, heroTitle: { color: colors.text, fontSize: 18, fontWeight: '900', marginTop: 4 }, heroText: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 4 }, count: { width: 47, height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, countValue: { fontSize: 15, fontWeight: '900' }, countLabel: { color: colors.muted, fontSize: 7 },
  body: { flexDirection: 'row', alignItems: 'flex-start' }, sidebar: { paddingHorizontal: 6, paddingBottom: 8, backgroundColor: '#F1EEF8', borderRightWidth: 1, borderRightColor: colors.border }, sidebarHead: { minHeight: 48, paddingHorizontal: 7, justifyContent: 'center' }, sidebarKicker: { color: colors.primary, fontSize: 6, fontWeight: '900', letterSpacing: .8 }, sidebarCount: { color: colors.muted, fontSize: 7, marginTop: 3 }, section: { minHeight: 64, marginBottom: 5, borderRadius: 14, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 7, flexDirection: 'row', gap: 6, alignItems: 'center' }, sectionActive: { shadowColor: '#3C2A79', shadowOpacity: .08, shadowRadius: 6, elevation: 2 }, sectionAccent: { position: 'absolute', left: -6, top: 10, bottom: 10, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 }, sectionIcon: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#E3DEEF', alignItems: 'center', justifyContent: 'center' }, sectionCopy: { flex: 1 }, sectionText: { color: '#514B61', fontSize: 8, lineHeight: 11, fontWeight: '700' }, sectionAmount: { color: '#9A94AA', fontSize: 6, fontWeight: '700', marginTop: 3 },
  productsArea: { flex: 1 }, productsHead: { minHeight: 58, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, productsKicker: { fontSize: 6, fontWeight: '900', letterSpacing: .7 }, productsTitle: { color: colors.text, fontSize: 13, fontWeight: '900', marginTop: 4, maxWidth: 160 }, productsCount: { minWidth: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, productsCountText: { fontSize: 10, fontWeight: '900' },
  grid: { flex: 1, paddingHorizontal: 9, paddingTop: 9, flexDirection: 'row', flexWrap: 'wrap', columnGap: 7, rowGap: 16 }, product: { width: '100%', alignItems: 'center' }, imageWrap: { width: '100%', aspectRatio: .84, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, padding: 3, overflow: 'hidden', shadowColor: '#3B2D70', shadowOpacity: .13, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 }, image: { width: '100%', height: '100%', borderRadius: 11 }, referenceCrop: { width: '100%', height: '100%', borderRadius: 11, overflow: 'hidden', backgroundColor: colors.white }, viewAll: { width: '100%', height: '100%', borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, viewAllGrid: { width: 42, height: 42, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }, viewAllSquare: { width: 19, height: 19, borderRadius: 6 }, productName: { color: colors.text, fontSize: 8, lineHeight: 11, fontWeight: '800', textAlign: 'center', marginTop: 6, minHeight: 22 }, sale: { position: 'absolute', left: 5, top: 5, backgroundColor: colors.pink, borderRadius: 6, paddingHorizontal: 4, paddingVertical: 3 }, saleText: { color: colors.white, fontSize: 5, fontWeight: '900' }, open: { position: 'absolute', right: 5, bottom: 5, width: 21, height: 21, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
