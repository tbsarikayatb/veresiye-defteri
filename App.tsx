import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  Islem,
  IslemTuru,
  Musteri,
  bakiye,
  musterileriKaydet,
  musterileriYukle,
  para,
  tarihYaz,
  tutarOku,
  whatsappNumara,
  yeniId,
} from './src/storage';

const R = {
  ana: '#0F766E',
  anaAcik: '#CCFBF1',
  borc: '#B91C1C',
  borcAcik: '#FEE2E2',
  odeme: '#15803D',
  odemeAcik: '#DCFCE7',
  zemin: '#F5F5F4',
  kart: '#FFFFFF',
  yazi: '#1C1917',
  soluk: '#78716C',
  cizgi: '#E7E5E4',
};

function onayla(baslik: string, mesaj: string, evet: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${baslik}\n\n${mesaj}`)) evet();
    return;
  }
  Alert.alert(baslik, mesaj, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: evet },
  ]);
}

function uyar(mesaj: string) {
  if (Platform.OS === 'web') window.alert(mesaj);
  else Alert.alert('Uyarı', mesaj);
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Uygulama />
    </SafeAreaProvider>
  );
}

function Uygulama() {
  const [musteriler, setMusteriler] = useState<Musteri[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const [musteriFormu, setMusteriFormu] = useState(false);
  const [islemFormu, setIslemFormu] = useState<IslemTuru | null>(null);

  useEffect(() => {
    musterileriYukle().then((l) => {
      setMusteriler(l);
      setYuklendi(true);
    });
  }, []);

  const guncelle = useCallback((yeni: Musteri[]) => {
    setMusteriler(yeni);
    musterileriKaydet(yeni);
  }, []);

  useEffect(() => {
    const abonelik = BackHandler.addEventListener('hardwareBackPress', () => {
      if (seciliId) {
        setSeciliId(null);
        return true;
      }
      return false;
    });
    return () => abonelik.remove();
  }, [seciliId]);

  const secili = musteriler.find((m) => m.id === seciliId) ?? null;

  return (
    <SafeAreaView style={s.kok} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      {!yuklendi ? (
        <View style={s.orta}>
          <Text style={s.soluk}>Yükleniyor…</Text>
        </View>
      ) : secili ? (
        <MusteriEkrani
          musteri={secili}
          geri={() => setSeciliId(null)}
          islemAc={setIslemFormu}
          islemSil={(islemId) =>
            onayla('İşlemi sil', 'Bu kayıt silinsin mi?', () =>
              guncelle(
                musteriler.map((m) =>
                  m.id === secili.id ? { ...m, islemler: m.islemler.filter((i) => i.id !== islemId) } : m,
                ),
              ),
            )
          }
          musteriSil={() =>
            onayla('Müşteriyi sil', `${secili.ad} ve tüm kayıtları silinsin mi?`, () => {
              setSeciliId(null);
              guncelle(musteriler.filter((m) => m.id !== secili.id));
            })
          }
        />
      ) : (
        <AnaEkran musteriler={musteriler} ac={setSeciliId} yeni={() => setMusteriFormu(true)} />
      )}

      <MusteriFormu
        acik={musteriFormu}
        kapat={() => setMusteriFormu(false)}
        kaydet={(ad, telefon) => {
          const m: Musteri = { id: yeniId(), ad, telefon, islemler: [], olusturma: Date.now() };
          guncelle([m, ...musteriler]);
          setMusteriFormu(false);
          setSeciliId(m.id);
        }}
      />

      <IslemFormu
        tur={islemFormu}
        kapat={() => setIslemFormu(null)}
        kaydet={(tutar, aciklama) => {
          if (!secili || !islemFormu) return;
          const islem: Islem = { id: yeniId(), tur: islemFormu, tutar, aciklama, tarih: Date.now() };
          guncelle(
            musteriler.map((m) => (m.id === secili.id ? { ...m, islemler: [islem, ...m.islemler] } : m)),
          );
          setIslemFormu(null);
        }}
      />
    </SafeAreaView>
  );
}

/* ---------------- Ana ekran ---------------- */

function AnaEkran({
  musteriler,
  ac,
  yeni,
}: {
  musteriler: Musteri[];
  ac: (id: string) => void;
  yeni: () => void;
}) {
  const [arama, setArama] = useState('');

  const toplam = useMemo(
    () => musteriler.reduce((t, m) => t + Math.max(0, bakiye(m)), 0),
    [musteriler],
  );
  const borcluSayisi = musteriler.filter((m) => bakiye(m) > 0).length;

  const liste = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase('tr');
    return musteriler
      .filter((m) => !q || m.ad.toLocaleLowerCase('tr').includes(q) || m.telefon.includes(q))
      .sort((a, b) => bakiye(b) - bakiye(a));
  }, [musteriler, arama]);

  return (
    <View style={s.ekran}>
      <View style={s.ust}>
        <View style={s.marka}>
          <Image source={require('./assets/icon.png')} style={s.logo} />
          <Text style={s.ustBaslik}>Veresiye Defteri</Text>
        </View>
        <Text style={s.ustEtiket}>Toplam alacak</Text>
        <Text style={s.ustTutar}>{para(toplam)}</Text>
        <Text style={s.ustAlt}>
          {borcluSayisi} borçlu · {musteriler.length} müşteri
        </Text>
      </View>

      <TextInput
        style={s.arama}
        placeholder="Müşteri ara…"
        placeholderTextColor={R.soluk}
        value={arama}
        onChangeText={setArama}
      />

      <FlatList
        data={liste}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={s.bos}>
            <Text style={s.bosBaslik}>{musteriler.length ? 'Sonuç yok' : 'Henüz müşteri yok'}</Text>
            <Text style={s.soluk}>
              {musteriler.length ? 'Farklı bir isim deneyin.' : 'Sağ alttaki “Müşteri” düğmesiyle başlayın.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const b = bakiye(item);
          return (
            <Pressable style={({ pressed }) => [s.satir, pressed && { opacity: 0.6 }]} onPress={() => ac(item.id)}>
              <View style={s.avatar}>
                <Text style={s.avatarYazi}>{item.ad.charAt(0).toLocaleUpperCase('tr')}</Text>
              </View>
              <View style={s.dolu}>
                <Text style={s.satirAd} numberOfLines={1}>
                  {item.ad}
                </Text>
                <Text style={s.soluk} numberOfLines={1}>
                  {item.islemler[0] ? `Son işlem: ${tarihYaz(item.islemler[0].tarih)}` : 'İşlem yok'}
                </Text>
              </View>
              <Text style={[s.satirTutar, { color: b > 0 ? R.borc : b < 0 ? R.odeme : R.soluk }]}>
                {b < 0 ? `+${para(-b)}` : para(b)}
              </Text>
            </Pressable>
          );
        }}
      />

      <Pressable style={({ pressed }) => [s.fab, pressed && { opacity: 0.8 }]} onPress={yeni}>
        <Ionicons name="person-add" size={20} color="#fff" />
        <Text style={s.fabYazi}>Müşteri</Text>
      </Pressable>
    </View>
  );
}

/* ---------------- Müşteri ekranı ---------------- */

function MusteriEkrani({
  musteri,
  geri,
  islemAc,
  islemSil,
  musteriSil,
}: {
  musteri: Musteri;
  geri: () => void;
  islemAc: (t: IslemTuru) => void;
  islemSil: (id: string) => void;
  musteriSil: () => void;
}) {
  const b = bakiye(musteri);

  const hatirlat = () => {
    if (!musteri.telefon) return uyar('Bu müşterinin telefon numarası kayıtlı değil.');
    const mesaj =
      b > 0
        ? `Merhaba ${musteri.ad}, veresiye hesabınızda ${para(b)} borç bulunmaktadır. Uygun olduğunuzda ödemenizi rica ederiz. İyi günler dileriz.`
        : `Merhaba ${musteri.ad}, veresiye hesabınızda borç bulunmamaktadır. İyi günler dileriz.`;
    Linking.openURL(`https://wa.me/${whatsappNumara(musteri.telefon)}?text=${encodeURIComponent(mesaj)}`);
  };

  const ara = () => {
    if (!musteri.telefon) return uyar('Bu müşterinin telefon numarası kayıtlı değil.');
    Linking.openURL(`tel:${musteri.telefon.replace(/\s/g, '')}`);
  };

  return (
    <View style={s.ekran}>
      <View style={s.ust}>
        <View style={s.ustSatir}>
          <Pressable onPress={geri} hitSlop={12}>
            <Text style={s.geri}>‹ Geri</Text>
          </Pressable>
          <Pressable onPress={musteriSil} hitSlop={12}>
            <Text style={s.sil}>Sil</Text>
          </Pressable>
        </View>
        <Text style={s.ustBaslik}>{musteri.ad}</Text>
        {!!musteri.telefon && <Text style={s.ustAlt}>{musteri.telefon}</Text>}
        <Text style={[s.ustEtiket, { marginTop: 12 }]}>{b < 0 ? 'Alacaklı (fazla ödeme)' : 'Kalan borç'}</Text>
        <Text style={s.ustTutar}>{para(Math.abs(b))}</Text>
      </View>

      <View style={s.dugmeler}>
        <Pressable style={[s.buyukDugme, { backgroundColor: R.borc }]} onPress={() => islemAc('borc')}>
          <Ionicons name="add-circle" size={22} color="#fff" />
          <Text style={s.buyukDugmeYazi}>Borç Yaz</Text>
        </Pressable>
        <Pressable style={[s.buyukDugme, { backgroundColor: R.odeme }]} onPress={() => islemAc('odeme')}>
          <Ionicons name="cash" size={22} color="#fff" />
          <Text style={s.buyukDugmeYazi}>Ödeme Al</Text>
        </Pressable>
      </View>
      <View style={s.dugmeler}>
        <Pressable style={[s.ikinciDugme, s.whatsapp]} onPress={hatirlat}>
          <Ionicons name="logo-whatsapp" size={22} color="#fff" />
          <Text style={[s.ikinciDugmeYazi, { color: '#fff' }]}>Hatırlat</Text>
        </Pressable>
        <Pressable style={s.ikinciDugme} onPress={ara}>
          <Ionicons name="call" size={20} color={R.ana} />
          <Text style={s.ikinciDugmeYazi}>Ara</Text>
        </Pressable>
      </View>

      <Text style={s.bolum}>Hesap hareketleri</Text>
      <FlatList
        data={musteri.islemler}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        ListEmptyComponent={<Text style={[s.soluk, { textAlign: 'center', marginTop: 24 }]}>Henüz işlem yok.</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.islem} onLongPress={() => islemSil(item.id)} delayLongPress={400}>
            <View
              style={[s.rozet, { backgroundColor: item.tur === 'borc' ? R.borcAcik : R.odemeAcik }]}
            >
              <Text style={{ color: item.tur === 'borc' ? R.borc : R.odeme, fontWeight: '700' }}>
                {item.tur === 'borc' ? 'Borç' : 'Ödeme'}
              </Text>
            </View>
            <View style={s.dolu}>
              <Text style={s.islemAciklama} numberOfLines={2}>
                {item.aciklama || (item.tur === 'borc' ? 'Veresiye' : 'Ödeme')}
              </Text>
              <Text style={s.soluk}>{tarihYaz(item.tarih)}</Text>
            </View>
            <Text style={[s.satirTutar, { color: item.tur === 'borc' ? R.borc : R.odeme }]}>
              {item.tur === 'borc' ? '+' : '−'}
              {para(item.tutar)}
            </Text>
          </Pressable>
        )}
        ListFooterComponent={
          musteri.islemler.length ? (
            <Text style={[s.soluk, { textAlign: 'center', marginTop: 12, fontSize: 12 }]}>
              Bir kaydı silmek için üzerine basılı tutun.
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}

/* ---------------- Formlar ---------------- */

function Alt({ acik, kapat, children }: { acik: boolean; kapat: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={acik} transparent animationType="slide" onRequestClose={kapat}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.perde}>
        <Pressable style={StyleSheet.absoluteFill} onPress={kapat} />
        <View style={s.sayfa}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function MusteriFormu({
  acik,
  kapat,
  kaydet,
}: {
  acik: boolean;
  kapat: () => void;
  kaydet: (ad: string, telefon: string) => void;
}) {
  const [ad, setAd] = useState('');
  const [tel, setTel] = useState('');
  useEffect(() => {
    if (acik) {
      setAd('');
      setTel('');
    }
  }, [acik]);

  const tamam = () => {
    if (!ad.trim()) return uyar('Lütfen müşterinin adını yazın.');
    kaydet(ad.trim(), tel.trim());
  };

  return (
    <Alt acik={acik} kapat={kapat}>
      <Text style={s.formBaslik}>Yeni müşteri</Text>
      <Text style={s.etiket}>Ad Soyad</Text>
      <TextInput style={s.girdi} value={ad} onChangeText={setAd} placeholder="Örn. Ahmet Yılmaz" autoFocus />
      <Text style={s.etiket}>Telefon (isteğe bağlı)</Text>
      <TextInput
        style={s.girdi}
        value={tel}
        onChangeText={setTel}
        placeholder="0532 123 45 67"
        keyboardType="phone-pad"
      />
      <Pressable style={[s.buyukDugme, { backgroundColor: R.ana, marginTop: 16 }]} onPress={tamam}>
        <Text style={s.buyukDugmeYazi}>Kaydet</Text>
      </Pressable>
    </Alt>
  );
}

function IslemFormu({
  tur,
  kapat,
  kaydet,
}: {
  tur: IslemTuru | null;
  kapat: () => void;
  kaydet: (tutar: number, aciklama: string) => void;
}) {
  const [tutar, setTutar] = useState('');
  const [aciklama, setAciklama] = useState('');
  useEffect(() => {
    if (tur) {
      setTutar('');
      setAciklama('');
    }
  }, [tur]);

  const renk = tur === 'odeme' ? R.odeme : R.borc;

  const tamam = () => {
    const n = tutarOku(tutar);
    if (!(n > 0)) return uyar('Lütfen geçerli bir tutar girin.');
    kaydet(n, aciklama.trim());
  };

  return (
    <Alt acik={!!tur} kapat={kapat}>
      <Text style={[s.formBaslik, { color: renk }]}>{tur === 'odeme' ? 'Ödeme al' : 'Borç yaz'}</Text>
      <Text style={s.etiket}>Tutar (₺)</Text>
      <TextInput
        style={[s.girdi, { fontSize: 28, fontWeight: '700' }]}
        value={tutar}
        onChangeText={setTutar}
        placeholder="0,00"
        keyboardType="decimal-pad"
        autoFocus
      />
      <Text style={s.etiket}>Açıklama (isteğe bağlı)</Text>
      <TextInput
        style={s.girdi}
        value={aciklama}
        onChangeText={setAciklama}
        placeholder={tur === 'odeme' ? 'Örn. Nakit' : 'Örn. 2 ekmek, 1 süt'}
      />
      <Pressable style={[s.buyukDugme, { backgroundColor: renk, marginTop: 16 }]} onPress={tamam}>
        <Text style={s.buyukDugmeYazi}>Kaydet</Text>
      </Pressable>
    </Alt>
  );
}

/* ---------------- Stiller ---------------- */

const s = StyleSheet.create({
  kok: { flex: 1, backgroundColor: R.ana },
  dolu: { flex: 1 },
  ekran: { flex: 1, backgroundColor: R.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: R.zemin },
  soluk: { color: R.soluk, fontSize: 13 },

  ust: { backgroundColor: R.ana, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  ustSatir: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  marka: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  ustBaslik: { color: '#fff', fontSize: 22, fontWeight: '700' },
  ustEtiket: { color: R.anaAcik, fontSize: 13, marginTop: 8 },
  ustTutar: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 2 },
  ustAlt: { color: R.anaAcik, fontSize: 13, marginTop: 2 },
  geri: { color: '#fff', fontSize: 17 },
  sil: { color: '#FECACA', fontSize: 15 },

  arama: {
    backgroundColor: R.kart,
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    color: R.yazi,
    borderWidth: 1,
    borderColor: R.cizgi,
  },

  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: R.kart,
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: R.anaAcik,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarYazi: { color: R.ana, fontWeight: '700', fontSize: 18 },
  satirAd: { fontSize: 16, fontWeight: '600', color: R.yazi, marginBottom: 2 },
  satirTutar: { fontSize: 16, fontWeight: '700' },

  bos: { alignItems: 'center', marginTop: 48, gap: 6 },
  bosBaslik: { fontSize: 17, fontWeight: '600', color: R.yazi },

  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: R.ana,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fabYazi: { color: '#fff', fontSize: 16, fontWeight: '700' },

  dugmeler: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 12 },
  buyukDugme: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  buyukDugmeYazi: { color: '#fff', fontSize: 17, fontWeight: '700' },
  ikinciDugme: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: R.kart,
    borderWidth: 1,
    borderColor: R.cizgi,
  },
  whatsapp: { backgroundColor: '#25D366', borderColor: '#25D366' },
  ikinciDugmeYazi: { color: R.ana, fontSize: 15, fontWeight: '600' },

  bolum: { fontSize: 15, fontWeight: '700', color: R.yazi, marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
  islem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: R.kart,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 10,
  },
  rozet: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  islemAciklama: { fontSize: 15, color: R.yazi, marginBottom: 2 },

  perde: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sayfa: { backgroundColor: R.kart, padding: 20, paddingBottom: 36, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  formBaslik: { fontSize: 20, fontWeight: '700', color: R.yazi, marginBottom: 12 },
  etiket: { fontSize: 13, color: R.soluk, marginTop: 10, marginBottom: 6 },
  girdi: {
    borderWidth: 1,
    borderColor: R.cizgi,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: R.yazi,
    backgroundColor: '#FAFAF9',
  },
});
