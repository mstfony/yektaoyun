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
};

export function fillName(text, name) { return text.replace(/\{ad\}/g, name); }
