const mapsDirUrl = (n, p) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(n + ' ' + p + ' Japan')}`;
const mapsAreaUrl = (lat, lon) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
const siteSearchUrl = (n, p) => `https://www.google.com/search?q=${encodeURIComponent(n + ' ' + p + ' ski resort official site')}`;

const RESORTS = [
  // Nagano
  { id: 'able-hakuba-goryu', name: 'ABLE Hakuba Goryu', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.6632, lon: 137.8339, verified: true, status: 'Open (Partial)', updated: 'Dec 23, 2026', summitSnow: 65, baseSnow: 30, openSlopes: 4, openLifts: 3, station: 'Nagano Station (~55m bus)', website: 'https://www.hakubaescal.com/', source: 'SnowJapan (Dec 23, 2026)', note: 'Top-to-bottom skiing not open yet.' },
  { id: 'hakuba-happo-one', name: 'Hakuba Happo-One', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.6982, lon: 137.8322, verified: true, status: 'Open (Partial)', updated: 'Dec 23, 2026', summitSnow: 65, baseSnow: 10, openSlopes: 3, openLifts: 7, station: 'Nagano Station (~60m bus)', website: 'https://www.happo-one.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'tsugaike', name: 'Tsugaike Mountain Resort', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.7575, lon: 137.8686, verified: true, status: 'Open (Partial)', updated: 'Dec 23, 2026', summitSnow: 115, baseSnow: 12, openSlopes: 2, openLifts: 3, station: 'Nagano Station (~75m bus)', website: 'https://www.tsugaike.gr.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'shiga-kogen', name: 'Shiga Kogen', region: 'Nagano', prefecture: 'Nagano', area: 'Yamanouchi', lat: 36.7336, lon: 138.5142, verified: true, status: 'Open (Limited)', updated: 'Dec 22, 2026', summitSnow: 50, baseSnow: 20, openSlopes: null, openLifts: 7, station: 'Nagano Station (~70m bus)', website: 'https://www.shigakogen-ski.or.jp/', source: 'SnowJapan (Dec 22, 2026)' },
  { id: 'nozawa-onsen', name: 'Nozawa Onsen', region: 'Nagano', prefecture: 'Nagano', area: 'Northern Nagano', lat: 36.9242, lon: 138.4508, verified: true, status: 'Closed', updated: 'Dec 22, 2026', summitSnow: 20, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Iiyama Station (~25m bus)', website: 'https://www.nozawaski.com/', source: 'SnowJapan (Dec 22, 2026)', note: 'Sightseeing gondola only; aims to reopen Dec 28.' },
  { id: 'hakuba-cortina', name: 'Hakuba Cortina', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.7745, lon: 137.8781, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Nagano (~90m bus)', website: 'https://www.hakubacortina.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'hakuba-iwatake', name: 'Hakuba Iwatake', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.7192, lon: 137.8548, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Nagano (~60m bus)', website: 'https://iwatake-mountain-resort.com/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'hakuba-norikura', name: 'Hakuba Norikura', region: 'Nagano', prefecture: 'Nagano', area: 'Hakuba Valley', lat: 36.7689, lon: 137.8768, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Nagano (~85m bus)', website: 'https://www.hakunori.com/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'jigatake', name: 'Jigatake Ski Area', region: 'Nagano', prefecture: 'Nagano', area: 'Omachi', lat: 36.5612, lon: 137.8105, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Shinano-Omachi (~15m)', website: 'https://www.jiigatake.com/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'kashimayari', name: 'Kashimayari', region: 'Nagano', prefecture: 'Nagano', area: 'Omachi', lat: 36.5979, lon: 137.8266, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Shinano-Omachi (~20m)', website: 'https://www.kashimayari.net/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'madarao', name: 'Madarao Mountain', region: 'Nagano', prefecture: 'Nagano', area: 'Iiyama', lat: 36.8469, lon: 138.2825, station: 'Iiyama (~30m bus)', website: 'https://www.madarao.jp/' },
  { id: 'tangram', name: 'Tangram Ski Circus', region: 'Nagano', prefecture: 'Nagano', area: 'Shinano', lat: 36.8355, lon: 138.2682, station: 'Kurohime (~20m bus)', website: 'https://www.tangram.jp/' },
  { id: 'ryuoo', name: 'Ryuoo Ski Park', region: 'Nagano', prefecture: 'Nagano', area: 'Yamanouchi', lat: 36.7749, lon: 138.4586, station: 'Yudanaka (~30m)', website: 'https://www.ryuoo.com/' },
  { id: 'karuizawa-prince', name: 'Karuizawa Prince', region: 'Nagano', prefecture: 'Nagano', area: 'Karuizawa', lat: 36.3375, lon: 138.6416, station: 'Karuizawa (~10m)', website: 'https://www.princehotels.co.jp/ski/karuizawa/' },
  { id: 'sugadaira-kogen', name: 'Sugadaira Kogen', region: 'Nagano', prefecture: 'Nagano', area: 'Ueda', lat: 36.5297, lon: 138.3347, station: 'Ueda (~55m bus)', website: 'https://sugadaira-snowresort.com/' },
  { id: 'norikura-kogen', name: 'Norikura Kogen', region: 'Nagano', prefecture: 'Nagano', area: 'Matsumoto', lat: 36.1205, lon: 137.6248, station: 'Shin-Shimashima (~50m)', website: 'https://www.norikura.co.jp/' },
  { id: 'kijimadaira', name: 'Kijimadaira', region: 'Nagano', prefecture: 'Nagano', area: 'Kijimadaira', lat: 36.8351, lon: 138.4148, station: 'Iiyama (~20m)', website: siteSearchUrl('Kijimadaira Ski Resort', 'Nagano') },
  // Niigata
  { id: 'kagura', name: 'Kagura Ski Resort', region: 'Niigata', prefecture: 'Niigata', area: 'Yuzawa', lat: 36.8482, lon: 138.7865, verified: true, status: 'Open (Limited)', updated: 'Dec 23, 2026', summitSnow: 40, baseSnow: 20, openSlopes: 1, openLifts: 2, station: 'Echigo-Yuzawa (~25m)', website: 'https://www.princehotels.co.jp/ski/kagura/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'gala-yuzawa', name: 'GALA Yuzawa', region: 'Niigata', prefecture: 'Niigata', area: 'Echigo-Yuzawa', lat: 36.9499, lon: 138.7988, verified: true, status: 'Closed', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'GALA Yuzawa (Direct)', website: 'https://gala.co.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'ishiuchi-maruyama', name: 'Ishiuchi Maruyama', region: 'Niigata', prefecture: 'Niigata', area: 'Minamiuonuma', lat: 36.9958, lon: 138.8105, verified: true, status: 'Closed', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Echigo-Yuzawa (~10m)', website: 'https://ishiuchi.or.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'yuzawa-kogen', name: 'Yuzawa Kogen', region: 'Niigata', prefecture: 'Niigata', area: 'Echigo-Yuzawa', lat: 36.9351, lon: 138.8035, verified: true, status: 'Closed', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Echigo-Yuzawa (~10m walk)', website: 'https://www.yuzawakogen.com/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'naeba', name: 'Naeba Ski Resort', region: 'Niigata', prefecture: 'Niigata', area: 'Yuzawa', lat: 36.7918, lon: 138.7782, verified: true, status: 'Closed', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: null, openSlopes: 0, openLifts: 0, station: 'Echigo-Yuzawa (~40m)', website: 'https://www.princehotels.co.jp/ski/naeba/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'myoko-akakura-kanko', name: 'Myoko Akakura Kanko', region: 'Niigata', prefecture: 'Niigata', area: 'Myoko', lat: 36.8902, lon: 138.1795, station: 'Myoko-Kogen (~10m)', website: 'https://akr-ski.com/' },
  { id: 'myoko-suginohara', name: 'Myoko Suginohara', region: 'Niigata', prefecture: 'Niigata', area: 'Myoko', lat: 36.8576, lon: 138.1652, station: 'Myoko-Kogen (~15m)', website: 'https://www.princehotels.co.jp/ski/myoko/' },
  { id: 'lotte-arai', name: 'Lotte Arai Resort', region: 'Niigata', prefecture: 'Niigata', area: 'Myoko / Joetsu', lat: 36.9955, lon: 138.1731, station: 'Joetsu-Myoko (~30m)', website: 'https://www.lottehotel.com/arai-resort/' },
  { id: 'maiko', name: 'Maiko Snow Resort', region: 'Niigata', prefecture: 'Niigata', area: 'Minamiuonuma', lat: 36.9892, lon: 138.8421, station: 'Echigo-Yuzawa (~20m)', website: 'https://www.maiko-resort.com/' },
  { id: 'iwappara', name: 'Iwappara', region: 'Niigata', prefecture: 'Niigata', area: 'Yuzawa', lat: 36.9219, lon: 138.8286, station: 'Echigo-Yuzawa (~10m)', website: 'https://www.iwappara.com/' },
  { id: 'charmant-hiuchi', name: 'Charmant Hiuchi', region: 'Niigata', prefecture: 'Niigata', area: 'Itoigawa', lat: 36.9688, lon: 138.0185, station: 'Nou (~30m bus)', website: 'https://charmant-hiuchi.jp/' },
  { id: 'seki-onsen', name: 'Seki Onsen', region: 'Niigata', prefecture: 'Niigata', area: 'Myoko', lat: 36.9195, lon: 138.1741, station: 'Myoko-Kogen (~15m)', website: 'https://www.sekionsen.com/' },
  // Tohoku
  { id: 'zao-onsen', name: 'Zao Onsen', region: 'Tohoku', prefecture: 'Yamagata', area: 'Mt. Zao', lat: 38.1704, lon: 140.3982, verified: true, status: 'Pre-season', updated: 'Dec 23, 2026', summitSnow: null, baseSnow: 95, openSlopes: 0, openLifts: 0, station: 'Yamagata (~40m bus)', website: 'https://www.zao-ski.or.jp/', source: 'SnowJapan (Dec 23, 2026)' },
  { id: 'hakkoda', name: 'Hakkoda Ski Area', region: 'Tohoku', prefecture: 'Aomori', area: 'Hakkoda', lat: 40.6691, lon: 140.8495, station: 'Shin-Aomori (~60m)', website: 'https://www.hakkoda-ropeway.jp/' },
  { id: 'aomori-spring', name: 'Aomori Spring', region: 'Tohoku', prefecture: 'Aomori', area: 'Ajigasawa', lat: 40.6928, lon: 140.2588, station: 'Shin-Aomori (~75m)', website: 'https://aomorispring.com/' },
  { id: 'owani-onsen', name: 'Owani Onsen', region: 'Tohoku', prefecture: 'Aomori', area: 'Minamitsugaru', lat: 40.5067, lon: 140.5762, station: 'Owani-Onsen (~10m)', website: siteSearchUrl('Owani Onsen Ski Resort', 'Aomori') },
  { id: 'appi-kogen', name: 'Appi Kogen', region: 'Tohoku', prefecture: 'Iwate', area: 'Hachimantai', lat: 40.0028, lon: 140.9698, station: 'Morioka (~50m bus)', website: 'https://www.appi.co.jp/' },
  { id: 'geto-kogen', name: 'Geto Kogen', region: 'Tohoku', prefecture: 'Iwate', area: 'Kitakami', lat: 39.2127, lon: 140.8926, station: 'Kitakami (~50m)', website: 'https://www.getokogen.com/' },
  { id: 'shizukuishi', name: 'Shizukuishi', region: 'Tohoku', prefecture: 'Iwate', area: 'Shizukuishi', lat: 39.7712, lon: 140.9612, station: 'Morioka (~45m bus)', website: 'https://www.princehotels.co.jp/ski/shizukuishi/' },
  { id: 'hachimantai-resort', name: 'Hachimantai Resort', region: 'Tohoku', prefecture: 'Iwate', area: 'Hachimantai', lat: 39.9142, lon: 140.9554, station: 'Morioka (~70m bus)', website: 'https://www.hachimantai.co.jp/' },
  { id: 'tazawako', name: 'Tazawako', region: 'Tohoku', prefecture: 'Akita', area: 'Lake Tazawa', lat: 39.7544, lon: 140.7208, station: 'Tazawako (~30m)', website: 'https://www.tazawako-ski.com/' },
  { id: 'ani', name: 'Ani Ski Resort', region: 'Tohoku', prefecture: 'Akita', area: 'Kitaakita', lat: 39.9698, lon: 140.5318, station: 'Aniai (~20m taxi)', website: siteSearchUrl('Ani Ski Resort', 'Akita') },
  { id: 'tengendai-kogen', name: 'Tengendai Kogen', region: 'Tohoku', prefecture: 'Yamagata', area: 'Yonezawa', lat: 37.7667, lon: 140.1511, station: 'Yonezawa (~45m)', website: 'https://www.tengendai.jp/' },
  { id: 'gassan', name: 'Gassan Ski Resort', region: 'Tohoku', prefecture: 'Yamagata', area: 'Nishikawa', lat: 38.5008, lon: 140.0086, station: 'Yamagata (~90m)', website: 'https://gassanskiresort.com/' },
  { id: 'spring-valley-sendai', name: 'Spring Valley Sendai', region: 'Tohoku', prefecture: 'Miyagi', area: 'Sendai', lat: 38.4042, lon: 140.7082, station: 'Sendai (~45m)', website: 'https://www.springvalley.co.jp/' },
  { id: 'miyagi-zao-eboshi', name: 'Miyagi Zao Eboshi', region: 'Tohoku', prefecture: 'Miyagi', area: 'Zao', lat: 38.1369, lon: 140.4858, station: 'Shiroishi-Zao (~45m)', website: 'https://www.eboshi.co.jp/' },
  { id: 'nekoma-mountain', name: 'Nekoma Mountain', region: 'Tohoku', prefecture: 'Fukushima', area: 'Urabandai', lat: 37.5882, lon: 140.0285, station: 'Inawashiro (~45m)', website: 'https://www.nekoma.co.jp/' },
  { id: 'grandeco', name: 'Grandeco', region: 'Tohoku', prefecture: 'Fukushima', area: 'Urabandai', lat: 37.6742, lon: 140.1304, station: 'Inawashiro (~50m)', website: 'https://www.grandeco.com/' },
  { id: 'inawashiro', name: 'Inawashiro', region: 'Tohoku', prefecture: 'Fukushima', area: 'Inawashiro', lat: 37.5718, lon: 140.1197, station: 'Inawashiro (~15m)', website: 'https://www.inawashiro-ski.com/' },
  { id: 'aizu-takatsue', name: 'Aizu Takatsue', region: 'Tohoku', prefecture: 'Fukushima', area: 'Minamiaizu', lat: 37.0942, lon: 139.6194, station: 'Aizukogen-Ozeguchi (~30m)', website: 'https://takatsue.jp/' },
].map(r => ({
  verified: false, status: 'Pending', updated: 'Check official site',
  summitSnow: null, baseSnow: null, dailyDiff: null, openSlopes: null, openLifts: null,
  source: 'Pending live SURF&SNOW feed', ...r
}));

const PREF_MAP = {
  '青森県': 'Aomori', '岩手県': 'Iwate', '秋田県': 'Akita', '山形県': 'Yamagata',
  '宮城県': 'Miyagi', '福島県': 'Fukushima', '新潟県': 'Niigata', '長野県': 'Nagano'
};

const PREF_LL = {
  Aomori: [40.8222, 140.7474], Iwate: [39.7036, 141.1527], Akita: [39.7186, 140.1024],
  Yamagata: [38.2404, 140.3633], Miyagi: [38.2682, 140.8694], Fukushima: [37.7503, 140.4676],
  Niigata: [37.9162, 139.0364], Nagano: [36.6513, 138.1810]
};

const JA_ALIAS = {
  '白馬五竜': 'able-hakuba-goryu', '八方尾根': 'hakuba-happo-one', '栂池': 'tsugaike',
  'つがいけ': 'tsugaike', '志賀高原': 'shiga-kogen', '野沢温泉': 'nozawa-onsen',
  'コルチナ': 'hakuba-cortina', '岩岳': 'hakuba-iwatake', '乗鞍温泉': 'hakuba-norikura',
  '爺ガ岳': 'jigatake', '鹿島槍': 'kashimayari', 'かぐら': 'kagura',
  'ガーラ湯沢': 'gala-yuzawa', 'GALA湯沢': 'gala-yuzawa', '石打丸山': 'ishiuchi-maruyama',
  '湯沢高原': 'yuzawa-kogen', '苗場': 'naeba', '蔵王温泉': 'zao-onsen',
  '八甲田': 'hakkoda', '安比高原': 'appi-kogen', '夏油高原': 'geto-kogen',
  '雫石': 'shizukuishi', 'たざわ湖': 'tazawako', '天元台': 'tengendai-kogen',
  '月山': 'gassan', 'ネコマ': 'nekoma-mountain', 'グランデコ': 'grandeco',
  '猪苗代': 'inawashiro', '赤倉観光': 'myoko-akakura-kanko', '妙高杉ノ原': 'myoko-suginohara',
  'ロッテアライ': 'lotte-arai', 'アライマウンテン': 'lotte-arai', '舞子': 'maiko',
  '岩原': 'iwappara', 'シャルマン火打': 'charmant-hiuchi', '関温泉': 'seki-onsen',
  '斑尾': 'madarao', 'タングラム': 'tangram', '竜王': 'ryuoo',
  '軽井沢プリンス': 'karuizawa-prince', '菅平': 'sugadaira-kogen', 'たかつえ': 'aizu-takatsue',
  '阿仁': 'ani', 'えぼし': 'miyagi-zao-eboshi', 'スプリングバレー仙台': 'spring-valley-sendai',
  '大鰐温泉': 'owani-onsen', '青森スプリング': 'aomori-spring', '八幡平リゾート': 'hachimantai-resort'
};
