import AsyncStorage from '@react-native-async-storage/async-storage';

export type IslemTuru = 'borc' | 'odeme';

export interface Islem {
  id: string;
  tur: IslemTuru;
  tutar: number;
  aciklama: string;
  tarih: number;
}

export interface Musteri {
  id: string;
  ad: string;
  telefon: string;
  islemler: Islem[];
  olusturma: number;
}

const ANAHTAR = 'veresiye-defteri:musteriler:v1';

export async function musterileriYukle(): Promise<Musteri[]> {
  try {
    const veri = await AsyncStorage.getItem(ANAHTAR);
    return veri ? (JSON.parse(veri) as Musteri[]) : [];
  } catch {
    return [];
  }
}

export async function musterileriKaydet(liste: Musteri[]): Promise<void> {
  await AsyncStorage.setItem(ANAHTAR, JSON.stringify(liste));
}

export function yeniId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function bakiye(m: Musteri): number {
  return m.islemler.reduce((t, i) => (i.tur === 'borc' ? t + i.tutar : t - i.tutar), 0);
}

export function para(tutar: number): string {
  const negatif = tutar < 0;
  const [tam, kurus] = Math.abs(tutar).toFixed(2).split('.');
  const binlik = tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negatif ? '-' : ''}₺${binlik},${kurus}`;
}

export function tarihYaz(ms: number): string {
  const d = new Date(ms);
  const iki = (n: number) => n.toString().padStart(2, '0');
  return `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()} ${iki(d.getHours())}:${iki(d.getMinutes())}`;
}

/** "1.250,50" veya "1250.5" gibi girişleri sayıya çevirir. */
export function tutarOku(metin: string): number {
  let s = metin.trim().replace(/\s|₺/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

/** WhatsApp için telefon: 0532... -> 90532... */
export function whatsappNumara(tel: string): string {
  let d = tel.replace(/\D/g, '');
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = '90' + d;
  return d;
}
