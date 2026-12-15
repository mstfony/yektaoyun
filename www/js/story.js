// Hikâye: "Akrep Operasyonu". Her görev bir bölüm; giriş sahnesi, görev içi telsiz ve kapanış.
// {ad} oyuncunun karakter adıyla değiştirilir. shot: kamera çekimi (hero, target, over, wide, actor:N)

export const CAST = {
  demir: { name: 'Yüzbaşı Demir', badge: 'YD', color: '#d9b44a' },
  ben: { name: '{ad}', badge: '★', color: '#7fc2ff' },
  akrep: { name: 'AKREP (telsiz)', badge: '☠', color: '#ff5a4a' },
  selin: { name: 'Mühendis Selin', badge: 'S', color: '#6fe0a0' },
  pilot: { name: 'Pilot Kaan', badge: 'K', color: '#c9a0ff' },
};

export const STORY = {
  range: {
    chapter: 'BÖLÜM 1', title: 'İLK ATIŞ',
    intro: [
      { who: 'demir', shot: 'hero', text: 'Hoş geldin {ad}. Özel Kuvvetler keskin nişancı birliğine seçilen en genç asker sensin.' },
      { who: 'demir', shot: 'target', text: 'Bugün sadece eğitim var. Poligonda beş çelik hedef duruyor. Vurduğunda "ding" sesini duyacaksın.' },
      { who: 'ben', shot: 'hero', text: 'Hazırım komutanım. Hiçbirini ıskalamayacağım.' },
      { who: 'demir', shot: 'over', text: 'Sakin ol, nefesini tut, tetiğe yavaşça bas. Kod adın bugünden itibaren: ŞAHİN.' },
    ],
    radio: {
      firstHit: [{ who: 'demir', text: 'İşte bu! Tam isabet. Devam et Şahin.' }],
      lastOne: [{ who: 'demir', text: 'Sonuncusu hareket ediyor. Gittiği yönün biraz önüne nişan al!' }],
      lowTime: [{ who: 'demir', text: 'Süre azalıyor, acele et ama telaş etme.' }],
    },
    outro: [
      { who: 'demir', shot: 'hero', text: 'Mükemmel atışlar {ad}. Tam zamanında hazır oldun...' },
      { who: 'demir', shot: 'hero', text: 'Az önce haber geldi: AKREP çetesi limana kaçak silah indiriyor. İlk gerçek görevin başlıyor!' },
    ],
    fail: 'Demir: Eğitim bu, hata yapmak serbest. Tekrar dene Şahin!',
  },
  port: {
    chapter: 'BÖLÜM 2', title: 'KARA LİMAN',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Liman gece boyunca AKREP\'in adamlarıyla doldu. Konteynerlerde silah saklıyorlar.' },
      { who: 'demir', shot: 'target', text: 'Üç silahlı nöbetçi var. Hepsini etkisiz bırak ki ekibimiz içeri girebilsin.' },
      { who: 'demir', shot: 'target', text: 'Dikkat: liman işçileri masum. Sadece silahlı olanları vur!' },
      { who: 'ben', shot: 'hero', text: 'Anlaşıldı. Şahin pozisyonda.' },
    ],
    radio: {
      start: [{ who: 'akrep', text: '...Mallar akşama kadar gemide olsun. Kimse limana yaklaşmasın!' }],
      firstKill: [{ who: 'demir', text: 'Bir nöbetçi düştü. Diğerleri fark etmeden devam et.' }],
      alarm: [{ who: 'akrep', text: 'KESKİN NİŞANCI VAR! Siper alın, konteynerlerin arkasına geçin!' }, { who: 'demir', text: 'Saklanıyorlar. Kafalarını çıkardıkları anı bekle Şahin.' }],
      lastOne: [{ who: 'demir', text: 'Bir nöbetçi kaldı!' }],
      lowTime: [{ who: 'demir', text: 'Gemi kalkmak üzere, çabuk ol!' }],
    },
    outro: [
      { who: 'demir', shot: 'hero', text: 'Liman temizlendi, silahlar ele geçirildi. Harika iş {ad}.' },
      { who: 'akrep', shot: 'wide', text: 'Limanı aldınız ama önemli değil... Mühendis SELİN artık bizim elimizde!' },
      { who: 'demir', shot: 'hero', text: 'Selin, şehrin savunma dronlarını tasarlayan mühendis. Onu kurtarmalıyız!' },
    ],
    fail: 'Demir: Geri çekiliyoruz. Toparlan ve tekrar dene.',
  },
  hostage: {
    chapter: 'BÖLÜM 3', title: 'REHİNE',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Selin\'i bu köydeki avluda tutuyorlar. Başına çuval geçirmişler.' },
      { who: 'demir', shot: 'actor:0', text: 'Turuncu kıyafetli olan Selin. Ona ASLA ateş etme!' },
      { who: 'demir', shot: 'target', text: 'İki koruma onun dibinde bekliyor. Alarm verirsen onu kaçırmak için sadece birkaç saniyeleri olur.' },
      { who: 'ben', shot: 'hero', text: 'Önce korumaları sessizce halledeceğim.' },
    ],
    radio: {
      start: [{ who: 'akrep', text: 'Mühendisi gözünüzün önünden ayırmayın. Bir şey olursa hemen götürün!' }],
      firstKill: [{ who: 'demir', text: 'Güzel. Diğer korumaya geç, çabuk!' }],
      alarm: [{ who: 'akrep', text: 'Bizi buldular! Rehineyi götürün!' }, { who: 'demir', text: 'Korumaları hemen vur Şahin, zaman daralıyor!' }],
      lastOne: [{ who: 'demir', text: 'Son bir kişi kaldı.' }],
    },
    outro: [
      { who: 'selin', shot: 'actor:0', text: 'Teşekkürler... Kim olduğunu bilmiyorum ama hayatımı kurtardın.' },
      { who: 'selin', shot: 'hero', text: 'Dinleyin! AKREP benim dron kontrol kodlarımı çaldı. Dronlarla üssünüze saldıracaklar!' },
      { who: 'demir', shot: 'hero', text: 'Hemen üsse dön {ad}. Gökyüzünü sen koruyacaksın.' },
    ],
    fail: 'Demir: Selin\'i kaybettik... Bunu düzeltmeliyiz. Tekrar!',
  },
  drones: {
    chapter: 'BÖLÜM 4', title: 'DEMİR KUŞLAR',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Radarda çok sayıda küçük hedef var! Dağların arkasından alçaktan geliyorlar.' },
      { who: 'demir', shot: 'target', text: 'Bunlar Selin\'in çalınan dronları. Hiçbiri üsse ulaşmamalı.' },
      { who: 'selin', shot: 'over', text: 'Kırmızı ışıklarını takip et. Gövdeye ya da pervanelere tek atış yeter.' },
      { who: 'ben', shot: 'hero', text: 'Gelsinler. Hepsini düşüreceğim.' },
    ],
    radio: {
      start: [{ who: 'akrep', text: 'Dronlar havada. Bakalım keskin nişancınız uçan hedefleri vurabiliyor mu!' }],
      firstKill: [{ who: 'pilot', text: 'Bir tanesi düştü! Radarda diğerleri hâlâ yaklaşıyor.' }],
      lastOne: [{ who: 'selin', text: 'Son dron! Onu da düşür!' }],
      lowTime: [{ who: 'demir', text: 'Çok yaklaştılar!' }],
    },
    outro: [
      { who: 'pilot', shot: 'wide', text: 'Gökyüzü temiz! Tek bir dron bile geçemedi.' },
      { who: 'selin', shot: 'hero', text: 'Dronlara sinyal bir kamyondan gönderiliyormuş. Şimdi vadi yolundan kaçıyor!' },
      { who: 'demir', shot: 'hero', text: 'O kamyonda patlayıcı da var. Durdurmalıyız!' },
    ],
    fail: 'Demir: Üs hasar aldı! Tekrar savunmaya geç.',
  },
  convoy: {
    chapter: 'BÖLÜM 5', title: 'KONVOY',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Zırhlı kamyon vadiden geçecek. Normal mermi zırhı delemez.' },
      { who: 'selin', shot: 'target', text: 'Kamyonun yanında kırmızı bir yakıt tankı var. Orası zayıf nokta!' },
      { who: 'demir', shot: 'over', text: 'Kamyon hareket ediyor. Gittiği yönün önüne nişan al.' },
      { who: 'ben', shot: 'hero', text: 'Kaçmasına izin vermeyeceğim.' },
    ],
    radio: {
      start: [{ who: 'akrep', text: 'Kamyon şehre ulaşmalı! Durmak yok, ne olursa olsun devam!' }],
      firstKill: [{ who: 'demir', text: 'Güzel atış. Kamyona odaklan!' }],
      alarm: [{ who: 'akrep', text: 'Bize ateş ediyorlar! Gaza bas!' }],
      lowTime: [{ who: 'demir', text: 'Vadiden çıkmak üzere! Şimdi ya da hiç!' }],
    },
    outro: [
      { who: 'demir', shot: 'hero', text: 'Kamyon durdu! Enkazın içinde bir şehir haritası bulduk...' },
      { who: 'akrep', shot: 'wide', text: 'Kamyonu durdurdun Şahin. Ama asıl sürprizim şehirde. Bomba çoktan kuruldu. Tik tak...' },
      { who: 'demir', shot: 'hero', text: 'Bu son görev {ad}. AKREP\'in kendisi de orada olacak.' },
    ],
    fail: 'Demir: Kamyon kaçtı... Hemen yeniden pozisyon al!',
  },
  bomb: {
    chapter: 'BÖLÜM 6', title: 'SON NEFES',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Şehir merkezi. Bomba karşıdaki çatıda, sayaç çalışıyor.' },
      { who: 'selin', shot: 'target', text: 'Bombanın önündeki siyah tetik kutusunu vurursan sayaç durur!' },
      { who: 'demir', shot: 'boss', text: 'Ve işte AKREP. Kırmızı bereli olan. Telefonla adamlarına emir veriyor.' },
      { who: 'akrep', shot: 'boss', text: 'Bu şehir artık benim! Kimse beni durduramaz!' },
      { who: 'ben', shot: 'hero', text: 'Göreceğiz AKREP. Şahin pozisyonda.' },
    ],
    radio: {
      start: [{ who: 'demir', text: 'Önce bomba mı, AKREP mi? Karar senin. Ama süre işliyor!' }],
      firstKill: [{ who: 'demir', text: 'Bir koruma düştü!' }],
      alarm: [{ who: 'akrep', text: 'Keskin nişancı! Saklanın, bombayı koruyun!' }],
      bossHit: [{ who: 'akrep', text: 'Çelik yeleğim var Şahin! Beni o kadar kolay alamazsın!' }, { who: 'demir', text: 'Yelek giyiyor! Kafasına nişan al ya da tekrar vur!' }],
      bossDown: [{ who: 'demir', text: 'AKREP etkisiz! Çete liderini indirdin!' }],
      bombDone: [{ who: 'selin', text: 'Sayaç durdu! Bomba etkisiz!' }],
      lowTime: [{ who: 'selin', text: 'Sayaç bitmek üzere! Tetik kutusunu vur!' }],
    },
    outro: [
      { who: 'demir', shot: 'hero', text: 'Bomba etkisiz, AKREP yakalandı. Şehir kurtuldu!' },
      { who: 'selin', shot: 'hero', text: 'Sen gerçek bir kahramansın {ad}.' },
      { who: 'demir', shot: 'wide', text: 'Bugün tüm şehir senin sayende güvende uyuyacak. Sana Altın Şahin madalyasını veriyorum.' },
      { who: 'ben', shot: 'hero', text: 'Görev tamamlandı komutanım. Şahin üsse dönüyor.' },
    ],
    fail: 'Demir: Olmadı... Ama Şahin asla pes etmez. Tekrar!',
  },
  pool: {
    chapter: 'BÖLÜM 7', title: 'HAVUZ BASKINI',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Bomba etkisiz, AKREP yakalandı. Fakat son bir telsiz sinyali aldık.' },
      { who: 'selin', shot: 'target', text: 'Eski eğitim tesisindeki havuzda üç silahlı kişi saklanıyor. Su altındaki bakım tünelinden kaçmaya hazırlanıyorlar.' },
      { who: 'demir', shot: 'target', text: 'Sudan sırayla çıkacaklar. Başlarını gördüğün anda etkisiz bırak. Tesisten kaçmalarına izin veremeyiz.' },
      { who: 'ben', shot: 'hero', text: 'Anlaşıldı. Dürbün sabit, nefes kontrollü.' },
    ],
    radio: {
      start: [{ who: 'demir', text: 'Havuzu gözetle. İlk hedef her an yüzeye çıkabilir.' }],
      firstKill: [{ who: 'selin', text: 'Bir kişi etkisiz. Diğer ikisi hâlâ suyun altında!' }],
      lastOne: [{ who: 'demir', text: 'Sonuncu da çıkıyor! Nişanını sabitle.' }],
      lowTime: [{ who: 'demir', text: 'Hedefler kaçış tüneline yaklaşıyor, acele et!' }],
    },
    outro: [
      { who: 'demir', shot: 'wide', text: 'Üç hedef de etkisiz. Telsiz kayıtlarında dağdaki bir rölenin hâlâ sinyal verdiğini bulduk.' },
      { who: 'selin', shot: 'hero', text: 'O röle yedek saldırı kodunu yayıyor. Kapatmazsak yeni dronlar yola çıkacak.' },
      { who: 'demir', shot: 'hero', text: 'Son görev, Şahin. Karanlık çökmeden röleye ulaş.' },
    ],
    fail: 'Demir: Hedefler kaçtı. Yeniden dene Şahin!',
  },
  relay: {
    chapter: 'BÖLÜM 8', title: 'KARANLIK FREKANS',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Dağ sırtındaki röle hâlâ yayın yapıyor. Frekans, yeni drone saldırısı için geri sayım başlattı.' },
      { who: 'selin', shot: 'target', text: 'Çatıdaki verici kutusu sinyalin kaynağı. Tek atışla susturabilirsin.' },
      { who: 'demir', shot: 'boss', text: 'Kırmızı ışıkların altındaki zırhlı adam komutan. Başına nişan al; gövdesindeki yelek iki atış ister.' },
      { who: 'ben', shot: 'hero', text: 'İki muhafız, bir komutan, bir verici. Bu gece frekansları kesiyoruz.' },
    ],
    radio: {
      start: [{ who: 'demir', text: 'Röle çevresi görüş alanında. Önce vericiye ya da komutana odaklan.' }],
      firstHit: [{ who: 'selin', text: 'İsabet aldık. Vericinin sinyali hâlâ sürüyor!' }],
      firstKill: [{ who: 'demir', text: 'Bir muhafız eksildi. Diğerleri yerini belli etmeden devam.' }],
      bossHit: [{ who: 'akrep', text: 'Yeleğim sağlam! Bu kuleyi asla alamazsın!' }, { who: 'demir', text: 'Komutan yara aldı. Başını hedefle ya da ikinci atışı yap.' }],
      bossDown: [{ who: 'demir', text: 'Komutan düştü. Vericiyi sustur ve işi bitir.' }],
      bombDone: [{ who: 'selin', text: 'Sinyal kesildi! Yeni saldırı iptal edildi.' }],
      lastOne: [{ who: 'demir', text: 'Son hedef kaldı, Şahin!' }],
      lowTime: [{ who: 'pilot', text: 'Yayın gücü yükseliyor, acele et!' }],
    },
    outro: [
      { who: 'selin', shot: 'wide', text: 'Sinyal tamamen kesildi. Yedek drone filosu havalanamayacak.' },
      { who: 'demir', shot: 'hero', text: 'Komutan yakalandı, röle güvenli. Akrep Operasyonu resmen tamamlandı.' },
      { who: 'ben', shot: 'hero', text: 'Şahin üsse dönüyor. Bu frekans bir daha açılmayacak.' },
    ],
    fail: 'Demir: Sinyal yayıldı ve komutan kaçtı. Röleyi tekrar ele geçireceğiz!',
  },
  canyon: {
    chapter: 'BÖLÜM 9', title: 'KANYON GEÇİDİ',
    intro: [
      { who: 'demir', shot: 'wide', text: 'AKREP’in silah kamyonu kanyona girdi. Yol dar; kaçmasına izin veremeyiz.' },
      { who: 'selin', shot: 'target', text: 'Kamyonun solundaki kırmızı yakıt tankını vur. Üç nöbetçiyi de unutma.' },
      { who: 'ben', shot: 'hero', text: 'Anlaşıldı. Önce yolu kapatıyorum.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Kamyon hızlanıyor! Kırmızı tankı hedefle.' }], firstKill: [{ who: 'demir', text: 'Bir nöbetçi etkisiz. Kamyonu durdur!' }], lowTime: [{ who: 'demir', text: 'Kamyon kanyon çıkışına yaklaşıyor!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Kamyon durdu, silahlar ele geçirildi. İyi iş Şahin.' }],
    fail: 'Demir: Kamyon kanyondan çıktı. Yeniden deneyelim!',
  },
  radar: {
    chapter: 'BÖLÜM 10', title: 'SESSİZ RADAR',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Radar istasyonu yeni drone filosuna hedef koordinatı gönderiyor.' },
      { who: 'selin', shot: 'target', text: 'Çatıdaki verici kutusunu vurursan yayını keseriz.' },
      { who: 'demir', shot: 'boss', text: 'Üç nöbetçi var. Gece görüşünü aç ve dikkatli ilerle.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Önce vericiyi ya da nöbetçileri hedefle.' }], bombDone: [{ who: 'selin', text: 'Radar sustu! Drone filosu koordinat alamıyor.' }], firstKill: [{ who: 'demir', text: 'Bir nöbetçi eksildi.' }], lowTime: [{ who: 'pilot', text: 'Sinyal gücü artıyor, acele et!' }] },
    outro: [{ who: 'selin', shot: 'wide', text: 'Radar kapandı. Dağ üssü artık görünmez.' }],
    fail: 'Demir: Radar yayını tamamladı. Tekrar deneyelim!',
  },
  lighthouse: {
    chapter: 'BÖLÜM 11', title: 'FENERDE PUSU',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Kıyı fenerini AKREP’in adamları ele geçirmiş.' },
      { who: 'selin', shot: 'target', text: 'Sinyal bombası en üst platformda. Kırmızı sayaçlı düzeneği ara.' },
      { who: 'ben', shot: 'hero', text: 'Feneri ve kıyıyı temizliyorum.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Rüzgâr sert. Fenerdeki bombayı bul!' }], bombDone: [{ who: 'selin', text: 'Sinyal kesildi, sahil güvende.' }], firstKill: [{ who: 'demir', text: 'Bir kişi etkisiz. Devam et.' }], lowTime: [{ who: 'selin', text: 'Bomba sayacı bitmek üzere!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Fener yeniden bizim kontrolümüzde. Güzel atış.' }],
    fail: 'Demir: Sinyal botları kıyıdan kaçtı. Feneri geri almalıyız!',
  },
  snowdrone: {
    chapter: 'BÖLÜM 12', title: 'BUZ HATTI',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Kar bulutlarının içinden beş keşif dronu geliyor!' },
      { who: 'demir', shot: 'target', text: 'Üssü bulmadan hepsini düşür. Rüzgâr nişanını sola itiyor.' },
      { who: 'ben', shot: 'hero', text: 'Hedefleri gördüm. Ateş ediyorum.' },
    ],
    radio: { start: [{ who: 'pilot', text: 'İlk drone görüş alanında!' }], firstKill: [{ who: 'pilot', text: 'Bir drone düştü, diğerleri yaklaşıyor.' }], lastOne: [{ who: 'demir', text: 'Son drone! Üssü koru.' }], lowTime: [{ who: 'pilot', text: 'Drone’lar üsse çok yaklaştı!' }] },
    outro: [{ who: 'pilot', shot: 'wide', text: 'Gökyüzü temiz. Üssün yeri açığa çıkmadı.' }],
    fail: 'Demir: Bir drone üsse ulaştı. Hemen yeniden savunmaya geç!',
  },
  finale: {
    chapter: 'BÖLÜM 13', title: 'SON SİNYAL',
    intro: [
      { who: 'demir', shot: 'wide', text: 'AKREP’in yardımcısı son sinyali şehir çatısından gönderiyor.' },
      { who: 'selin', shot: 'target', text: 'Verici kutusu kırmızı lambanın dibinde. Önce onu susturabiliriz.' },
      { who: 'demir', shot: 'boss', text: 'Zırhlı komutanı da gözden kaçırma. Başına nişan al.' },
      { who: 'ben', shot: 'hero', text: 'Bu operasyonu burada bitiriyorum.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Üç koruma, bir komutan ve bir verici. Dikkatli ol.' }], firstKill: [{ who: 'demir', text: 'Bir koruma etkisiz.' }], bossHit: [{ who: 'akrep', text: 'Yeleğim seni durdurur!' }, { who: 'demir', text: 'Komutan yara aldı. İkinci atış ya da kafa hedefi!' }], bossDown: [{ who: 'demir', text: 'Komutan etkisiz!' }], bombDone: [{ who: 'selin', text: 'Son sinyal kesildi!' }], lowTime: [{ who: 'demir', text: 'Sinyal gönderilmek üzere, acele et!' }] },
    outro: [
      { who: 'selin', shot: 'wide', text: 'Sinyal kesildi. Kaçış ekibi koordinat alamıyor.' },
      { who: 'demir', shot: 'hero', text: 'AKREP’in ağı çöktü. Şehir güvende, Şahin.' },
      { who: 'ben', shot: 'hero', text: 'Görev tamamlandı komutanım.' },
    ],
    fail: 'Demir: Son sinyal gönderildi. Operasyonu yeniden başlat!',
  },
  railway: {
    chapter: 'BÖLÜM 14', title: 'GECE TRENİ',
    intro: [
      { who: 'demir', shot: 'wide', text: 'AKREP’in silahları yük trenine taşınıyor. Tren hareket etmeden ekibi durdurmalıyız.' },
      { who: 'selin', shot: 'target', text: 'Yük vagonunun yanındaki sinyal kutusu kaçış ekibini çağırıyor.' },
      { who: 'ben', shot: 'hero', text: 'Ray hattını ve çevresini gözetliyorum.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Üç nöbetçi var. Sinyal kutusunu da bul.' }], firstKill: [{ who: 'demir', text: 'Bir nöbetçi etkisiz.' }], bombDone: [{ who: 'selin', text: 'Kaçış sinyali kesildi!' }], lowTime: [{ who: 'demir', text: 'Tren kalkmak üzere, acele et!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Silah sevkiyatı durduruldu. Hangarda kalan son gruba ilerliyoruz.' }],
    fail: 'Demir: Tren kaçtı. Ray hattını tekrar kontrol etmeliyiz!',
  },
  hangar: {
    chapter: 'BÖLÜM 15', title: 'SON HANGAR',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Hangarda son drone grubu hazırlanıyor. Yüklü araç birazdan yola çıkacak.' },
      { who: 'selin', shot: 'target', text: 'Aracın kırmızı yakıt tankı zayıf noktası. Hangardaki komutanı da bul.' },
      { who: 'demir', shot: 'boss', text: 'Üç koruma ve zırhlı komutan. Bu, AKREP ağının son noktası.' },
      { who: 'ben', shot: 'hero', text: 'Hepsini burada durduracağım.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Aracı, üç korumayı ve komutanı durdur. Dikkatli nişan al.' }], firstKill: [{ who: 'demir', text: 'Bir koruma etkisiz.' }], bossHit: [{ who: 'akrep', text: 'Beni burada durduramazsın!' }, { who: 'demir', text: 'Komutan yara aldı, ikinci atışı yap!' }], bossDown: [{ who: 'demir', text: 'Komutan etkisiz!' }], lowTime: [{ who: 'pilot', text: 'Araç hangardan çıkıyor!' }] },
    outro: [
      { who: 'pilot', shot: 'wide', text: 'Araç durdu. Hangardan drone kalkışı olmayacak.' },
      { who: 'demir', shot: 'hero', text: 'AKREP’in ağı dağıldı. Operasyon tamamlandı, Şahin.' },
    ],
    fail: 'Demir: Araç kaçtı. Son hattı yeniden savunmalıyız!',
  },
  jungle: {
    chapter: 'BÖLÜM 16', title: 'ORMAN HATTI',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Orman içindeki eski istasyon AKREP’in haberleşme noktası.' },
      { who: 'selin', shot: 'target', text: 'Verici kulübenin yanında. Sinyali kesince destek çağıramazlar.' },
      { who: 'ben', shot: 'hero', text: 'Ağaçların arasından hedefleri arıyorum.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Üç kişiyi ve vericiyi bul. Görüşünü dikkatli seç.' }], firstKill: [{ who: 'demir', text: 'Bir kişi etkisiz.' }], bombDone: [{ who: 'selin', text: 'Verici sustu, destek çağrısı kesildi.' }], lowTime: [{ who: 'demir', text: 'Orman ekibi kaçmaya hazırlanıyor!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'İstasyon temiz. Barajdan acil yardım sinyali geldi.' }],
    fail: 'Demir: Haberleşme ekibi kaçtı. Orman hattını yeniden temizle!',
  },
  dam: {
    chapter: 'BÖLÜM 17', title: 'BARAJ SAVUNMASI',
    intro: [
      { who: 'pilot', shot: 'wide', text: 'Dört drone baraj kontrol merkezine yaklaşıyor!' },
      { who: 'demir', shot: 'target', text: 'Hiçbiri hedefe ulaşmamalı. Rüzgâr atışını sola sürüklüyor.' },
      { who: 'ben', shot: 'hero', text: 'Barajı savunuyorum.' },
    ],
    radio: { start: [{ who: 'pilot', text: 'Dronlar geliyor, ilk hedef solda!' }], firstKill: [{ who: 'pilot', text: 'Bir drone düştü. Diğerleri yaklaşmayı sürdürüyor.' }], lastOne: [{ who: 'demir', text: 'Son drone! Barajı koru.' }], lowTime: [{ who: 'pilot', text: 'Drone’lar kontrol binasına yaklaşıyor!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Baraj güvende. AKREP’in yakıt ikmali rafineride.' }],
    fail: 'Demir: Drone baraja ulaştı. Savunmayı tekrar kur!',
  },
  refinery: {
    chapter: 'BÖLÜM 18', title: 'ALEV HATTI',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Yakıt kamyonu rafineriden çıkıp sahile yöneliyor.' },
      { who: 'selin', shot: 'target', text: 'Kırmızı yakıt tankını vur. Üç koruma yolu açmaya çalışacak.' },
      { who: 'ben', shot: 'hero', text: 'Kamyon bu sahadan çıkamayacak.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Kamyon hareket halinde. Tankı hedefle!' }], firstKill: [{ who: 'demir', text: 'Bir koruma etkisiz. Aracı durdur.' }], lowTime: [{ who: 'demir', text: 'Kamyon rafineriden çıkmak üzere!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Yakıt sevkiyatı durdu. Son şehir ekibi eski merkeze kaçıyor.' }],
    fail: 'Demir: Kamyon kaçtı. Yakıt hattını yeniden kesmeliyiz!',
  },
  oldtown: {
    chapter: 'BÖLÜM 19', title: 'ESKİ ŞEHİR',
    intro: [
      { who: 'demir', shot: 'wide', text: 'Saha komutanı eski şehrin çatılarından kaçış sinyali yolluyor.' },
      { who: 'selin', shot: 'target', text: 'Kırmızı lambanın dibindeki sinyal kutusunu vur.' },
      { who: 'demir', shot: 'boss', text: 'Zırhlı komutanı ve üç korumasını bul. Çatılar arasında görüş dar.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Korumaları, komutanı ve sinyal kutusunu etkisiz bırak.' }], firstKill: [{ who: 'demir', text: 'Bir koruma etkisiz.' }], bossHit: [{ who: 'akrep', text: 'Yeleğim seni durdurur!' }, { who: 'demir', text: 'Komutan yara aldı, ikinci atış!' }], bossDown: [{ who: 'demir', text: 'Komutan etkisiz!' }], bombDone: [{ who: 'selin', text: 'Şehir sinyali kesildi!' }], lowTime: [{ who: 'demir', text: 'Komutan çatıdan kaçmak üzere!' }] },
    outro: [{ who: 'demir', shot: 'wide', text: 'Saha komutanı yakalandı. Son silah gemisi limandan ayrılıyor.' }],
    fail: 'Demir: Komutan şehirden kaçtı. Eski şehre dönüyoruz!',
  },
  harborfinal: {
    chapter: 'BÖLÜM 20', title: 'SON LİMAN',
    intro: [
      { who: 'demir', shot: 'wide', text: 'AKREP’in son gemisi limandan çıkmak üzere. Bu operasyonu burada bitireceğiz.' },
      { who: 'selin', shot: 'target', text: 'Güvertedeki sinyal kutusunu sustur. Böylece kaçış ekibi yönünü kaybeder.' },
      { who: 'demir', shot: 'boss', text: 'Komutan gemide. Üç korumasını da etkisiz bırak.' },
      { who: 'ben', shot: 'hero', text: 'Limanı temizliyorum. Kimse kaçamayacak.' },
    ],
    radio: { start: [{ who: 'demir', text: 'Üç koruma, komutan ve sinyal kutusu. Son hedefler bunlar.' }], firstKill: [{ who: 'demir', text: 'Bir koruma eksildi.' }], bossHit: [{ who: 'akrep', text: 'Gemi benimle birlikte gidecek!' }, { who: 'demir', text: 'Komutan yara aldı. İkinci atış ya da kafa hedefi.' }], bossDown: [{ who: 'demir', text: 'Gemi komutanı etkisiz!' }], bombDone: [{ who: 'selin', text: 'Kaçış sinyali kesildi!' }], lowTime: [{ who: 'pilot', text: 'Gemi liman ağzına ulaşıyor!' }] },
    outro: [
      { who: 'pilot', shot: 'wide', text: 'Gemi durdu, liman güvende.' },
      { who: 'demir', shot: 'hero', text: 'AKREP’in bütün ağı dağıldı. Yirmi bölüm boyunca büyük iş çıkardın, Şahin.' },
      { who: 'ben', shot: 'hero', text: 'Operasyon tamamlandı komutanım.' },
    ],
    fail: 'Demir: Gemi limandan çıktı. Son operasyonu yeniden başlat!',
  },
};

export function fillName(text, name) { return text.replace(/\{ad\}/g, name); }
