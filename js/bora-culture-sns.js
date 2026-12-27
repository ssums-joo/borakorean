/**
 * ============================================================================
 * BoraKorean — 통합 K-Culture 허브 & SNS 공유카드 스튜디오 (js/bora-culture-sns.js) v4.2
 * ============================================================================
 * 클린 index.html(BoraBizEngine 제거 버전)과 기존 index.html 모두에 호환됩니다.
 * 트랙 드로어, 4개 국어 UI 보완 번역, PWA 설치, Discover 갤러리 모달,
 * 운영자 콘솔(Live Server Health Check), 명소 10선, SNS 카드 스튜디오를 통합 제공합니다.
 * ============================================================================
 */
(function initBoraCultureAndSnsPlugin() {
  'use strict';

  if (window.BORA_CULTURE_SNS_LOADED) return;
  window.BORA_CULTURE_SNS_LOADED = true;

  // --------------------------------------------------------------------------
  // 1. 대한민국 10대 대표 명소 데이터 (data/photos.json 자동 병합 지원)
  // --------------------------------------------------------------------------
  const KOREA_SPOTS = [
    {
      id: 'gyeongbokgung', short: '🏯 Gyeongbok 경복궁', tracks: ['culture', 'culture2', 'basic'],
      img: 'https://images.unsplash.com/photo-1611288618898-e2a93f848cf6?auto=format&fit=crop&w=1080&q=85',
      loc: 'Gyeongbokgung Palace, Seoul (경복궁)',
      ko: '한국의 전통은 정말 아름다워요.',
      roman: 'han-gu-gui jeon-tong-eun jeong-mal a-reum-da-wo-yo.',
      en: { badge: 'Royal Heritage · Seoul', title: '600 Years of Joseon Grandeur', desc: 'Built in 1395, Gyeongbokgung frames colorful Dancheong eaves against the granite peaks of Bukhansan Mountain.', meaning: 'Korean tradition is truly beautiful.', tip: 'Wear Hanbok for free royal palace admission year-round!' },
      es: { badge: 'Patrimonio Real · Seúl', title: '600 Años de Historia Joseon', desc: 'Construido en 1395, el palacio combina tejados Dancheong con las montañas de Bukhansan.', meaning: 'La tradición coreana es realmente hermosa.', tip: '¡Si llevas Hanbok, la entrada al palacio es gratuita!' },
      vi: { badge: 'Di sản Hoàng gia · Seoul', title: '600 Năm Huy Hoàng Triều Joseon', desc: 'Xây dựng năm 1395, Gyeongbokgung hòa quyện kiến trúc cung đình rực rỡ giữa núi Bukhansan.', meaning: 'Truyền thống Hàn Quốc thật sự rất đẹp.', tip: 'Mặc Hanbok được miễn phí vé vào cổng cung điện quanh năm!' },
      id: { badge: 'Warisan Kerajaan · Seoul', title: '600 Tahun Kemegahan Joseon', desc: 'Dibangun tahun 1395, istana ini memadukan atap Dancheong penuh warna dengan latar Gunung Bukhansan.', meaning: 'Tradisi Korea sungguh sangat indah.', tip: 'Pakai Hanbok untuk masuk gratis ke istana sepanjang tahun!' }
    },
    {
      id: 'seongsu', short: '☕ Seongsu 성수', tracks: ['cafe', 'unit3_seongsu'],
      img: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1080&q=85',
      loc: 'Seongsu-dong, Seoul (성수동)',
      ko: '분위기가 너무 좋아요.',
      roman: 'bun-wi-gi-ga neo-mu jo-a-yo.',
      en: { badge: 'Creative District · Seoul', title: 'Red-Brick Factories Turned Art Cafes', desc: "Once a shoemaking district, Seongsu is now Seoul's design heart—blending warm espresso aroma with brick lofts.", meaning: 'The atmosphere is so lovely.', tip: 'Koreans love "아아" (Iced Americano) even in snowy winter!' },
      es: { badge: 'Distrito Creativo · Seúl', title: 'Fábricas de Ladrillo y Cafés de Diseño', desc: 'Antiguo barrio zapatero convertido en el corazón artístico de Seúl con cafés únicos.', meaning: 'El ambiente es encantador.', tip: '¡En Corea el café helado se toma incluso en pleno invierno!' },
      vi: { badge: 'Khu Nghệ thuật · Seoul', title: 'Xưởng Gạch Đỏ Hóa Cafe Thiết Kế', desc: 'Từ khu xưởng giày cũ, Seongsu nay là thiên đường cafe nghệ thuật và sáng tạo của giới trẻ Seoul.', meaning: 'Không khí ở đây thật tuyệt vời.', tip: 'Người Hàn cực kỳ chuộng cà phê đá "아아" ngay cả giữa mùa đông!' },
      id: { badge: 'Distrik Kreatif · Seoul', title: 'Pabrik Bata Merah Jadi Kafe Seni', desc: 'Dahulu sentra sepatu, kini Seongsu menjadi pusat kafe estetik dan galeri desain di Seoul.', meaning: 'Suasananya sangat nyaman dan indah.', tip: 'Orang Korea suka minum Es Americano (아아) bahkan saat salju turun!' }
    },
    {
      id: 'cheonggyecheon', short: '🌃 Cheonggye 청계천', tracks: ['airport', 'drama'],
      img: 'https://images.unsplash.com/photo-1601621915196-2621bfb0cd6e?auto=format&fit=crop&w=1080&q=85',
      loc: 'Cheonggyecheon Stream, Seoul (청계천)',
      ko: '서울의 밤은 정말 빛나요.',
      roman: 'seo-u-rui ba-meun jeong-mal bin-na-yo.',
      en: { badge: 'Urban Oasis · Seoul', title: 'A Peaceful Stream Under City Lights', desc: "A restored 11km stream flowing gently beneath Seoul's skyline—a favorite evening walk for locals and travelers.", meaning: "Seoul's night truly shines.", tip: 'Visit in November for the Seoul Lantern Festival glowing on the water.' },
      es: { badge: 'Oasis Urbano · Seúl', title: 'Un Arroyo Sereno Bajo las Luces', desc: 'Un arroyo restaurado de 11 km ideal para caminar al atardecer en el corazón de Seúl.', meaning: 'La noche de Seúl realmente brilla.', tip: 'En noviembre se celebra el famoso Festival de Linternas de Seúl.' },
      vi: { badge: 'Ốc đảo Đô thị · Seoul', title: 'Dòng Suối Yên Bình Giữa Lòng Phố', desc: 'Con suối dài 11km chảy qua trung tâm Seoul, nơi người dân tản bộ thư giãn mỗi tối.', meaning: 'Đêm Seoul thật sự tỏa sáng.', tip: 'Tháng 11 hàng năm có Lễ hội Đèn lồng Seoul lung linh trên mặt nước.' },
      id: { badge: 'Oase Kota · Seoul', title: 'Aliran Sungai Damai di Tengah Kota', desc: 'Sungai kota sepanjang 11 km yang menjadi tempat jalan santai favorit di malam hari.', meaning: 'Malam di Seoul sungguh bersinar.', tip: 'Datanglah bulan November untuk menikmati Festival Lentera Seoul.' }
    },
    {
      id: 'hongdae', short: '🎤 Hongdae 홍대', tracks: ['kpop'],
      img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1080&q=85',
      loc: 'Hongdae Street, Seoul (홍대)',
      ko: '열정이 가득한 거리예요!',
      roman: 'yeol-jeong-i ga-deu-kan geo-ri-ye-yo!',
      en: { badge: 'Youth & K-Pop · Seoul', title: 'Music, Dance & Endless Energy', desc: "Every evening Hongdae's pedestrian streets burst into live indie busking and high-energy K-Pop dance stages.", meaning: "It's a street full of passion!", tip: 'Cheering "잘한다!" (You are awesome!) brings huge smiles to buskers.' },
      es: { badge: 'Juventud y K-Pop · Seúl', title: 'Música, Baile y Energía Sin Fin', desc: 'Cada noche las calles de Hongdae cobran vida con música indie y baile K-Pop en vivo.', meaning: '¡Es una calle llena de pasión!', tip: 'Aplaudir y decir "잘한다!" anima muchísimo a los artistas callejeros.' },
      vi: { badge: 'Nhịp sống K-Pop · Seoul', title: 'Âm Nhạc, Vũ Đạo & Năng Lượng Trẻ', desc: 'Mỗi tối phố đi bộ Hongdae rực rỡ với các màn biểu diễn indie và nhảy K-Pop đường phố.', meaning: 'Đây là con phố tràn đầy đam mê!', tip: 'Cổ vũ "잘한다!" (Giỏi quá!) khiến nghệ sĩ đường phố rất vui.' },
      id: { badge: 'Musik & K-Pop · Seoul', title: 'Musik, Tari & Energi Tanpa Henti', desc: 'Setiap malam jalanan Hongdae dipenuhi musik indie dan penampilan tari K-Pop langsung.', meaning: 'Jalanan ini penuh dengan semangat!', tip: 'Ucapkan "잘한다!" (Keren sekali!) untuk menyemangati penampil jalanan.' }
    },
    {
      id: 'gwangjang', short: '🍲 Gwangjang 광장', tracks: ['streetfood', 'unit2_meal'],
      img: 'https://images.unsplash.com/photo-1580651315530-69c8e0026377?auto=format&fit=crop&w=1080&q=85',
      loc: 'Gwangjang Market, Seoul (광장시장)',
      ko: '같이 먹으니까 더 맛있어요.',
      roman: 'ga-chi meo-geu-ni-kka deo ma-si-sseo-yo.',
      en: { badge: 'Taste & Jeong · Seoul', title: '100 Years of Warm Market Hospitality', desc: "Korea's oldest traditional market where sizzling Bindaetteok, hand-cut noodles, and warm smiles welcome everyone.", meaning: 'It tastes even better when we eat together.', tip: 'Saying "잘 먹겠습니다" before eating shows heartfelt gratitude.' },
      es: { badge: 'Sabor y Calidez · Seúl', title: '100 Años de Hospitalidad Tradicional', desc: 'El mercado tradicional más antiguo de Corea, famoso por sus platos caseros y trato cercano.', meaning: 'Sabe aún mejor cuando comemos juntos.', tip: 'Decir "잘 먹겠습니다" antes de comer expresa profunda gratitud.' },
      vi: { badge: 'Ẩm thực Truyền thống · Seoul', title: '100 Năm Hương Vị Chợ Cổ Ấm Áp', desc: 'Khu chợ truyền thống lâu đời nhất Hàn Quốc với bánh đậu xanh giòn rụm và nụ cười hiếu khách.', meaning: 'Ăn cùng nhau thấy ngon hơn hẳn.', tip: 'Nói "잘 먹겠습니다" trước bữa ăn thể hiện sự trân trọng.' },
      id: { badge: 'Kuliner Tradisional · Seoul', title: '100 Tahun Kehangatan Pasar Rakyat', desc: 'Pasar tradisional tertua di Korea yang terkenal dengan Bindaetteok hangat dan keramahan warganya.', meaning: 'Rasanya jauh lebih enak saat makan bersama.', tip: 'Ucapkan "잘 먹겠습니다" sebelum makan sebagai tanda terima kasih.' }
    },
    {
      id: 'bukchon', short: '✨ Bukchon 북촌', tracks: ['shopping'],
      img: 'https://images.unsplash.com/photo-1669764372822-3cb8476d4f47?auto=format&fit=crop&w=1080&q=85',
      loc: 'Bukchon Hanok Village, Seoul (북촌 한옥마을)',
      ko: '오늘 하루도 수고했어요.',
      roman: 'o-neul ha-ru-do su-go-hae-sseo-yo.',
      en: { badge: 'Mindful K-Lifestyle · Seoul', title: 'The Art of Self-Care & Kindness', desc: 'Korean daily life treasures quiet beauty and gentle encouragement—telling loved ones "You worked hard today."', meaning: 'You worked hard today.', tip: '"수고했어요" warmly honors someone\'s quiet effort throughout the day.' },
      es: { badge: 'Estilo de Vida · Seúl', title: 'El Arte del Cuidado y la Gratitud', desc: 'La vida en Corea valora los pequeños rituales diarios y reconocer con cariño el esfuerzo.', meaning: 'Te esforzaste mucho hoy.', tip: '"수고했어요" es una expresión muy querida para agradecer el esfuerzo diario.' },
      vi: { badge: 'Phong cách sống · Seoul', title: 'Nghệ Thuật Chăm Sóc & Sẻ Chia', desc: 'Lối sống Hàn Quốc đề cao sự dịu dàng mỗi ngày và lời động viên ấm áp sau giờ làm việc.', meaning: 'Hôm nay bạn đã vất vả rồi.', tip: '"수고했어요" là lời ghi nhận công sức đầy tinh tế của người Hàn.' },
      id: { badge: 'Gaya Hidup · Seoul', title: 'Seni Merawat Diri & Apresiasi', desc: 'Gaya hidup Korea menghargai ketenangan harian serta apresiasi tulus atas kerja keras setiap hari.', meaning: 'Kamu sudah bekerja keras hari ini.', tip: '"수고했어요" adalah ungkapan hangat untuk menghargai usaha seseorang.' }
    },
    {
      id: 'jeju', short: '🏝️ Jeju 제주', tracks: ['travel'],
      img: 'https://images.unsplash.com/photo-1579169825453-8d4b4653cc2c?auto=format&fit=crop&w=1080&q=85',
      loc: 'Jeju Island · Seongsan (제주도)',
      ko: '제주의 바다는 정말 평화로워요.',
      roman: 'je-ju-ui ba-da-neun jeong-mal pyeong-hwa-ro-wo-yo.',
      en: { badge: 'UNESCO Island · Jeju', title: 'Volcanic Cliffs & Emerald Ocean', desc: 'A UNESCO Natural Heritage island famed for Hallasan Mountain, basalt stone walls, sweet tangerines, and Haenyeo divers.', meaning: 'The sea of Jeju is truly peaceful.', tip: 'In Jeju dialect, locals warmly greet visitors with "혼저 옵서예" (Welcome!).' },
      es: { badge: 'Isla UNESCO · Jeju', title: 'Acantilados Volcánicos y Mar Turquesa', desc: 'Patrimonio de la UNESCO famosa por el monte Hallasan, mandarinas y las buceadoras Haenyeo.', meaning: 'El mar de Jeju es realmente tranquilo.', tip: 'En el dialecto de Jeju, "혼저 옵서예" significa ¡Bienvenidos!' },
      vi: { badge: 'Đảo Ngọc UNESCO · Jeju', title: 'Bờ Biển Ngọc Bích & Núi Lửa', desc: 'Di sản thiên nhiên UNESCO nổi tiếng với núi Hallasan, vườn quýt vàng và các nữ thợ lặn Haenyeo.', meaning: 'Biển đảo Jeju thật sự rất yên bình.', tip: 'Tiếng địa phương Jeju có câu chào dễ thương: "혼저 옵서예" (Chào mừng!).' },
      id: { badge: 'Pulau UNESCO · Jeju', title: 'Tebing Vulkanik & Laut Zamrud', desc: 'Warisan Alam UNESCO yang memukau dengan Gunung Hallasan, jeruk manis, dan penyelam Haenyeo.', meaning: 'Laut di Jeju sungguh sangat damai.', tip: 'Dalam dialek lokal Jeju, "혼저 옵서예" berarti Selamat Datang!' }
    },
    {
      id: 'busan', short: '🌊 Busan 부산', tracks: ['friends'],
      img: 'https://images.unsplash.com/photo-1546874177-9e664107314e?auto=format&fit=crop&w=1080&q=85',
      loc: 'Busan · Haeundae & Gamcheon (부산)',
      ko: '부산 바다 보러 갈래요?',
      roman: 'bu-san ba-da bo-reo gal-lae-yo?',
      en: { badge: 'Coastal City · Busan', title: 'Pastel Villages & Ocean Bridges', desc: "Korea's vibrant coastal city shines with colorful Gamcheon Culture Village, Haeundae waves, and film festivals.", meaning: 'Want to go see the sea in Busan?', tip: "Busan's warm Satoori phrase \"밥 뭇나?\" means \"Have you eaten?\"" },
      es: { badge: 'Ciudad Costera · Busán', title: 'Pueblos de Colores frente al Mar', desc: 'Busán deslumbra con la Aldea Gamcheon, la playa Haeundae y su festival internacional de cine.', meaning: '¿Vamos a ver el mar en Busán?', tip: 'El dialecto de Busán suena expresivo, apasionado y muy acogedor.' },
      vi: { badge: 'Thành phố Biển · Busan', title: 'Làng Sắc Màu & Biển Đêm Rực Rỡ', desc: 'Busan cuốn hút với Làng Văn hóa Gamcheon rực rỡ, bãi biển Haeundae và Liên hoan phim Quốc tế.', meaning: 'Bạn có muốn đi ngắm biển Busan không?', tip: 'Người Busan có giọng địa phương ấm áp và vô cùng hiếu khách.' },
      id: { badge: 'Kota Pesisir · Busan', title: 'Desa Warna-Warni & Cahaya Laut', desc: 'Busan memikat dengan Desa Budaya Gamcheon yang penuh warna, pantai Haeundae, dan festival film.', meaning: 'Mau pergi melihat laut di Busan?', tip: 'Dialek Busan (Satoori) terkenal ekspresif, hangat, dan ramah.' }
    },
    {
      id: 'gyeongju', short: '🏛️ Gyeongju 경주', tracks: [],
      img: 'https://images.unsplash.com/photo-1717346486980-1944518800fb?auto=format&fit=crop&w=1080&q=85',
      loc: 'Gyeongju · Wolji & Bulguksa (경주)',
      ko: '천년의 역사가 살아 숨 쉬어요.',
      roman: 'cheon-nyeon-ui yeok-sa-ga sa-ra sum swi-eo-yo.',
      en: { badge: 'Ancient Capital · Gyeongju', title: '1,000 Years of the Golden Silla Kingdom', desc: 'A "museum without walls" where Bulguksa Temple and mirror-like Wolji Pond preserve a millennium of Korean artistry.', meaning: 'A thousand years of history lives here.', tip: 'Visit Wolji Pond at dusk to see golden pavilions mirrored on the water.' },
      es: { badge: 'Capital Antigua · Gyeongju', title: 'Mil Años del Reino Dorado de Silla', desc: 'El templo Bulguksa y los reflejos nocturnos del estanque Wolji guardan mil años de arte coreano.', meaning: 'Mil años de historia viven aquí.', tip: 'Al atardecer, el estanque Wolji refleja los pabellones iluminados como un espejo.' },
      vi: { badge: 'Cố đô Ngàn Năm · Gyeongju', title: 'Nghìn Năm Rực Rỡ Vương Triều Silla', desc: 'Chùa Bulguksa và hồ Wolji lung linh ánh đèn lưu giữ trọn vẹn tinh hoa nghệ thuật ngàn năm.', meaning: 'Lịch sử ngàn năm vẫn đang sống động nơi đây.', tip: 'Hồ Wolji đẹp nhất vào hoàng hôn khi cung điện phản chiếu xuống mặt nước.' },
      id: { badge: 'Ibu Kota Kuno · Gyeongju', title: '1.000 Tahun Kejayaan Kerajaan Silla', desc: 'Kuil Bulguksa dan pantulan cahaya malam Kolam Wolji menjaga keagungan sejarah seribu tahun.', meaning: 'Sejarah seribu tahun hidup di sini.', tip: 'Kunjungi Kolam Wolji saat senja untuk melihat pantulan istana keemasan.' }
    },
    {
      id: 'jeonju', short: '🍵 Jeonju 전주', tracks: [],
      img: 'https://images.unsplash.com/photo-1668850443435-c01eec56c4e5?auto=format&fit=crop&w=1080&q=85',
      loc: 'Jeonju Hanok Village (전주 한옥마을)',
      ko: '따뜻한 한옥에서 차 한 잔 어때요?',
      roman: 'tta-tteu-tan ha-no-ge-seo cha han jan eo-ttae-yo?',
      en: { badge: 'Slow Beauty · Jeonju', title: 'Curved Hanok Roofs & UNESCO Gastronomy', desc: "Over 700 traditional Hanok houses, artisan Hanji paper craft, and Korea's celebrated Bibimbap culinary heritage.", meaning: 'How about warm tea in a Hanok?', tip: 'Traditional "Ondol" underfloor heating keeps Hanok houses cozy all winter.' },
      es: { badge: 'Tradición y Sabor · Jeonju', title: 'Tejados Hanok y Gastronomía UNESCO', desc: 'Más de 700 casas Hanok, papel artesanal Hanji y el famoso Bibimbap tradicional.', meaning: '¿Qué tal una taza de té en un Hanok?', tip: 'El sistema "Ondol" calienta el suelo del Hanok de forma natural en invierno.' },
      vi: { badge: 'Làng Cổ & Ẩm Thực · Jeonju', title: 'Mái Ngói Hanok & Kinh Đô Ẩm Thực', desc: 'Hơn 700 ngôi nhà cổ Hanok, nghề giấy Hanji và món cơm trộn Bibimbap trứ danh.', meaning: 'Uống một tách trà ấm trong nhà Hanok nhé?', tip: 'Hệ thống sưởi sàn "Ondol" giúp nhà Hanok luôn ấm áp vào mùa đông.' },
      id: { badge: 'Desa Tradisional · Jeonju', title: 'Atap Hanok & Kota Gastronomi UNESCO', desc: 'Lebih dari 700 rumah Hanok klasik, kerajinan kertas Hanji, dan tradisi kuliner Bibimbap.', meaning: 'Bagaimana kalau minum teh hangat di Hanok?', tip: 'Pemanas lantai tradisional "Ondol" menjaga rumah Hanok hangat saat musim dingin.' }
    }
  ];

  // --------------------------------------------------------------------------
  // 2. 5대 한국 문화 매거진 가이드 & SNS 프리셋 & 테마 정의
  // --------------------------------------------------------------------------
  const CULTURE_GUIDES = {
    etiquette: {
      badge: 'Warm Respect · 한국 예절',
      title: 'Korean Etiquette Made Simple',
      sub: 'Small gestures that immediately warm Korean hearts',
      items: [
        { icon: '🙇', title: 'A Gentle Bow (인사)', desc: 'A slight nod of the head paired with "안녕하세요" shows instant warmth and politeness.' },
        { icon: '👐', title: 'Two Hands Matter (두 손)', desc: 'When giving or receiving a card, gift, or drink with elders, use both hands (or support your wrist).' },
        { icon: '👟', title: 'Shoes Off Indoors (신발 벗기)', desc: 'Homes, Hanok stays, and floor-seating restaurants keep floors spotless—step out of shoes at the entrance.' },
        { icon: '🥢', title: 'Dining Table Harmony (식사 예절)', desc: 'Wait for the eldest to take the first bite, and avoid sticking chopsticks upright into rice.' }
      ]
    },
    seasons: {
      badge: "Nature's Palette · 한국의 사계절",
      title: 'Four Distinct Seasons of Korea',
      sub: 'Every season transforms the country into a new painting',
      items: [
        { icon: '🌸', title: 'Spring · 봄 (Mar–May)', desc: 'Pink cherry blossoms line Yeouido, Jinhae, and Gyeongju under gentle sunshine.' },
        { icon: '🌊', title: 'Summer · 여름 (Jun–Aug)', desc: 'Emerald Jeju waters, Busan beach breezes, and refreshing Bingsu shaved ice.' },
        { icon: '🍁', title: 'Autumn · 가을 (Sep–Nov)', desc: 'Crisp blue skies and crimson maple leaves glowing over Namsan and Seoraksan.' },
        { icon: '❄️', title: 'Winter · 겨울 (Dec–Feb)', desc: 'Snow-dusted palace roofs, street hotteok pancakes, and cozy Hanok teahouses.' }
      ]
    },
    kfood: {
      badge: 'Taste of Korea · 한식 이야기',
      title: 'Traditional Korean Food & Jeong',
      sub: 'Balanced colors, natural fermentation, and shared tables',
      items: [
        { icon: '🥬', title: 'Kimchi & Kimjang (김치와 김장)', desc: 'UNESCO Intangible Cultural Heritage where families and neighbors gather each autumn to make and share kimchi.' },
        { icon: '🍚', title: 'Bibimbap & Five Colors (비빔밥)', desc: 'Five vibrant colors of seasoned vegetables and warm rice symbolizing harmony between nature and health.' },
        { icon: '🍲', title: 'Banchan & Shared Tables (반찬)', desc: "Generous side dishes placed at the center reflect Korea's communal spirit and hospitality." },
        { icon: '🍵', title: 'Traditional Tea & Han-gwa (전통차)', desc: 'Sweet cinnamon Sujeonggwa, roasted barley tea, and honey Yakgwa pastries slow down the afternoon.' }
      ]
    },
    hangul: {
      badge: 'World Heritage · 한글 이야기 (1443)',
      title: 'Hangul: Designed with Compassion',
      sub: 'Created by King Sejong so everyone could read and write',
      items: [
        { icon: '👑', title: 'Hunminjeongeum (훈민정음)', desc: 'Created in 1443 so ordinary people—not only scholars—could easily express their thoughts.' },
        { icon: '👄', title: 'Mirrors Speech Organs (상형의 원리)', desc: 'Consonants copy mouth shapes: ㄱ mirrors the tongue back, ㅁ the lips, and ㅇ an open throat.' },
        { icon: '🌌', title: 'Sky, Earth & Human (천지인)', desc: 'Vowels combine three cosmic elements: a dot (Sky), horizontal line ㅡ (Earth), and vertical line ㅣ (Human).' },
        { icon: '🧩', title: 'Syllable Blocks (모아쓰기)', desc: 'Letters stack cleanly into compact syllable blocks like 한 (ㅎ+ㅏ+ㄴ) and 글 (ㄱ+ㅡ+ㄹ).' }
      ]
    },
    aboutKorea: {
      badge: 'Soul of Korea · 대한민국',
      title: 'Why the World Falls in Love with Korea',
      sub: "Where 5,000 years of heritage meets tomorrow's creativity",
      items: [
        { icon: '🏯', title: 'Harmony of Old & New (전통과 현대)', desc: 'Walk five minutes from a 600-year-old palace and discover modern art, design cafes, and vibrant street culture.' },
        { icon: '💜', title: 'Jeong (정) & Heung (흥)', desc: '"Jeong" is deep human warmth and care; "Heung" is joyful, infectious energy shared in music and festivals.' },
        { icon: '🌏', title: 'Open to the World (세계와 함께)', desc: 'From UNESCO treasures to K-Pop and K-Drama, Korean culture welcomes global friends with warmth.' }
      ]
    }
  };

  const PHRASE_PRESETS = [
    { label: '✨ 수고했어요', spotId: 'bukchon', ko: '오늘 하루도 수고했어요.', roman: 'o-neul ha-ru-do su-go-hae-sseo-yo.', en: 'You worked hard today.', es: 'Te esforzaste mucho hoy.', vi: 'Hôm nay bạn đã vất vả rồi.', id: 'Kamu sudah bekerja keras hari ini.' },
    { label: '🌸 꽃길만 걸어요', spotId: 'jeju', ko: '꽃길만 걸어요.', roman: 'kkot-gil-man geo-reo-yo.', en: 'May you walk only on flower paths.', es: 'Que camines solo por senderos de flores.', vi: 'Chúc bạn chỉ bước đi trên con đường hoa.', id: 'Semoga langkahmu selalu dipenuhi bunga.' },
    { label: '💜 함께해요', spotId: 'cheonggyecheon', ko: '끝까지 함께해요.', roman: 'kkeut-kka-ji ham-kke-hae-yo.', en: "Let's stay together till the end.", es: 'Estemos juntos hasta el final.', vi: 'Hãy cùng nhau đi đến cuối cùng nhé.', id: 'Mari bersama sampai akhir.' },
    { label: '☕ 아아 한 잔', spotId: 'seongsu', ko: '아아 한 잔 주세요.', roman: 'a-a han jan ju-se-yo.', en: 'One Iced Americano, please.', es: 'Un americano helado, por favor.', vi: 'Cho tôi một ly Americano đá nhé.', id: 'Tolong satu Es Americano.' },
    { label: '🏯 아름다운 한국', spotId: 'gyeongbokgung', ko: '한국의 전통은 정말 아름다워요.', roman: 'han-gu-gui jeon-tong-eun jeong-mal a-reum-da-wo-yo.', en: 'Korean tradition is truly beautiful.', es: 'La tradición coreana es realmente hermosa.', vi: 'Truyền thống Hàn Quốc thật sự rất đẹp.', id: 'Tradisi Korea sungguh sangat indah.' }
  ];

  // 정교한 한국어·영문 타이포그래피 프리셋 4종
  const FONT_STYLES = {
    editorial: {
      name: '명조',
      sub: 'Editorial',
      koClass: 'bcs-font-editorial',
      subClass: 'bcs-sub-editorial',
      canvasKo: '600 {size}px "Noto Serif KR", "Gowun Batang", Georgia, serif',
      canvasRoman: 'italic 500 34px "Cormorant Garamond", Georgia, serif',
      canvasMeaning: '500 38px "Pretendard Variable", "Pretendard", Inter, sans-serif'
    },
    modern: {
      name: '모던',
      sub: 'Modern',
      koClass: 'bcs-font-modern',
      subClass: 'bcs-sub-modern',
      canvasKo: '700 {size}px "Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
      canvasRoman: '500 28px "Pretendard Variable", Inter, sans-serif',
      canvasMeaning: '600 36px "Pretendard Variable", Inter, sans-serif'
    },
    soft: {
      name: '감성',
      sub: 'Soft',
      koClass: 'bcs-font-soft',
      subClass: 'bcs-sub-modern',
      canvasKo: '400 {size}px "Gowun Dodum", "Pretendard Variable", sans-serif',
      canvasRoman: '500 28px "Pretendard Variable", Inter, sans-serif',
      canvasMeaning: '500 36px "Gowun Dodum", "Pretendard Variable", sans-serif'
    },
    brush: {
      name: '붓글씨',
      sub: 'Brush',
      koClass: 'bcs-font-brush',
      subClass: 'bcs-sub-editorial',
      canvasKo: '400 {size}px "Nanum Brush Script", "Gowun Batang", serif',
      canvasRoman: 'italic 500 34px "Cormorant Garamond", Georgia, serif',
      canvasMeaning: '500 36px "Pretendard Variable", Inter, sans-serif'
    }
  };

  const FORMATS = {
    post:     { w: 1080, h: 1080, cls: 'bcs-ratio-post',     label: '1080 × 1080 px (1:1 Post)' },
    portrait: { w: 1080, h: 1350, cls: 'bcs-ratio-portrait', label: '1080 × 1350 px (4:5 Feed)' },
    story:    { w: 1080, h: 1920, cls: 'bcs-ratio-story',    label: '1080 × 1920 px (9:16 Story)' }
  };

  const THEMES = {
    film:      { name: 'Film', icon: '🎞️', isLight: false, serif: false, cardCls: 'bcs-theme-film',      grad: ['#1e1b4b', '#4c1d95', '#0f172a'], text: '#ffffff', sub: '#e9d5ff' },
    hanji:     { name: '한지', icon: '📜', isLight: true,  serif: true,  cardCls: 'bcs-theme-hanji',     grad: ['#fbf8f1', '#f3ead8', '#e9dec7'], text: '#1c1917', sub: '#6d28d9' },
    dancheong: { name: '단청', icon: '🏯', isLight: false, serif: true,  cardCls: 'bcs-theme-dancheong', grad: ['#0f3d3e', '#7c2d12', '#1c1917'], text: '#fef3c7', sub: '#fcd34d' },
    neon:      { name: '네온', icon: '🌃', isLight: false, serif: false, cardCls: 'bcs-theme-neon',      grad: ['#581c87', '#312e81', '#09090b'], text: '#ffffff', sub: '#f0abfc' },
    pastel:    { name: '파스텔', icon: '🌸', isLight: true, serif: false, cardCls: 'bcs-theme-pastel',    grad: ['#ffe4e6', '#ede9fe', '#e0e7ff'], text: '#1e1b4b', sub: '#6d28d9' }
  };

  // 누락되었던 4개 국어 허브 UI 문구 사전 복원
  const UI_COPY = {
    en: {
      quickTracks: 'Quick Tracks', allTracks: 'All 13 Tracks', hideTracks: 'Hide Tracks',
      listen: 'Listen',
      studioTag: 'SNS Card Studio',
      studioTitle: 'Create Beautiful Korean Cards',
      studioDesc: '1:1, 4:5 & 9:16 HD PNG with calligraphy, stamp & QR.',
      studioBtn: 'Open SNS Studio',
      etqT: 'Korean Etiquette', etqD: 'Bows, two hands & dining.',
      seaT: '4 Seasons', seaD: 'Blossoms, maples & snow.',
      foodT: 'Taste of Korea', foodD: 'Kimchi, Bibimbap & Jeong.',
      hanT: 'Story of Hangul', hanD: "King Sejong's 1443 gift.",
      qrTitle: '📱 Carry Korea in Your Pocket',
      qrDesc: 'Free offline Korean & K-Culture PWA.',
      mobHubTitle: '🇰🇷 K-Culture & SNS Studio'
    },
    es: {
      quickTracks: 'Temas Rápidos', allTracks: 'Ver los 13 Temas', hideTracks: 'Ocultar',
      listen: 'Escuchar',
      studioTag: 'Estudio de Tarjetas SNS',
      studioTitle: 'Crea Tarjetas Coreanas',
      studioDesc: 'PNG HD 1:1, 4:5 y 9:16 con caligrafía, sello y QR.',
      studioBtn: 'Abrir Estudio SNS',
      etqT: 'Etiqueta Coreana', etqD: 'Saludos, respeto y mesa.',
      seaT: '4 Estaciones', seaD: 'Cerezos, otoño y nieve.',
      foodT: 'Sabor de Corea', foodD: 'Kimchi, Bibimbap y calidez.',
      hanT: 'Historia del Hangul', hanD: 'El regalo del Rey Sejong.',
      qrTitle: '📱 Lleva Corea en tu bolsillo',
      qrDesc: 'App PWA gratis de idioma y cultura.',
      mobHubTitle: '🇰🇷 Cultura K y Estudio SNS'
    },
    vi: {
      quickTracks: 'Chủ đề nhanh', allTracks: 'Xem 13 chủ đề', hideTracks: 'Thu gọn',
      listen: 'Nghe',
      studioTag: 'Studio Thẻ SNS',
      studioTitle: 'Tạo Thẻ Tiếng Hàn Đẹp',
      studioDesc: 'Ảnh PNG HD 1:1, 4:5 & 9:16 kèm thư pháp, dấu đỏ & QR.',
      studioBtn: 'Mở Studio SNS',
      etqT: 'Phép lịch sự Hàn', etqD: 'Cúi chào, hai tay & ẩm thực.',
      seaT: '4 Mùa Hàn Quốc', seaD: 'Hoa anh đào, lá đỏ & tuyết.',
      foodT: 'Tinh hoa Ẩm thực', foodD: 'Kimchi, Bibimbap & tình cảm.',
      hanT: 'Câu chuyện Hangul', hanD: 'Món quà năm 1443 của Vua.',
      qrTitle: '📱 Mang Hàn Quốc theo bên bạn',
      qrDesc: 'PWA học tiếng & văn hóa miễn phí.',
      mobHubTitle: '🇰🇷 Văn hóa Hàn & Studio SNS'
    },
    id: {
      quickTracks: 'Topik Cepat', allTracks: 'Lihat 13 Topik', hideTracks: 'Tutup',
      listen: 'Dengar',
      studioTag: 'Studio Kartu SNS',
      studioTitle: 'Buat Kartu Korea Estetik',
      studioDesc: 'PNG HD 1:1, 4:5 & 9:16 dengan kaligrafi, cap & QR.',
      studioBtn: 'Buka Studio SNS',
      etqT: 'Etika Korea', etqD: 'Membungkuk & sopan santun.',
      seaT: '4 Musim Korea', seaD: 'Sakura, gugur & salju.',
      foodT: 'Kuliner Korea', foodD: 'Kimchi, Bibimbap & Jeong.',
      hanT: 'Kisah Hangul', hanD: 'Hadiah Raja Sejong 1443.',
      qrTitle: '📱 Bawa Korea di Saku Anda',
      qrDesc: 'PWA bahasa & budaya Korea gratis.',
      mobHubTitle: '🇰🇷 Budaya Korea & Studio SNS'
    }
  };

  // 트랙별 드로어 그룹 매핑 & 기존 BoraBizEngine에서 이관한 4개 국어 보완 사전
  const TRACK_TO_GROUP = {
    cafe: 'real', streetfood: 'real', travel: 'real', shopping: 'real', friends: 'real',
    basic: 'daily', airport: 'daily', unit2_meal: 'daily', unit3_seongsu: 'daily',
    drama: 'culture', kpop: 'culture', culture: 'culture', culture2: 'culture'
  };

  const GAP_I18N = {
    en: {
      quizModeMeaning: 'Meaning', quizModeListen: 'Listen', quizModeBuild: 'Build', quizModeTone: 'Tone',
      quizPromptMeaning: 'Choose the correct meaning', speechPolite: 'Polite (존댓말)', speechCasual: 'Casual (반말)',
      btnHint: 'Hint', listenReplays: 'Replays', btnNextStep: 'Next Step →',
      grammarCultureNote: 'Grammar & Culture Note', realClipLabel: 'Real Clip', btnReplay: 'Replay',
      cultureStoryCards: '🃏 K-Culture Story Cards', btnPhoto: 'Photo', btnCopyText: 'Copy Text', btnSavePng: 'Save PNG',
      btnSaveSrs: 'Save SRS', btnPrevArrow: '← Prev', btnNextArrow: 'Next →',
      studioModeSpeak: '🎙️ Speak (Shadowing)', studioModeListen: '🎧 Listen (Quiz)',
      labelToday: 'Today', badgeCurated: 'Curated', btnOpenGallery: 'Open',
      subTabLessons: '📚 Lessons', subTabPractice: '🎭 Roleplay & Daily'
    },
    es: {
      quizModeMeaning: 'Significado', quizModeListen: 'Escuchar', quizModeBuild: 'Armar', quizModeTone: 'Tono',
      quizPromptMeaning: 'Elige el significado correcto', speechPolite: 'Formal (존댓말)', speechCasual: 'Informal (반말)',
      btnHint: 'Pista', listenReplays: 'Repeticiones', btnNextStep: 'Siguiente paso →',
      grammarCultureNote: 'Gramática y Cultura', realClipLabel: 'Clip Real', btnReplay: 'Repetir',
      cultureStoryCards: '🃏 Tarjetas K-Cultura', btnPhoto: 'Foto', btnCopyText: 'Copiar texto', btnSavePng: 'Guardar PNG',
      btnSaveSrs: 'Guardar SRS', btnPrevArrow: '← Anterior', btnNextArrow: 'Siguiente →',
      studioModeSpeak: '🎙️ Hablar (Shadowing)', studioModeListen: '🎧 Escuchar (Quiz)',
      labelToday: 'Hoy', badgeCurated: 'Selección', btnOpenGallery: 'Abrir',
      subTabLessons: '📚 Lecciones', subTabPractice: '🎭 Práctica diaria'
    },
    vi: {
      quizModeMeaning: 'Ý nghĩa', quizModeListen: 'Nghe', quizModeBuild: 'Ghép câu', quizModeTone: 'Ngữ điệu',
      quizPromptMeaning: 'Chọn nghĩa đúng', speechPolite: 'Kính ngữ (존댓말)', speechCasual: 'Thân mật (반말)',
      btnHint: 'Gợi ý', listenReplays: 'Số lần nghe', btnNextStep: 'Bước tiếp theo →',
      grammarCultureNote: 'Ghi chú Ngữ pháp & Văn hóa', realClipLabel: 'Video thực tế', btnReplay: 'Xem lại',
      cultureStoryCards: '🃏 Thẻ văn hóa K-Culture', btnPhoto: 'Ảnh', btnCopyText: 'Sao chép chữ', btnSavePng: 'Lưu ảnh PNG',
      btnSaveSrs: 'Lưu vào SRS', btnPrevArrow: '← Trước', btnNextArrow: 'Tiếp →',
      studioModeSpeak: '🎙️ Luyện nói (Shadowing)', studioModeListen: '🎧 Luyện nghe (Quiz)',
      labelToday: 'Hôm nay', badgeCurated: 'Tuyển chọn', btnOpenGallery: 'Mở',
      subTabLessons: '📚 Bài học', subTabPractice: '🎭 Hội thoại & Hàng ngày'
    },
    id: {
      quizModeMeaning: 'Arti', quizModeListen: 'Dengar', quizModeBuild: 'Susun', quizModeTone: 'Nada',
      quizPromptMeaning: 'Pilih arti yang tepat', speechPolite: 'Sopan (존댓말)', speechCasual: 'Santai (반말)',
      btnHint: 'Petunjuk', listenReplays: 'Putar ulang', btnNextStep: 'Langkah Berikutnya →',
      grammarCultureNote: 'Catatan Tata Bahasa & Budaya', realClipLabel: 'Klip Asli', btnReplay: 'Putar Ulang',
      cultureStoryCards: '🃏 Kartu Cerita K-Culture', btnPhoto: 'Foto', btnCopyText: 'Salin Teks', btnSavePng: 'Simpan PNG',
      btnSaveSrs: 'Simpan SRS', btnPrevArrow: '← Sebelumnya', btnNextArrow: 'Lanjut →',
      studioModeSpeak: '🎙️ Bicara (Shadowing)', studioModeListen: '🎧 Dengar (Kuis)',
      labelToday: 'Hari ini', badgeCurated: 'Pilihan', btnOpenGallery: 'Buka',
      subTabLessons: '📚 Pelajaran', subTabPractice: '🎭 Roleplay & Harian'
    }
  };

  function applyGapTranslations(lang) {
    const dict = GAP_I18N[lang] || GAP_I18N.en;
    Object.keys(dict).forEach(function (key) {
      document.querySelectorAll('[data-i18n="' + key + '"]').forEach(function (el) {
        el.textContent = dict[key];
      });
    });
  }

  const QR_URL = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=2&data=https%3A%2F%2Fborakorean.com';

  // --------------------------------------------------------------------------
  // 3. 전용 폰트 및 안전 CSS 주입
  // --------------------------------------------------------------------------
  function injectFontsAndStyles() {
    if (!document.getElementById('bcs-pretendard-font')) {
      const pre = document.createElement('link');
      pre.id = 'bcs-pretendard-font';
      pre.rel = 'stylesheet';
      pre.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
      document.head.appendChild(pre);
    }

    if (!document.getElementById('bcs-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'bcs-google-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&family=Nanum+Brush+Script&family=Noto+Serif+KR:wght@400;600;700&display=swap';
      document.head.appendChild(link);
    }

    if (document.getElementById('bcs-plugin-styles')) return;
    const style = document.createElement('style');
    style.id = 'bcs-plugin-styles';
    style.textContent = [
      ".bcs-serif { font-family: 'Noto Serif KR', 'Gowun Batang', Georgia, serif; letter-spacing: -0.02em; }",
      ".bcs-brush { font-family: 'Nanum Brush Script', 'Gowun Batang', cursive, serif; }",
      ".bcs-font-editorial { font-family: 'Noto Serif KR', 'Gowun Batang', Georgia, serif; font-weight: 600; letter-spacing: -0.025em; line-height: 1.42; word-break: keep-all; text-wrap: balance; }",
      ".bcs-font-modern { font-family: 'Pretendard Variable', 'Pretendard', 'Noto Sans KR', sans-serif; font-weight: 700; letter-spacing: -0.03em; line-height: 1.36; word-break: keep-all; text-wrap: balance; }",
      ".bcs-font-soft { font-family: 'Gowun Dodum', 'Pretendard Variable', sans-serif; font-weight: 400; letter-spacing: -0.015em; line-height: 1.45; word-break: keep-all; text-wrap: balance; }",
      ".bcs-font-brush { font-family: 'Nanum Brush Script', 'Gowun Batang', cursive, serif; font-weight: 400; letter-spacing: 0.02em; line-height: 1.24; word-break: keep-all; }",
      ".bcs-sub-editorial { font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-weight: 500; letter-spacing: 0.02em; }",
      ".bcs-sub-modern { font-family: 'Pretendard Variable', 'Pretendard', Inter, sans-serif; font-weight: 500; letter-spacing: 0.015em; }",
      '.bcs-hairline { width: 28px; height: 1.5px; border-radius: 999px; margin: 4px auto; opacity: 0.6; }',
      '.bcs-vertical { writing-mode: vertical-rl; text-orientation: upright; letter-spacing: 0.14em; line-height: 1.3; margin: 0 auto; }',
      '.bcs-modal-backdrop { position: fixed; inset: 0; z-index: 120; background: rgba(2, 6, 23, 0.78); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 14px; }',
      '.bcs-modal-backdrop.hidden { display: none !important; }',
      '.bcs-studio-shell { width: 100%; max-width: 920px; max-height: 92vh; background: #ffffff; border-radius: 28px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 28px 70px rgba(0,0,0,0.55); border: 1px solid #ede9fe; }',
      '.bcs-studio-body { flex: 1; overflow-y: auto; display: grid; grid-template-columns: 1fr; }',
      '@media (min-width: 900px) { .bcs-studio-body { grid-template-columns: 5fr 7fr; overflow: hidden; } .bcs-studio-left, .bcs-studio-right { overflow-y: auto; max-height: calc(92vh - 58px); } }',
      '.bcs-ratio-post { aspect-ratio: 1 / 1; max-width: 340px; }',
      '.bcs-ratio-portrait { aspect-ratio: 4 / 5; max-width: 310px; }',
      '.bcs-ratio-story { aspect-ratio: 9 / 16; max-width: 245px; }',
      '.bcs-theme-film { background: #0f172a; color: #ffffff; }',
      '.bcs-theme-hanji { background-color: #f7f2e7; background-image: radial-gradient(rgba(139,115,85,0.09) 1px, transparent 0); background-size: 20px 20px; color: #1c1917; border: 1px solid rgba(139,115,85,0.28); }',
      '.bcs-theme-dancheong { background: #17282b; color: #fef3c7; box-shadow: inset 0 0 0 5px rgba(217,119,6,0.85), inset 0 0 0 9px rgba(13,148,136,0.82), inset 0 0 0 12px rgba(190,18,60,0.78); }',
      '.bcs-theme-neon { background: #120b2e; color: #ffffff; }',
      '.bcs-theme-pastel { background: linear-gradient(135deg, #ffe4e6, #ede9fe, #e0e7ff); color: #1e1b4b; }',
      '.bcs-stamp { width: 38px; height: 38px; border-radius: 8px; border: 2px solid rgba(185,28,28,0.9); background: rgba(254,242,242,0.92); color: #b91c1c; font-weight: 700; font-size: 11px; line-height: 1.08; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // 4. 전역 모달 2종 (5대 문화 매거진 + SNS 공유카드 스튜디오) DOM 생성
  // --------------------------------------------------------------------------
  function injectModals() {
    if (!document.getElementById('bcs-guide-modal')) {
      const guideWrap = document.createElement('div');
      guideWrap.id = 'bcs-guide-modal';
      guideWrap.className = 'bcs-modal-backdrop hidden';
      guideWrap.onclick = function (e) { if (e.target === guideWrap) BoraCultureSns.closeGuide(); };
      guideWrap.innerHTML = `
        <div style="width:100%;max-width:440px;max-height:86vh;background:#fff;border-radius:26px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
          <div style="background:linear-gradient(135deg,#6d28d9,#7c3aed,#4338ca);color:#fff;padding:18px 20px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <span id="bcs-cg-badge" style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,0.2);">Discover Korea</span>
              <h3 id="bcs-cg-title" style="font-size:18px;font-weight:900;margin:8px 0 2px;line-height:1.25;">Korean Culture</h3>
              <p id="bcs-cg-sub" style="font-size:12px;color:#ede9fe;margin:0;">Warm traditions of Korea</p>
            </div>
            <button onclick="BoraCultureSns.closeGuide()" style="width:32px;height:32px;border-radius:999px;background:rgba(255,255,255,0.18);color:#fff;border:0;display:flex;align-items:center;justify-content:center;" aria-label="Close">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div style="padding:12px 16px 0;display:flex;gap:6px;overflow-x:auto;" class="no-scrollbar">
            <button onclick="BoraCultureSns.openGuide('etiquette')" id="bcs-tab-etiquette" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0">🏮 Etiquette</button>
            <button onclick="BoraCultureSns.openGuide('seasons')" id="bcs-tab-seasons" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0">🌸 4 Seasons</button>
            <button onclick="BoraCultureSns.openGuide('kfood')" id="bcs-tab-kfood" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0">🍚 K-Food</button>
            <button onclick="BoraCultureSns.openGuide('hangul')" id="bcs-tab-hangul" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0">🔤 Hangul</button>
            <button onclick="BoraCultureSns.openGuide('aboutKorea')" id="bcs-tab-aboutKorea" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0">🇰🇷 Heritage</button>
          </div>
          <div id="bcs-cg-body" style="flex:1;overflow-y:auto;padding:16px 18px 20px;" class="no-scrollbar space-y-2.5 text-xs"></div>
        </div>
      `;
      document.body.appendChild(guideWrap);
    }

    if (!document.getElementById('bcs-studio-modal')) {
      const studioWrap = document.createElement('div');
      studioWrap.id = 'bcs-studio-modal';
      studioWrap.className = 'bcs-modal-backdrop hidden';
      studioWrap.onclick = function (e) { if (e.target === studioWrap) BoraCultureSns.closeStudio(); };
      studioWrap.innerHTML = `
        <div class="bcs-studio-shell">
          <div style="padding:12px 18px;border-bottom:1px solid #ede9fe;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#ffffff;">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span style="width:32px;height:32px;border-radius:12px;background:#7c3aed;color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fa-solid fa-wand-magic-sparkles text-xs"></i></span>
              <div style="min-width:0;">
                <p style="font-size:13px;font-weight:900;color:#0f172a;margin:0;line-height:1.2;">BoraKorean SNS Card Studio</p>
                <p id="bcs-dim-label" style="font-size:10px;font-weight:700;color:#7c3aed;margin:2px 0 0;">1080 × 1080 px (1:1 Post)</p>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button onclick="BoraCultureSns.speakStudioPhrase()" class="px-2.5 py-1.5 rounded-xl bg-bora-50 text-bora-700 text-[11px] font-extrabold"><i class="fa-solid fa-volume-high mr-1"></i>Listen</button>
              <button onclick="BoraCultureSns.closeStudio()" style="width:32px;height:32px;border-radius:12px;background:#f1f5f9;color:#475569;border:0;display:flex;align-items:center;justify-content:center;" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
            </div>
          </div>

          <div class="bcs-studio-body">
            <div class="bcs-studio-left no-scrollbar" style="background:linear-gradient(145deg,#0f172a,#2e1065,#0f172a);padding:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;">
              <div id="bcs-card-preview" class="bcs-ratio-post bcs-theme-film" style="position:relative;width:100%;border-radius:24px;overflow:hidden;box-shadow:0 22px 50px rgba(0,0,0,0.65);display:flex;flex-direction:column;justify-content:space-between;">
                <img id="bcs-bg-img" src="" alt="" onerror="this.classList.add('hidden')" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;" />
                <div id="bcs-bg-overlay" style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,0.48),rgba(15,23,42,0.32),rgba(15,23,42,0.88));"></div>

                <div style="position:relative;z-index:2;flex:1;padding:18px;display:flex;flex-direction:column;justify-content:space-between;">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                    <span id="bcs-brand-pill" style="font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.16);backdrop-filter:blur(6px);color:#fff;">borakorean.com</span>
                    <div id="bcs-stamp" class="bcs-stamp bcs-serif"><span>한국</span><span>보라</span></div>
                  </div>

                  <div style="margin:auto 0;padding:10px 6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;">
                    <span id="bcs-tag-pill" style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.14em;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.14);backdrop-filter:blur(4px);">✨ Beautiful Korean</span>
                    <p id="bcs-ko" class="bcs-font-editorial" style="font-size:23px;margin:2px 0 0;"></p>
                    <div id="bcs-hairline" class="bcs-hairline" style="background:#ffffff;"></div>
                    <p id="bcs-roman" class="bcs-sub-editorial" style="font-size:13px;opacity:0.92;margin:0;"></p>
                    <p id="bcs-meaning" style="font-size:13px;font-weight:500;opacity:0.96;margin:1px 0 0;line-height:1.45;font-family:'Pretendard Variable','Pretendard',Inter,sans-serif;letter-spacing:-0.01em;"></p>
                    <p id="bcs-note" class="hidden" style="font-size:10px;opacity:0.86;margin:2px 0 0;line-height:1.45;max-width:92%;"></p>
                  </div>

                  <div id="bcs-footer-bar" style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.18);">
                    <div style="min-width:0;text-align:left;flex:1;">
                      <p id="bcs-location" style="font-size:11px;font-weight:700;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📍 Seoul, Korea</p>
                      <p id="bcs-handle-view" style="font-size:10px;font-weight:800;opacity:0.85;margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#BoraKorean</p>
                    </div>
                    <div id="bcs-qr-wrap" style="width:42px;height:42px;border-radius:8px;background:#fff;padding:3px;flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                      <img id="bcs-qr-img" src="${QR_URL}" crossorigin="anonymous" alt="QR" style="width:100%;height:100%;object-fit:contain;" onerror="this.style.display='none'" />
                    </div>
                  </div>
                </div>
              </div>

              <div style="width:100%;max-width:340px;display:grid;grid-template-columns:2fr 1fr;gap:8px;">
                <button id="bcs-btn-png" onclick="BoraCultureSns.downloadPng()" class="py-2.5 px-3 rounded-2xl bg-bora-600 hover:bg-bora-500 text-white text-xs font-black shadow-lg">
                  <i class="fa-solid fa-download mr-1.5"></i>Save 1080px PNG
                </button>
                <button onclick="BoraCultureSns.nativeShare()" class="py-2.5 px-3 rounded-2xl bg-white hover:bg-bora-50 text-bora-800 text-xs font-black shadow-lg">
                  <i class="fa-solid fa-share-nodes mr-1"></i>Share
                </button>
              </div>
            </div>

            <div class="bcs-studio-right no-scrollbar" style="padding:18px;display:flex;flex-direction:column;gap:14px;background:#ffffff;">
              <div class="space-y-1.5">
                <p class="text-[10px] font-black text-slate-400 uppercase tracking-wider">1. SNS Format (1080px HD)</p>
                <div class="grid grid-cols-3 gap-1.5">
                  <button onclick="BoraCultureSns.setFormat('post')" data-bcs-fmt="post" class="bcs-fmt-btn py-2 rounded-xl text-[11px] font-extrabold">1:1 Post</button>
                  <button onclick="BoraCultureSns.setFormat('portrait')" data-bcs-fmt="portrait" class="bcs-fmt-btn py-2 rounded-xl text-[11px] font-extrabold">4:5 Feed</button>
                  <button onclick="BoraCultureSns.setFormat('story')" data-bcs-fmt="story" class="bcs-fmt-btn py-2 rounded-xl text-[11px] font-extrabold">9:16 Story</button>
                </div>
              </div>

              <div class="space-y-1.5">
                <p class="text-[10px] font-black text-slate-400 uppercase tracking-wider">2. Korean Aesthetic Theme</p>
                <div id="bcs-theme-chips" class="grid grid-cols-5 gap-1.5"></div>
              </div>

              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                  <p class="text-[10px] font-black text-slate-400 uppercase tracking-wider">3. Backdrop &amp; My Photo</p>
                  <div class="flex items-center gap-1">
                    <button onclick="BoraCultureSns.triggerUpload()" class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold"><i class="fa-solid fa-camera mr-1"></i>My Photo</button>
                    <button id="bcs-clear-upload" onclick="BoraCultureSns.clearUpload()" class="hidden px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-extrabold" title="Reset"><i class="fa-solid fa-rotate-left"></i></button>
                    <button onclick="BoraCultureSns.cycleStudioSpot()" class="px-2 py-1 rounded-lg bg-bora-50 text-bora-700 text-[10px] font-extrabold"><i class="fa-solid fa-shuffle mr-1"></i>Random</button>
                    <button id="bcs-photo-toggle" onclick="BoraCultureSns.toggleOption('photo')" class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-extrabold">Photo: ON</button>
                  </div>
                </div>
                <input id="bcs-file-input" type="file" accept="image/*" class="hidden" onchange="BoraCultureSns.handleUpload(event)" />
                <div id="bcs-spot-strip" class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"></div>
              </div>

              <div class="space-y-1.5">
                <p class="text-[10px] font-black text-slate-400 uppercase tracking-wider">4. Typography &amp; Traditional Elements</p>
                <div id="bcs-font-chips" class="grid grid-cols-4 gap-1.5"></div>
                <div class="flex flex-wrap gap-1.5 pt-0.5">
                  <button onclick="BoraCultureSns.toggleOption('vertical')" id="bcs-opt-vertical" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">🖌️ 세로쓰기: OFF</button>
                  <button onclick="BoraCultureSns.toggleOption('qr')" id="bcs-opt-qr" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">QR Code: ON</button>
                  <button onclick="BoraCultureSns.toggleOption('stamp')" id="bcs-opt-stamp" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">낙관 Stamp: ON</button>
                  <button onclick="BoraCultureSns.toggleOption('roman')" id="bcs-opt-roman" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">ABC: ON</button>
                  <button onclick="BoraCultureSns.toggleOption('meaning')" id="bcs-opt-meaning" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">Meaning: ON</button>
                  <button onclick="BoraCultureSns.toggleOption('note')" id="bcs-opt-note" class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold">Culture Tip: OFF</button>
                </div>
              </div>

              <div class="space-y-2 bg-bora-50/60 rounded-2xl p-3 border border-bora-100">
                <div id="bcs-preset-chips" class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"></div>
                <input id="bcs-in-ko" type="text" oninput="BoraCultureSns.onEdit()" placeholder="한국어 문장" class="w-full px-3 py-1.5 rounded-xl bg-white border border-bora-200 text-xs font-bold text-slate-900" />
                <div class="grid grid-cols-2 gap-1.5">
                  <input id="bcs-in-roman" type="text" oninput="BoraCultureSns.onEdit()" placeholder="Romanization" class="px-2.5 py-1.5 rounded-xl bg-white border border-bora-200 text-[11px]" />
                  <input id="bcs-in-meaning" type="text" oninput="BoraCultureSns.onEdit()" placeholder="Meaning" class="px-2.5 py-1.5 rounded-xl bg-white border border-bora-200 text-[11px]" />
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  <input id="bcs-in-loc" type="text" oninput="BoraCultureSns.onEdit()" placeholder="Location" class="px-2.5 py-1.5 rounded-xl bg-white border border-bora-200 text-[11px]" />
                  <input id="bcs-in-handle" type="text" oninput="BoraCultureSns.onEdit()" placeholder="@your_sns_id" class="px-2.5 py-1.5 rounded-xl bg-white border border-bora-200 text-[11px] font-bold text-bora-700" />
                </div>
              </div>

              <button onclick="BoraCultureSns.copyCaption()" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-bora-700 text-white text-xs font-extrabold transition-colors">
                <i class="fa-regular fa-copy mr-1.5"></i>Copy SNS Caption &amp; Hashtags
              </button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(studioWrap);
    }
  }

  // --------------------------------------------------------------------------
  // 5. 상태 및 유틸리티
  // --------------------------------------------------------------------------
  const state = {
    lang: 'en',
    currentTrack: 'cafe',
    hubSpotIdx: 1,
    format: 'post',
    theme: 'film',
    fontStyle: 'editorial',
    studioSpotIdx: 0,
    showPhoto: true,
    showRoman: true,
    showMeaning: true,
    showStamp: true,
    showNote: false,
    isVertical: false,
    showQr: true,
    customPhotoUrl: '',
    externalPhotoUrl: '',
    ko: KOREA_SPOTS[0].ko,
    roman: KOREA_SPOTS[0].roman,
    meaning: KOREA_SPOTS[0].en.meaning,
    note: KOREA_SPOTS[0].en.tip,
    location: KOREA_SPOTS[0].loc,
    handle: ''
  };

  const STATS_KEY = 'borakorean_culture_stats_v1';
  let drawerOpen = false;
  let deferredPwaPrompt = null;
  let adminTapCount = 0;
  let adminTapTimer = null;
  let photosSyncedCount = 0;

  function trackStat(slot, detail) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'culture_action', {
          action_slot: slot,
          track: state.currentTrack,
          lang: state.lang,
          detail: detail || ''
        });
      }
      const stats = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      const key = slot + ' (' + state.lang.toUpperCase() + ')';
      stats[key] = (stats[key] || 0) + 1;
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
  }

  function toast(msg) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg);
      return;
    }
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(window.bcsToastTimer);
    window.bcsToastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2400);
  }

  function speakKorean(text) {
    if (!text) return;
    if (typeof window.speakText === 'function') {
      window.speakText(text, 0.95);
      return;
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // 6. 1단계 렌더링: 좌측 패널 & 모바일 프로필을 '대한민국 문화 홍보 허브'로 교체
  // --------------------------------------------------------------------------
  function hideTopSoundEffectButtons() {
    const pcTextBtn = document.getElementById('pc-textsize-btn');
    const mobTextBtn = document.getElementById('mob-textsize-btn');
    const containers = [
      pcTextBtn ? pcTextBtn.parentElement : null,
      mobTextBtn ? mobTextBtn.parentElement : null,
      document.querySelector('#mobile-frame header')
    ].filter(Boolean);

    const seen = new Set();
    containers.forEach(function (box) {
      box.querySelectorAll('button').forEach(function (btn) {
        if (seen.has(btn)) return;
        seen.add(btn);
        const meta = [
          btn.id || '',
          btn.getAttribute('onclick') || '',
          btn.getAttribute('aria-label') || '',
          btn.getAttribute('title') || ''
        ].join(' ').toLowerCase();
        const hasVolIcon = Boolean(btn.querySelector('[class*="fa-volume"]'));
        if (hasVolIcon || /sfx|sound|mute|효과음/.test(meta)) {
          btn.classList.add('hidden');
          btn.style.setProperty('display', 'none', 'important');
        }
      });
    });
  }

  function renderCultureHub() {
    const lang = UI_COPY[state.lang] ? state.lang : 'en';
    const copy = UI_COPY[lang];
    const spot = KOREA_SPOTS[state.hubSpotIdx % KOREA_SPOTS.length];
    const loc = spot[lang] || spot.en;

    const qLabel = document.getElementById('culture-quick-track-label') || document.getElementById('biz-quick-track-label');
    if (qLabel) qLabel.textContent = copy.quickTracks;
    const dText = document.getElementById('culture-track-drawer-text') || document.getElementById('biz-track-drawer-text');
    if (dText) dText.textContent = drawerOpen ? copy.hideTracks : copy.allTracks;
    applyGapTranslations(lang);

    document.querySelectorAll('[data-quick-cat]').forEach(function (btn) {
      const active = btn.dataset.quickCat === state.currentTrack;
      btn.className = active
        ? 'culture-quick-pill py-1.5 px-1 rounded-xl text-[11px] font-extrabold bg-bora-600 text-white shadow-sm transition-all truncate'
        : 'culture-quick-pill py-1.5 px-1 rounded-xl text-[11px] font-extrabold bg-slate-100 hover:bg-bora-50 text-slate-600 transition-all truncate';
    });

    const affEl = document.getElementById('culture-spotlight-slot') || document.getElementById('biz-affiliate-card');
    if (affEl) {
      // 상단 풀컬러 선명 사진 + 하단 밝은 화이트 매거진 본문 (Tailwind v3 표준 클래스 + 높이 인라인 보강)
      affEl.innerHTML = `
        <div class="overflow-hidden rounded-3xl shadow-sm border border-bora-100 bg-white">
          <div class="relative bg-bora-100 overflow-hidden" style="height:176px;">
            <img src="${spot.img}" alt="${spot.loc}" onerror="this.style.opacity='0'" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
            <div class="absolute inset-0 pointer-events-none" style="background:linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0) 36%, rgba(15,23,42,0) 64%, rgba(15,23,42,0.52) 100%);"></div>

            <div class="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
              <span class="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-bora-700 text-[10px] font-extrabold uppercase tracking-wider shadow-sm truncate">${loc.badge}</span>
              <div class="flex items-center gap-1 shrink-0">
                <span class="px-2 py-0.5 rounded-full bg-slate-900/60 backdrop-blur-md text-[10px] font-bold text-white">${(state.hubSpotIdx % KOREA_SPOTS.length) + 1}/${KOREA_SPOTS.length}</span>
                <button onclick="BoraCultureSns.stepHubSpot(-1)" class="w-6 h-6 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-sm flex items-center justify-center transition-colors" aria-label="Previous"><i class="fa-solid fa-chevron-left text-[9px]"></i></button>
                <button onclick="BoraCultureSns.stepHubSpot(1)" class="w-6 h-6 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-sm flex items-center justify-center transition-colors" aria-label="Next"><i class="fa-solid fa-chevron-right text-[9px]"></i></button>
              </div>
            </div>

            <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900/65 backdrop-blur-md text-white text-[10px] font-bold truncate">
                <i class="fa-solid fa-location-dot text-bora-300"></i>${spot.loc}
              </span>
            </div>
          </div>

          <div class="p-3.5 space-y-2.5">
            <div class="flex gap-1 overflow-x-auto no-scrollbar">
              ${KOREA_SPOTS.map(function (s, i) {
                return `<button onclick="BoraCultureSns.selectHubSpot(${i})" class="px-2.5 py-1 rounded-xl text-[10px] font-extrabold shrink-0 transition-all ${i === state.hubSpotIdx ? 'bg-bora-600 text-white shadow-sm' : 'bg-bora-50 text-slate-600 hover:bg-bora-100'}">${s.short}</button>`;
              }).join('')}
            </div>

            <div>
              <h3 class="text-[15px] font-black text-slate-900 leading-snug">${loc.title}</h3>
              <p class="text-[11px] text-slate-600 leading-relaxed mt-0.5">${loc.desc}</p>
            </div>

            <div class="bg-bora-50 border border-bora-100 rounded-2xl p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="bcs-serif text-sm font-bold text-slate-900 truncate">${spot.ko}</p>
                <p class="text-[10px] text-slate-500 font-medium truncate">${loc.meaning}</p>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button onclick="BoraCultureSns.speakHubSpot()" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-bora-100 border border-bora-200 text-bora-700 text-[10px] font-black shadow-sm transition-colors">
                  <i class="fa-solid fa-volume-high mr-1"></i>${copy.listen}
                </button>
                <button onclick="BoraCultureSns.openStudioFromHub()" class="px-2.5 py-1.5 rounded-xl bg-bora-600 hover:bg-bora-700 text-white text-[10px] font-black shadow-sm transition-colors" title="Create SNS Card">
                  <i class="fa-solid fa-wand-magic-sparkles"></i>
                </button>
              </div>
            </div>

            <p class="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 font-semibold leading-snug">💡 ${loc.tip}</p>
          </div>
        </div>
      `;
    }

    const digEl = document.getElementById('culture-studio-slot') || document.getElementById('biz-digital-card');
    if (digEl) {
      digEl.innerHTML = `
        <div class="bg-white rounded-3xl p-4 border border-bora-200/80 shadow-sm space-y-2.5">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <span class="inline-block px-2 py-0.5 rounded-md bg-bora-100 text-bora-700 text-[9px] font-black uppercase">${copy.studioTag}</span>
              <h3 class="text-sm font-black text-slate-900 leading-snug">${copy.studioTitle}</h3>
              <p class="text-[11px] text-slate-500 leading-snug">${copy.studioDesc}</p>
            </div>
            <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-bora-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <i class="fa-solid fa-wand-magic-sparkles"></i>
            </div>
          </div>
          <div class="flex gap-2">
            <button onclick="BoraCultureSns.openStudioFromHub()" class="flex-1 py-2 rounded-xl bg-bora-600 hover:bg-bora-700 text-white text-xs font-extrabold shadow-sm transition-all">
              <i class="fa-solid fa-image mr-1.5"></i>${copy.studioBtn}
            </button>
            <button onclick="BoraCultureSns.openStudio({ format: 'story', theme: 'hanji', isVertical: true })" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition-all" title="Hanji Calligraphy Story">
              🖌️ 한지
            </button>
          </div>
        </div>
      `;
    }

    const grwEl = document.getElementById('culture-guides-slot') || document.getElementById('biz-growth-cards');
    if (grwEl) {
      grwEl.innerHTML = `
        <button onclick="BoraCultureSns.openGuide('etiquette')" class="bg-white hover:bg-rose-50/50 rounded-2xl p-3 border border-rose-200/70 shadow-sm text-left space-y-1 transition-all">
          <div class="flex items-center justify-between"><span class="w-7 h-7 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center text-xs">🏮</span><span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">GUIDE</span></div>
          <p class="text-xs font-black text-slate-900 leading-tight">${copy.etqT}</p>
          <p class="text-[10px] text-slate-500 leading-snug">${copy.etqD}</p>
        </button>
        <button onclick="BoraCultureSns.openGuide('seasons')" class="bg-white hover:bg-emerald-50/50 rounded-2xl p-3 border border-emerald-200/70 shadow-sm text-left space-y-1 transition-all">
          <div class="flex items-center justify-between"><span class="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">🌸</span><span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">NATURE</span></div>
          <p class="text-xs font-black text-slate-900 leading-tight">${copy.seaT}</p>
          <p class="text-[10px] text-slate-500 leading-snug">${copy.seaD}</p>
        </button>
        <button onclick="BoraCultureSns.openGuide('kfood')" class="bg-white hover:bg-amber-50/50 rounded-2xl p-3 border border-amber-200/70 shadow-sm text-left space-y-1 transition-all">
          <div class="flex items-center justify-between"><span class="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xs">🍚</span><span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">K-FOOD</span></div>
          <p class="text-xs font-black text-slate-900 leading-tight">${copy.foodT}</p>
          <p class="text-[10px] text-slate-500 leading-snug">${copy.foodD}</p>
        </button>
        <button onclick="BoraCultureSns.openGuide('hangul')" class="bg-white hover:bg-bora-50/60 rounded-2xl p-3 border border-bora-200/70 shadow-sm text-left space-y-1 transition-all">
          <div class="flex items-center justify-between"><span class="w-7 h-7 rounded-xl bg-bora-100 text-bora-700 flex items-center justify-center text-xs font-black">가</span><span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-bora-100 text-bora-700">1443</span></div>
          <p class="text-xs font-black text-slate-900 leading-tight">${copy.hanT}</p>
          <p class="text-[10px] text-slate-500 leading-snug">${copy.hanD}</p>
        </button>
      `;
    }

    const qrT = document.getElementById('culture-qr-title') || document.getElementById('biz-qr-title');
    if (qrT) qrT.textContent = copy.qrTitle;
    const qrD = document.getElementById('culture-qr-desc') || document.getElementById('biz-qr-desc');
    if (qrD) qrD.textContent = copy.qrDesc;

    document.querySelectorAll('button[onclick*="openSupportLink"]').forEach(function (btn) {
      btn.setAttribute('onclick', "BoraCultureSns.openGuide('aboutKorea')");
      btn.className = 'px-2.5 py-1.5 rounded-xl bg-bora-50 hover:bg-bora-100 border border-bora-200 text-bora-700 text-[10px] font-extrabold transition-all whitespace-nowrap';
      btn.textContent = '🇰🇷 Heritage';
    });

    const partnerSpan = document.getElementById('biz-partner-link');
    if (partnerSpan && partnerSpan.closest('button')) {
      const pBtn = partnerSpan.closest('button');
      pBtn.classList.add('hidden');
      if (pBtn.nextElementSibling && pBtn.nextElementSibling.textContent.trim() === '·') {
        pBtn.nextElementSibling.classList.add('hidden');
      }
    }
    document.querySelectorAll('button[onclick*="openPartnerModal"]').forEach(function (btn) {
      btn.classList.add('hidden');
    });

    const mobHubTitle = document.querySelector('#mobile-culture-hub h3') || document.querySelector('#mobile-biz-hub h3');
    if (mobHubTitle) mobHubTitle.textContent = copy.mobHubTitle;
    const mobSlot = document.getElementById('mobile-culture-slot') || document.getElementById('mobile-biz-slot');
    if (mobSlot) {
      mobSlot.innerHTML = `
        <button onclick="BoraCultureSns.openStudioFromHub()" class="w-full p-3 rounded-xl bg-white hover:bg-bora-50 border border-bora-200/70 flex items-center justify-between gap-2 text-left transition-all">
          <div class="min-w-0">
            <p class="text-[10px] font-extrabold text-bora-600 uppercase">${copy.studioTag}</p>
            <p class="text-xs font-black text-slate-900 truncate">${copy.studioTitle}</p>
          </div>
          <i class="fa-solid fa-wand-magic-sparkles text-xs text-bora-600 shrink-0"></i>
        </button>
        <div class="grid grid-cols-2 gap-2">
          <button onclick="BoraCultureSns.openGuide('etiquette')" class="p-2.5 rounded-xl bg-white border border-bora-200/70 text-left">
            <p class="text-[11px] font-black text-slate-900">🏮 ${copy.etqT}</p>
            <p class="text-[10px] font-semibold text-slate-500 truncate">${copy.etqD}</p>
          </button>
          <button onclick="BoraCultureSns.openGuide('hangul')" class="p-2.5 rounded-xl bg-white border border-bora-200/70 text-left">
            <p class="text-[11px] font-black text-slate-900">🔤 ${copy.hanT}</p>
            <p class="text-[10px] font-semibold text-slate-500 truncate">${copy.hanD}</p>
          </button>
        </div>
      `;
    }

    hideTopSoundEffectButtons();
  }

  // --------------------------------------------------------------------------
  // 7. 2단계 렌더링: SNS 공유카드 스튜디오 + 1080px HD PNG 캔버스 엔진
  // --------------------------------------------------------------------------
  function getActivePhotoUrl() {
    if (state.customPhotoUrl) return state.customPhotoUrl;
    if (state.externalPhotoUrl) return state.externalPhotoUrl;
    return KOREA_SPOTS[state.studioSpotIdx % KOREA_SPOTS.length].img;
  }

  function syncStudioInputs() {
    const map = {
      'bcs-in-ko': state.ko,
      'bcs-in-roman': state.roman,
      'bcs-in-meaning': state.meaning,
      'bcs-in-loc': state.location,
      'bcs-in-handle': state.handle
    };
    Object.keys(map).forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el.value !== map[id]) el.value = map[id];
    });
  }

  function renderStudio() {
    const fmt = FORMATS[state.format] || FORMATS.post;
    const th = THEMES[state.theme] || THEMES.film;
    const fnt = FONT_STYLES[state.fontStyle] || FONT_STYLES.editorial;
    const photoUrl = getActivePhotoUrl();

    const dimEl = document.getElementById('bcs-dim-label');
    if (dimEl) dimEl.textContent = fmt.label;

    const card = document.getElementById('bcs-card-preview');
    if (card) card.className = fmt.cls + ' ' + th.cardCls;

    const bgImg = document.getElementById('bcs-bg-img');
    if (bgImg) {
      const hideImg = !state.showPhoto || (state.theme === 'hanji' && !state.customPhotoUrl);
      if (bgImg.getAttribute('src') !== photoUrl) {
        bgImg.classList.remove('hidden');
        bgImg.src = photoUrl;
      }
      bgImg.classList.toggle('hidden', hideImg);
    }

    const overlay = document.getElementById('bcs-bg-overlay');
    if (overlay) {
      const hideImg = !state.showPhoto || (state.theme === 'hanji' && !state.customPhotoUrl);
      if (th.isLight) {
        overlay.style.background = 'linear-gradient(180deg,rgba(247,242,231,0.78),rgba(247,242,231,0.68),rgba(247,242,231,0.88))';
        overlay.classList.toggle('hidden', hideImg);
      } else {
        overlay.style.background = 'linear-gradient(180deg,rgba(12,16,32,0.52),rgba(12,16,32,0.34),rgba(10,14,28,0.88))';
        overlay.classList.remove('hidden');
      }
    }

    const pillBg = th.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.16)';
    const pillColor = th.isLight ? '#1e293b' : '#ffffff';
    const bPill = document.getElementById('bcs-brand-pill');
    if (bPill) { bPill.style.background = pillBg; bPill.style.color = pillColor; }
    const tPill = document.getElementById('bcs-tag-pill');
    if (tPill) { tPill.style.background = pillBg; tPill.style.color = pillColor; }
    const hLine = document.getElementById('bcs-hairline');
    if (hLine) { hLine.style.background = th.isLight ? '#7c3aed' : '#e9d5ff'; }
    const fBar = document.getElementById('bcs-footer-bar');
    if (fBar) fBar.style.borderTopColor = th.isLight ? 'rgba(15,23,42,0.15)' : 'rgba(255,255,255,0.18)';

    const koEl = document.getElementById('bcs-ko');
    if (koEl) {
      koEl.textContent = state.ko;
      const len = String(state.ko || '').length;
      const textShadow = th.isLight ? 'none' : '0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.45)';
      koEl.style.textShadow = textShadow;
      if (state.isVertical) {
        koEl.className = 'bcs-font-brush bcs-vertical';
        koEl.style.fontSize = state.format === 'story' ? '29px' : '27px';
        koEl.style.maxHeight = state.format === 'story' ? '210px' : '150px';
      } else {
        koEl.className = fnt.koClass;
        let sz = state.fontStyle === 'brush' ? 28 : (state.format === 'story' ? 20 : 23);
        if (len > 18) sz -= 2;
        if (len < 10) sz += 3;
        koEl.style.fontSize = sz + 'px';
        koEl.style.maxHeight = 'none';
      }
    }

    const rEl = document.getElementById('bcs-roman');
    if (rEl) {
      rEl.className = fnt.subClass;
      rEl.style.fontSize = state.fontStyle === 'editorial' || state.fontStyle === 'brush' ? '13.5px' : '11px';
      rEl.textContent = state.roman;
      rEl.classList.toggle('hidden', !state.showRoman || !state.roman);
    }
    const mEl = document.getElementById('bcs-meaning');
    if (mEl) { mEl.textContent = state.meaning; mEl.classList.toggle('hidden', !state.showMeaning || !state.meaning); }
    const nEl = document.getElementById('bcs-note');
    if (nEl) { nEl.textContent = state.note ? ('💡 ' + state.note) : ''; nEl.classList.toggle('hidden', !state.showNote || !state.note); }

    const locEl = document.getElementById('bcs-location');
    if (locEl) locEl.textContent = state.location ? ('📍 ' + state.location) : '📍 Korea';
    const hEl = document.getElementById('bcs-handle-view');
    if (hEl) hEl.textContent = state.handle || '#BoraKorean';

    const stampEl = document.getElementById('bcs-stamp');
    if (stampEl) stampEl.classList.toggle('hidden', !state.showStamp);
    const qrWrapEl = document.getElementById('bcs-qr-wrap');
    if (qrWrapEl) qrWrapEl.classList.toggle('hidden', !state.showQr);

    document.querySelectorAll('.bcs-fmt-btn').forEach(function (btn) {
      const on = btn.dataset.bcsFmt === state.format;
      btn.className = on
        ? 'bcs-fmt-btn py-2 rounded-xl text-[11px] font-extrabold bg-bora-600 text-white shadow-sm'
        : 'bcs-fmt-btn py-2 rounded-xl text-[11px] font-extrabold bg-slate-100 text-slate-600 hover:bg-bora-50';
    });

    const thWrap = document.getElementById('bcs-theme-chips');
    if (thWrap) {
      thWrap.innerHTML = Object.keys(THEMES).map(function (k) {
        const t = THEMES[k];
        return `<button onclick="BoraCultureSns.setTheme('${k}')" class="py-1.5 px-1 rounded-xl text-[10px] font-extrabold flex flex-col items-center gap-0.5 border ${state.theme === k ? 'bg-bora-600 text-white border-bora-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-bora-50'}"><span>${t.icon}</span><span>${t.name}</span></button>`;
      }).join('');
    }

    const fontWrap = document.getElementById('bcs-font-chips');
    if (fontWrap) {
      fontWrap.innerHTML = Object.keys(FONT_STYLES).map(function (k) {
        const f = FONT_STYLES[k];
        const on = state.fontStyle === k;
        return `<button onclick="BoraCultureSns.setFontStyle('${k}')" class="py-1.5 px-1.5 rounded-xl border text-center transition-all ${on ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-bora-50'}"><span class="block text-[11px] ${f.koClass}" style="line-height:1.1;">가나다</span><span class="block text-[9px] font-bold opacity-75 mt-0.5">${f.sub}</span></button>`;
      }).join('');
    }

    const strip = document.getElementById('bcs-spot-strip');
    if (strip) {
      strip.innerHTML = KOREA_SPOTS.map(function (s, i) {
        const active = !state.customPhotoUrl && !state.externalPhotoUrl && state.studioSpotIdx === i;
        const shortLbl = (s.short || '').replace(/^[^\w가-힣]+\s*/, '').split(' ')[0];
        return `<button onclick="BoraCultureSns.selectStudioSpot(${i})" class="relative w-14 h-12 rounded-xl overflow-hidden shrink-0 border-2 ${active ? 'border-bora-600 ring-2 ring-bora-200' : 'border-transparent opacity-80 hover:opacity-100'}" title="${s.loc}"><img src="${s.img}" alt="${s.loc}" class="w-full h-full object-cover" /><span style="position:absolute;left:0;right:0;bottom:0;background:rgba(15,23,42,0.68);color:#fff;font-size:8.5px;font-weight:700;padding:1px 2px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${shortLbl}</span></button>`;
      }).join('');
    }

    const pWrap = document.getElementById('bcs-preset-chips');
    if (pWrap) {
      pWrap.innerHTML = PHRASE_PRESETS.map(function (p, i) {
        return `<button onclick="BoraCultureSns.applyPreset(${i})" class="px-2 py-1 rounded-lg bg-white border border-bora-200 text-bora-700 text-[10px] font-extrabold shrink-0 hover:bg-bora-600 hover:text-white">${p.label}</button>`;
      }).join('');
    }

    const clearBtn = document.getElementById('bcs-clear-upload');
    if (clearBtn) clearBtn.classList.toggle('hidden', !state.customPhotoUrl);
    const pToggle = document.getElementById('bcs-photo-toggle');
    if (pToggle) pToggle.textContent = 'Photo: ' + (state.showPhoto ? 'ON' : 'OFF');

    const optMap = {
      'bcs-opt-vertical': ['🖌️ 세로쓰기', state.isVertical],
      'bcs-opt-qr': ['QR Code', state.showQr],
      'bcs-opt-stamp': ['낙관 Stamp', state.showStamp],
      'bcs-opt-roman': ['ABC', state.showRoman],
      'bcs-opt-meaning': ['Meaning', state.showMeaning],
      'bcs-opt-note': ['Culture Tip', state.showNote]
    };
    Object.keys(optMap).forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      const lbl = optMap[id][0];
      const on = optMap[id][1];
      el.textContent = lbl + ': ' + (on ? 'ON' : 'OFF');
      el.className = on
        ? 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-bora-600 text-white shadow-sm'
        : 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-slate-100 text-slate-500';
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawQrFallback(ctx, x, y, size) {
    const u = size / 11;
    function finder(gx, gy) {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(x + gx * u, y + gy * u, u * 3, u * 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + (gx + 0.6) * u, y + (gy + 0.6) * u, u * 1.8, u * 1.8);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(x + (gx + 1) * u, y + (gy + 1) * u, u, u);
    }
    finder(0, 0); finder(8, 0); finder(0, 8);
    ctx.fillStyle = '#0f172a';
    [[4,1],[6,1],[4,3],[5,4],[6,4],[4,6],[7,5],[9,5],[5,7],[7,7],[9,8],[6,9],[8,9],[10,10]].forEach(function (pt) {
      ctx.fillRect(x + pt[0] * u, y + pt[1] * u, u * 0.9, u * 0.9);
    });
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = cur ? (cur + ' ' + w) : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // 세로쓰기 전통 붓글씨 열 분할 헬퍼 (오른쪽 → 왼쪽 열 배치용)
  function splitVerticalCols(text, maxChars) {
    const clean = String(text || '').trim();
    if (!clean) return [''];
    const words = clean.split(/\s+/);
    const cols = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (cur && (cur.length + w.length) > maxChars) {
        cols.push(cur);
        cur = w;
      } else {
        cur = cur ? (cur + ' ' + w) : w;
      }
    }
    if (cur) cols.push(cur);
    const out = [];
    cols.forEach(function (c) {
      if (c.length <= maxChars + 2) {
        out.push(c);
      } else {
        for (let j = 0; j < c.length; j += maxChars) {
          out.push(c.slice(j, j + maxChars));
        }
      }
    });
    return out;
  }

  // 캔버스 하단 텍스트가 QR코드 영역과 겹치지 않도록 말줄임 보정
  function fitCanvasText(ctx, text, maxW) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxW) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  function loadImg(url) {
    return new Promise(function (resolve) {
      if (!url) { resolve(null); return; }
      let settled = false;
      const done = function (result) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      // 원격 이미지 응답 지연 시 PNG 저장이 무한 대기하지 않도록 안전 타임아웃 설정
      const timer = setTimeout(function () { done(null); }, 6000);
      const img = new Image();
      let finalUrl = url;
      if (!url.startsWith('data:') && !url.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
        // 브라우저의 non-CORS 미리보기 캐시와 분리해 1080px PNG 저장 시 이미지 누락 방지
        const sep = url.indexOf('?') >= 0 ? '&' : '?';
        finalUrl = url + sep + 'bcs_cors=1';
      }
      img.onload = function () { done(img); };
      img.onerror = function () { done(null); };
      img.src = finalUrl;
    });
  }

  async function renderCardBlob() {
    const fmt = FORMATS[state.format] || FORMATS.post;
    const th = THEMES[state.theme] || THEMES.film;
    const fnt = FONT_STYLES[state.fontStyle] || FONT_STYLES.editorial;
    const W = fmt.w;
    const H = fmt.h;

    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, th.grad[0]); grad.addColorStop(0.5, th.grad[1]); grad.addColorStop(1, th.grad[2]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    const drawPhoto = state.showPhoto && (state.theme !== 'hanji' || Boolean(state.customPhotoUrl));
    if (drawPhoto) {
      const img = await loadImg(getActivePhotoUrl());
      if (img) {
        const ir = img.width / img.height;
        const cr = W / H;
        let dw = W, dh = H, dx = 0, dy = 0;
        if (ir > cr) { dw = H * ir; dx = (W - dw) / 2; }
        else { dh = W / ir; dy = (H - dh) / 2; }
        ctx.drawImage(img, dx, dy, dw, dh);
      }
      const ov = ctx.createLinearGradient(0, 0, 0, H);
      if (th.isLight) {
        ov.addColorStop(0, 'rgba(247,242,231,0.80)'); ov.addColorStop(0.5, 'rgba(247,242,231,0.72)'); ov.addColorStop(1, 'rgba(247,242,231,0.90)');
      } else {
        ov.addColorStop(0, 'rgba(15,23,42,0.52)'); ov.addColorStop(0.45, 'rgba(15,23,42,0.36)'); ov.addColorStop(1, 'rgba(15,23,42,0.90)');
      }
      ctx.fillStyle = ov; ctx.fillRect(0, 0, W, H);
    }

    if (state.theme === 'dancheong') {
      ctx.strokeStyle = 'rgba(217,119,6,0.85)'; ctx.lineWidth = 14; ctx.strokeRect(22, 22, W - 44, H - 44);
      ctx.strokeStyle = 'rgba(13,148,136,0.82)'; ctx.lineWidth = 10; ctx.strokeRect(42, 42, W - 84, H - 84);
      ctx.strokeStyle = 'rgba(190,18,60,0.78)'; ctx.lineWidth = 6; ctx.strokeRect(58, 58, W - 116, H - 116);
    } else if (state.theme === 'hanji') {
      ctx.strokeStyle = 'rgba(139,115,85,0.28)'; ctx.lineWidth = 4; ctx.strokeRect(44, 44, W - 88, H - 88);
    }

    const padX = 92;
    const padTop = state.format === 'story' ? 140 : 92;
    const padBottom = state.format === 'story' ? 150 : 92;

    ctx.font = '800 28px Inter, "Noto Sans KR", sans-serif';
    ctx.fillStyle = th.isLight ? 'rgba(30,41,59,0.1)' : 'rgba(255,255,255,0.16)';
    drawRoundedRect(ctx, padX, padTop, 300, 56, 28); ctx.fill();
    ctx.fillStyle = th.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BORAKOREAN.COM', padX + 150, padTop + 29);

    if (state.showStamp) {
      const sx = W - padX - 84, sy = padTop - 6;
      ctx.fillStyle = 'rgba(254,242,242,0.92)'; ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 5;
      drawRoundedRect(ctx, sx, sy, 84, 84, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b91c1c'; ctx.font = '700 28px "Gowun Batang", "Noto Sans KR", serif';
      ctx.fillText('한국', sx + 42, sy + 28); ctx.fillText('보라', sx + 42, sy + 60);
    }

    const cx = W / 2, maxW = W - padX * 2;
    let curY = H * 0.44;
    if (state.isVertical) {
      const cols = splitVerticalCols(state.ko, state.format === 'story' ? 10 : 7);
      const fs = state.format === 'story' ? 96 : 86;
      const gap = 114, step = fs * 1.02;
      const maxLen = Math.max.apply(null, cols.map(function (c) { return c.length; }).concat([1]));
      const startY = Math.max(padTop + 170, (H * 0.45) - (maxLen * step / 2));

      ctx.font = '700 22px "Pretendard Variable", Inter, sans-serif'; ctx.fillStyle = th.sub; ctx.textAlign = 'center';
      ctx.fillText('✨  B E A U T I F U L   K O R E A N', cx, startY - 62);

      ctx.fillStyle = th.text; ctx.font = '400 ' + fs + 'px "Nanum Brush Script", "Gowun Batang", serif';
      if (!th.isLight) { ctx.shadowColor = 'rgba(0,0,0,0.52)'; ctx.shadowBlur = 22; }
      const totalW = (cols.length - 1) * gap;
      // 전통 세로쓰기: 오른쪽 열에서 왼쪽 열 순서로 배치
      cols.forEach(function (colStr, colIdx) {
        const x = cx + (totalW / 2) - (colIdx * gap);
        Array.from(colStr).forEach(function (ch, rowIdx) {
          if (ch === ' ') return;
          ctx.fillText(ch, x, startY + rowIdx * step);
        });
      });
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      curY = startY + (maxLen * step) + 46;
    } else {
      // 가로쓰기: 선택된 서체 프리셋(Editorial / Modern / Soft / Brush)과 길이별 크기 자동 보정
      const koLen = String(state.ko || '').length;
      let baseKoSize = state.fontStyle === 'brush' ? 96 : (state.format === 'story' ? 74 : 80);
      if (koLen > 18) baseKoSize -= 10;
      else if (koLen > 13) baseKoSize -= 4;
      else if (koLen < 10) baseKoSize += 10;

      const koLineH = Math.round(baseKoSize * 1.28);
      ctx.font = fnt.canvasKo.replace('{size}', String(baseKoSize));
      const koLines = wrapLines(ctx, state.ko, maxW);
      const koStartY = Math.max(padTop + 190, (H * 0.44) - ((koLines.length - 1) * koLineH) / 2);

      ctx.font = '700 22px "Pretendard Variable", Inter, sans-serif';
      ctx.fillStyle = th.sub;
      ctx.textAlign = 'center';
      ctx.fillText('✨  B E A U T I F U L   K O R E A N', cx, koStartY - 82);

      ctx.fillStyle = th.text;
      ctx.font = fnt.canvasKo.replace('{size}', String(baseKoSize));
      if (!th.isLight) { ctx.shadowColor = 'rgba(0,0,0,0.48)'; ctx.shadowBlur = 24; }
      koLines.forEach(function (line, i) {
        ctx.fillText(line, cx, koStartY + i * koLineH);
      });
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      // 얇은 헤어라인 구분선
      const lineY = koStartY + (koLines.length - 1) * koLineH + Math.round(baseKoSize * 0.72);
      ctx.fillStyle = th.isLight ? '#7c3aed' : '#e9d5ff';
      ctx.globalAlpha = 0.65;
      drawRoundedRect(ctx, cx - 32, lineY, 64, 4, 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      curY = lineY + 42;
    }

    // 로마자 발음
    if (state.showRoman && state.roman) {
      ctx.font = fnt.canvasRoman;
      ctx.fillStyle = th.sub;
      ctx.textAlign = 'center';
      const rLines = wrapLines(ctx, state.roman, maxW);
      rLines.forEach(function (line, i) {
        ctx.fillText(line, cx, curY + i * 42);
      });
      curY += rLines.length * 42 + 16;
    }

    // 번역 뜻
    if (state.showMeaning && state.meaning) {
      ctx.font = fnt.canvasMeaning;
      ctx.fillStyle = th.text;
      ctx.textAlign = 'center';
      const mLines = wrapLines(ctx, state.meaning, maxW);
      mLines.forEach(function (line, i) {
        ctx.fillText(line, cx, curY + i * 48);
      });
      curY += mLines.length * 48 + 14;
    }

    // 선택형 문화 팁
    if (state.showNote && state.note) {
      ctx.font = '500 26px "Pretendard Variable", Inter, "Noto Sans KR", sans-serif';
      ctx.fillStyle = th.sub;
      ctx.textAlign = 'center';
      const nLines = wrapLines(ctx, '💡 ' + state.note, maxW - 32).slice(0, 2);
      nLines.forEach(function (line, i) {
        ctx.fillText(line, cx, curY + i * 36);
      });
    }

    // 하단 구분선 · 명소 위치 · SNS 계정 서명 · 선택형 QR코드
    const footY = H - padBottom;
    const qrBoxSize = state.showQr ? 112 : 0;
    const maxFootTextW = maxW - (state.showQr ? (qrBoxSize + 28) : 0);

    ctx.strokeStyle = th.isLight ? 'rgba(30,41,59,0.16)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footY - 88);
    ctx.lineTo(W - padX, footY - 88);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 30px "Pretendard Variable", Inter, "Noto Sans KR", sans-serif';
    ctx.fillStyle = th.text;
    const locText = fitCanvasText(ctx, '📍 ' + (state.location || 'Korea'), maxFootTextW);
    ctx.fillText(locText, padX, footY - 32);

    ctx.font = '700 26px "Pretendard Variable", Inter, "Noto Sans KR", sans-serif';
    ctx.fillStyle = th.sub;
    const handleText = fitCanvasText(ctx, state.handle || '#BoraKorean · borakorean.com', maxFootTextW);
    ctx.fillText(handleText, padX, footY + 14);

    if (state.showQr) {
      const qx = W - padX - qrBoxSize;
      const qy = footY - 66;
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, qx, qy, qrBoxSize, qrBoxSize, 16);
      ctx.fill();

      const qrImg = await loadImg(QR_URL);
      if (qrImg) {
        ctx.drawImage(qrImg, qx + 10, qy + 10, qrBoxSize - 20, qrBoxSize - 20);
      } else {
        drawQrFallback(ctx, qx + 12, qy + 12, qrBoxSize - 24);
      }
    }

    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) { resolve(blob); }, 'image/png', 1.0);
    });
  }

  // 다국어 SNS 캡션 + 해시태그 자동 생성
  function buildCaption() {
    const intros = {
      en: "✨ Today's Beautiful Korean Phrase",
      es: '✨ Frase Coreana de Hoy',
      vi: '✨ Câu tiếng Hàn đẹp hôm nay',
      id: '✨ Frasa Korea Indah Hari Ini'
    };
    const footers = {
      en: 'Learn Korean & feel K-Culture for free 👉 https://borakorean.com',
      es: 'Aprende coreano y siente K-Cultura gratis 👉 https://borakorean.com',
      vi: 'Học tiếng Hàn & khám phá văn hóa Hàn miễn phí 👉 https://borakorean.com',
      id: 'Belajar bahasa & budaya Korea gratis 👉 https://borakorean.com'
    };
    const tags = {
      en: '#BoraKorean #LearnKorean #KoreanCulture #VisitKorea #Seoul #Hangul',
      es: '#BoraKorean #AprenderCoreano #CulturaCoreana #CoreaDelSur #Seul #Hangul',
      vi: '#BoraKorean #HocTiengHan #VanHoaHanQuoc #DuLichHanQuoc #Seoul #Hangul',
      id: '#BoraKorean #BelajarBahasaKorea #BudayaKorea #WisataKorea #Seoul #Hangul'
    };
    const l = intros[state.lang] ? state.lang : 'en';
    const rawLines = [
      intros[l],
      '',
      '🇰🇷 "' + (state.ko || '') + '"',
      state.roman ? ('🗣️ ' + state.roman) : '',
      state.meaning ? ('💬 ' + state.meaning) : '',
      state.location ? ('📍 ' + state.location) : '',
      '',
      footers[l],
      tags[l]
    ];
    return rawLines.filter(function (v, idx, arr) {
      return v !== '' || (idx > 0 && arr[idx - 1] !== '');
    }).join('\n');
  }

  // 구글 시트 자동 동기화 파일(./data/photos.json) 병합
  async function syncPhotosJson() {
    try {
      const res = await fetch('./data/photos.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : (raw.photos || raw.items || raw.gallery || []);
      if (!Array.isArray(list) || !list.length) return;

      const existingImgs = new Set(KOREA_SPOTS.map(function (s) { return s.img; }));
      let added = 0;

      list.forEach(function (p, idx) {
        if (!p || typeof p !== 'object') return;
        const imgUrl = p.url || p.img || p.image || p.src || '';
        if (!imgUrl || existingImgs.has(imgUrl)) return;
        existingImgs.add(imgUrl);

        const loc = p.location || p.loc || p.place || p.region || 'Korea';
        const ko = p.ko || p.phrase || p.korean || '한국은 정말 아름다워요.';
        const roman = p.roman || p.romanization || '';
        const enMean = p.meaning || p.en || p.meaning_en || p.caption || loc;
        const title = p.title || loc;
        const desc = p.desc || p.description || p.story || ('Explore ' + loc + ' and feel the authentic charm of Korea.');
        const tip = p.tip || p.note || ('Captured in ' + loc + ' — share this moment on SNS!');
        const badge = p.tag || p.theme || p.category || 'Korea Gallery';
        const shortLabel = '📸 ' + String(loc).split(',')[0].slice(0, 12);

        KOREA_SPOTS.push({
          id: p.id || ('sheet_photo_' + (idx + 1)),
          short: shortLabel,
          tracks: p.track ? [String(p.track).toLowerCase()] : [],
          img: imgUrl,
          loc: loc,
          ko: ko,
          roman: roman,
          en: { badge: badge, title: title, desc: desc, meaning: enMean, tip: tip },
          es: { badge: badge, title: title, desc: p.desc_es || desc, meaning: p.es || p.meaning_es || enMean, tip: p.tip_es || tip },
          vi: { badge: badge, title: title, desc: p.desc_vi || desc, meaning: p.vi || p.meaning_vi || enMean, tip: p.tip_vi || tip },
          id: { badge: badge, title: title, desc: p.desc_id || desc, meaning: p.id_lang || p.meaning_id || enMean, tip: p.tip_id || tip }
        });
        added += 1;
      });

      if (added > 0) {
        photosSyncedCount += added;
        renderCultureHub();
        renderStudio();
      }
    } catch (e) {
      // data/photos.json이 없거나 로컬 file:// 환경인 경우 기본 10대 명소로 안전 유지
    }
  }

  // --------------------------------------------------------------------------
  // 8. 공개 API (window.BoraCultureSns)
  // --------------------------------------------------------------------------
  const BoraCultureSns = {
    syncLang: function (lang) {
      if (!lang) return;
      state.lang = UI_COPY[lang] ? lang : 'en';
      renderCultureHub();
    },

    syncTrack: function (track) {
      if (!track) return;
      state.currentTrack = track;
      const grp = TRACK_TO_GROUP[track];
      if (grp) this.setTrackGroupTab(grp);
      const found = KOREA_SPOTS.findIndex(function (s) { return s.tracks && s.tracks.indexOf(track) >= 0; });
      if (found >= 0) state.hubSpotIdx = found;
      renderCultureHub();
    },

    toggleTrackDrawer: function () {
      drawerOpen = !drawerOpen;
      const drawer = document.getElementById('pc-all-tracks-drawer');
      const icon = document.getElementById('culture-track-drawer-icon') || document.getElementById('biz-track-drawer-icon');
      if (drawer) drawer.classList.toggle('hidden', !drawerOpen);
      if (icon) icon.style.transform = drawerOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      renderCultureHub();
    },

    setTrackGroupTab: function (grp) {
      ['real', 'daily', 'culture'].forEach(function (g) {
        const tab = document.getElementById('pc-grp-tab-' + g);
        const panel = document.getElementById('pc-grp-panel-' + g);
        const active = g === grp;
        if (tab) {
          tab.className = active
            ? 'flex-1 py-1 rounded-lg text-[10px] font-extrabold bg-white text-bora-700 shadow-sm transition-all'
            : 'flex-1 py-1 rounded-lg text-[10px] font-extrabold text-slate-500 transition-all';
        }
        if (panel) panel.classList.toggle('hidden', !active);
      });
    },

    triggerPwaInstall: async function () {
      if (!deferredPwaPrompt) {
        toast('Use browser menu → "Add to Home Screen"');
        return;
      }
      trackStat('pwa_install_click');
      deferredPwaPrompt.prompt();
      try { await deferredPwaPrompt.userChoice; } catch (e) {}
      deferredPwaPrompt = null;
      const btn = document.getElementById('pwa-install-btn');
      if (btn) btn.classList.add('hidden');
    },

    openDiscoverGallery: function () {
      const modal = document.getElementById('discover-gallery-modal');
      if (modal) modal.classList.remove('hidden');
    },

    closeDiscoverGallery: function () {
      const modal = document.getElementById('discover-gallery-modal');
      if (modal) modal.classList.add('hidden');
    },

    handleAdminTap: function () {
      adminTapCount += 1;
      clearTimeout(adminTapTimer);
      adminTapTimer = setTimeout(function () { adminTapCount = 0; }, 1200);
      if (adminTapCount >= 3) {
        adminTapCount = 0;
        this.openOwnerConsole();
      }
    },

    openOwnerConsole: function () {
      const modal = document.getElementById('owner-console-modal') || document.getElementById('biz-analytics-modal');
      const body = document.getElementById('owner-stats-body') || document.getElementById('biz-analytics-body');
      this.runHealthCheck();
      if (body) {
        let stats = {};
        try { stats = JSON.parse(localStorage.getItem(STATS_KEY) || '{}'); } catch (e) {}
        const entries = Object.entries(stats).sort(function (a, b) { return b[1] - a[1]; });
        body.innerHTML = entries.length
          ? entries.map(function (kv) {
              return '<div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"><span class="font-bold text-slate-700 truncate pr-2">' + kv[0] + '</span><span class="px-2 py-0.5 rounded-lg bg-bora-100 text-bora-700 font-black shrink-0">' + kv[1] + '</span></div>';
            }).join('')
          : '<p class="text-slate-400 text-center py-3">No culture/SNS card actions recorded yet.</p>';
      }
      if (modal) modal.classList.remove('hidden');
    },

    closeOwnerConsole: function () {
      const modal = document.getElementById('owner-console-modal') || document.getElementById('biz-analytics-modal');
      if (modal) modal.classList.add('hidden');
    },

    runHealthCheck: function () {
      const listEl = document.getElementById('owner-health-list');
      if (!listEl) return;
      const isLiveJs = typeof window.switchLessonCategory === 'function' && typeof window.switchTab === 'function';
      const hasHd = Boolean(window.BoraHdAudio);
      const hdCount = (hasHd && window.BoraHdAudio.getManifest) ? ((window.BoraHdAudio.getManifest() || {}).count || 0) : 0;
      const checks = [
        { label: 'Core/Learn/Tools', ok: isLiveJs, text: isLiveJs ? 'Live JS' : 'Missing' },
        { label: 'HD AI Audio', ok: hasHd && hdCount > 0, text: hasHd ? (hdCount + ' MP3s') : 'TTS Only' },
        { label: 'Korea Spots', ok: KOREA_SPOTS.length >= 10, text: KOREA_SPOTS.length + ' (' + photosSyncedCount + ' sheet)' },
        { label: 'SNS PNG Engine', ok: typeof HTMLCanvasElement !== 'undefined', text: '1080px Ready' },
        { label: 'Web Share API', ok: Boolean(navigator.share), text: navigator.share ? 'Native Share' : 'Desktop DL' },
        { label: 'Service Worker', ok: 'serviceWorker' in navigator, text: 'serviceWorker' in navigator ? 'PWA Ready' : 'No SW' }
      ];
      listEl.innerHTML = checks.map(function (c) {
        return '<div class="flex items-center justify-between bg-white border ' + (c.ok ? 'border-emerald-200' : 'border-amber-200') + ' rounded-xl px-2.5 py-1.5"><span class="font-bold text-slate-700 truncate pr-1">' + c.label + '</span><span class="font-black shrink-0 ' + (c.ok ? 'text-emerald-600' : 'text-amber-600') + '">' + (c.ok ? '✓ ' : '• ') + c.text + '</span></div>';
      }).join('');
    },

    resetStats: function () {
      try { localStorage.removeItem(STATS_KEY); } catch (e) {}
      this.openOwnerConsole();
      toast('Local activity stats cleared.');
    },

    selectHubSpot: function (i) { state.hubSpotIdx = i % KOREA_SPOTS.length; renderCultureHub(); },
    stepHubSpot: function (dir) { state.hubSpotIdx = (state.hubSpotIdx + dir + KOREA_SPOTS.length) % KOREA_SPOTS.length; renderCultureHub(); },
    speakHubSpot: function () {
      trackStat('spotlight_listen');
      speakKorean(KOREA_SPOTS[state.hubSpotIdx % KOREA_SPOTS.length].ko);
    },

    openGuide: function (tabKey) {
      const key = tabKey || 'etiquette';
      trackStat('culture_guide', key);
      const data = CULTURE_GUIDES[key] || CULTURE_GUIDES.etiquette;
      document.getElementById('bcs-cg-badge').textContent = data.badge;
      document.getElementById('bcs-cg-title').textContent = data.title;
      document.getElementById('bcs-cg-sub').textContent = data.sub;
      ['etiquette', 'seasons', 'kfood', 'hangul', 'aboutKorea'].forEach(function (k) {
        const b = document.getElementById('bcs-tab-' + k);
        if (!b) return;
        b.className = k === key
          ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 bg-bora-600 text-white shadow-sm'
          : 'px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 bg-slate-100 text-slate-600 hover:bg-bora-50';
      });
      document.getElementById('bcs-cg-body').innerHTML = data.items.map(function (it) {
        return `<div class="bg-bora-50/70 border border-bora-100 rounded-2xl p-3 flex items-start gap-2.5"><span class="text-xl leading-none shrink-0 mt-0.5">${it.icon}</span><div><p class="font-black text-slate-900">${it.title}</p><p class="text-[11px] text-slate-600 leading-relaxed mt-0.5">${it.desc}</p></div></div>`;
      }).join('');
      const modal = document.getElementById('bcs-guide-modal');
      if (modal) modal.classList.remove('hidden');
    },
    closeGuide: function () {
      const modal = document.getElementById('bcs-guide-modal');
      if (modal) modal.classList.add('hidden');
    },

    openStudio: function (opts) {
      const o = opts || {};
      if (o.format && FORMATS[o.format]) state.format = o.format;
      if (o.theme && THEMES[o.theme]) state.theme = o.theme;
      if (typeof o.isVertical === 'boolean') state.isVertical = o.isVertical;
      if (typeof o.spotIdx === 'number') { state.studioSpotIdx = o.spotIdx; state.externalPhotoUrl = ''; state.customPhotoUrl = ''; }
      if (o.externalPhotoUrl) { state.externalPhotoUrl = o.externalPhotoUrl; state.customPhotoUrl = ''; }

      const spot = KOREA_SPOTS[state.studioSpotIdx % KOREA_SPOTS.length];
      const loc = spot[state.lang] || spot.en;
      if (o.ko) state.ko = o.ko;
      if (o.roman !== undefined) state.roman = o.roman;
      if (o.meaning !== undefined) state.meaning = o.meaning;
      if (o.location) state.location = o.location;
      if (o.note !== undefined) state.note = o.note;
      else if (!state.note) state.note = loc.tip;

      syncStudioInputs();
      renderStudio();
      trackStat('sns_studio_open', state.format + '_' + state.theme);
      const modal = document.getElementById('bcs-studio-modal');
      if (modal) modal.classList.remove('hidden');
    },

    openStudioFromHub: function () {
      const spot = KOREA_SPOTS[state.hubSpotIdx % KOREA_SPOTS.length];
      const loc = spot[state.lang] || spot.en;
      this.openStudio({
        spotIdx: state.hubSpotIdx,
        ko: spot.ko,
        roman: spot.roman,
        meaning: loc.meaning,
        location: spot.loc,
        note: loc.tip
      });
    },

    openFromWordCard: function () {
      const koEl = document.getElementById('wc-ko');
      const romEl = document.getElementById('wc-roman');
      const meanEl = document.getElementById('wc-meaning');
      this.openStudio({
        ko: koEl ? koEl.textContent.trim() : state.ko,
        roman: romEl ? romEl.textContent.trim() : '',
        meaning: meanEl ? meanEl.textContent.trim() : '',
        theme: 'hanji',
        format: 'post'
      });
    },

    closeStudio: function () {
      const modal = document.getElementById('bcs-studio-modal');
      if (modal) modal.classList.add('hidden');
    },
    setFormat: function (f) { if (FORMATS[f]) { state.format = f; renderStudio(); } },
    setTheme: function (t) {
      if (!THEMES[t]) return;
      state.theme = t;
      // 테마에 가장 잘 어울리는 정교한 서체 자동 추천
      if (t === 'hanji' || t === 'dancheong') state.fontStyle = 'editorial';
      else if (t === 'pastel') state.fontStyle = 'soft';
      else if (t === 'neon') state.fontStyle = 'modern';
      renderStudio();
    },
    setFontStyle: function (f) { if (FONT_STYLES[f]) { state.fontStyle = f; renderStudio(); } },
    selectStudioSpot: function (i) {
      state.customPhotoUrl = ''; state.externalPhotoUrl = '';
      state.studioSpotIdx = i % KOREA_SPOTS.length;
      const s = KOREA_SPOTS[state.studioSpotIdx];
      const loc = s[state.lang] || s.en;
      state.location = s.loc; state.note = loc.tip;
      syncStudioInputs(); renderStudio();
    },
    cycleStudioSpot: function () { this.selectStudioSpot(state.studioSpotIdx + 1); },
    applyPreset: function (i) {
      const p = PHRASE_PRESETS[i]; if (!p) return;
      state.ko = p.ko; state.roman = p.roman; state.meaning = p[state.lang] || p.en;
      if (p.spotId && !state.customPhotoUrl) {
        const matchIdx = KOREA_SPOTS.findIndex(function (s) { return s.id === p.spotId; });
        if (matchIdx >= 0) {
          state.studioSpotIdx = matchIdx;
          state.externalPhotoUrl = '';
          const matched = KOREA_SPOTS[matchIdx];
          const loc = matched[state.lang] || matched.en;
          state.location = matched.loc;
          state.note = loc.tip;
        }
      }
      syncStudioInputs(); renderStudio();
    },
    triggerUpload: function () {
      const input = document.getElementById('bcs-file-input');
      if (input) input.click();
    },
    handleUpload: function (e) {
      const file = e && e.target && e.target.files ? e.target.files[0] : null;
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = function (ev) {
        state.customPhotoUrl = String((ev.target && ev.target.result) || '');
        state.externalPhotoUrl = ''; state.showPhoto = true;
        renderStudio(); toast('📷 My Photo applied!');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
    clearUpload: function () { state.customPhotoUrl = ''; renderStudio(); },
    toggleOption: function (k) {
      if (k === 'photo') state.showPhoto = !state.showPhoto;
      if (k === 'vertical') state.isVertical = !state.isVertical;
      if (k === 'qr') state.showQr = !state.showQr;
      if (k === 'stamp') state.showStamp = !state.showStamp;
      if (k === 'roman') state.showRoman = !state.showRoman;
      if (k === 'meaning') state.showMeaning = !state.showMeaning;
      if (k === 'note') state.showNote = !state.showNote;
      renderStudio();
    },
    onEdit: function () {
      const g = function (id) { const el = document.getElementById(id); return el ? el.value : ''; };
      state.ko = g('bcs-in-ko');
      state.roman = g('bcs-in-roman');
      state.meaning = g('bcs-in-meaning');
      state.location = g('bcs-in-loc');
      state.handle = g('bcs-in-handle').trim();
      renderStudio();
    },
    speakStudioPhrase: function () { speakKorean(state.ko); },

    copyCaption: function () {
      try {
        const ta = document.createElement('textarea');
        ta.value = buildCaption();
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast('📋 SNS Caption & Hashtags copied!');
      } catch (e) { toast('Copy failed.'); }
    },

    downloadPng: async function () {
      const btn = document.getElementById('bcs-btn-png');
      if (btn) btn.disabled = true;
      toast('🎨 Rendering 1080px HD PNG...');
      try {
        const blob = await renderCardBlob();
        if (!blob) throw new Error('Render failed');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'borakorean-' + state.format + '-' + state.theme + '.png';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        trackStat('sns_png_saved', state.format + '_' + state.theme);
        toast('✅ 1080px PNG saved!');
      } catch (e) {
        toast('Could not export PNG. Try Photo: OFF or local upload.');
      } finally {
        if (btn) btn.disabled = false;
      }
    },

    nativeShare: async function () {
      try {
        const blob = await renderCardBlob();
        const text = buildCaption();
        if (blob && navigator.share && navigator.canShare) {
          const file = new File([blob], 'borakorean-' + state.format + '.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: 'BoraKorean', text: text, files: [file] });
            toast('🎉 Shared to SNS!');
            return;
          }
        }
        if (navigator.share) {
          await navigator.share({ title: 'BoraKorean', text: text, url: 'https://borakorean.com' });
          return;
        }
        this.copyCaption();
        await this.downloadPng();
      } catch (e) {
        if (e && e.name !== 'AbortError') toast('Saved PNG & copied caption!');
      }
    }
  };

  window.BoraCultureSns = BoraCultureSns;

  // --------------------------------------------------------------------------
  // 9. 기존 index.html / core.js / learn.js / tools.js 자동 연결 훅
  // --------------------------------------------------------------------------
  function hookExistingApp() {
    if (typeof BoraBizEngine !== 'undefined' && BoraBizEngine && !BoraBizEngine.bcsHooked) {
      const origSetGrp = BoraBizEngine.setTrackGroupTab ? BoraBizEngine.setTrackGroupTab.bind(BoraBizEngine) : null;
      const origToggleDrawer = BoraBizEngine.toggleTrackDrawer ? BoraBizEngine.toggleTrackDrawer.bind(BoraBizEngine) : null;

      BoraBizEngine.syncTrack = function (track) {
        const grpMap = { cafe: 'real', streetfood: 'real', travel: 'real', shopping: 'real', friends: 'real', basic: 'daily', airport: 'daily', unit2_meal: 'daily', unit3_seongsu: 'daily', drama: 'culture', kpop: 'culture', culture: 'culture', culture2: 'culture' };
        if (origSetGrp && grpMap[track]) origSetGrp(grpMap[track]);
        BoraCultureSns.syncTrack(track);
      };
      BoraBizEngine.syncLang = function (lang) {
        BoraCultureSns.syncLang(lang);
      };
      if (origToggleDrawer) {
        BoraBizEngine.toggleTrackDrawer = function () {
          origToggleDrawer();
          renderCultureHub();
        };
      }
      BoraBizEngine.bcsHooked = true;
    }

    if (typeof window.switchLessonCategory === 'function' && !window.switchLessonCategory.bcsHooked) {
      const origSwitch = window.switchLessonCategory;
      window.switchLessonCategory = function (cat) {
        const res = origSwitch.apply(this, arguments);
        BoraCultureSns.syncTrack(cat);
        return res;
      };
      window.switchLessonCategory.bcsHooked = true;
    }

    if (typeof window.setLanguage === 'function' && !window.setLanguage.bcsHooked) {
      const origLang = window.setLanguage;
      window.setLanguage = function (lang) {
        const res = origLang.apply(this, arguments);
        BoraCultureSns.syncLang(lang);
        return res;
      };
      window.setLanguage.bcsHooked = true;
    }

    if (!window.bcsShareHooked) {
      const origShare = window.openShareCardCurrent;
      window.openShareCardCurrent = function () {
        if (typeof origShare === 'function') {
          try { origShare.apply(this, arguments); } catch (e) {}
        }
        const legacyModal = document.getElementById('share-modal');
        const koEl = document.getElementById('share-ko') || document.getElementById('quiz-korean');
        const romEl = document.getElementById('share-roman') || document.getElementById('quiz-roman');
        const meanEl = document.getElementById('share-meaning');
        const locEl = document.getElementById('share-location');
        const bgEl = document.getElementById('share-bg-img');
        if (legacyModal) legacyModal.classList.add('hidden');
        BoraCultureSns.openStudio({
          ko: (koEl && koEl.textContent) ? koEl.textContent.trim() : state.ko,
          roman: (romEl && romEl.textContent) ? romEl.textContent.trim() : '',
          meaning: (meanEl && meanEl.textContent) ? meanEl.textContent.trim() : '',
          location: (locEl && locEl.textContent) ? locEl.textContent.replace(/^📍\s*/, '').trim() : undefined,
          externalPhotoUrl: (bgEl && bgEl.getAttribute('src')) ? bgEl.getAttribute('src').trim() : undefined
        });
      };
      window.bcsShareHooked = true;
    }

    const legacyModal = document.getElementById('share-modal');
    if (legacyModal && !legacyModal.bcsObserved && typeof MutationObserver !== 'undefined') {
      legacyModal.bcsObserved = true;
      new MutationObserver(function () {
        if (legacyModal.classList.contains('hidden')) return;
        legacyModal.classList.add('hidden');
        // tools.js가 모달 오픈 직후 텍스트/배경을 채우는 경우까지 안전하게 반영
        setTimeout(function () {
          const koEl = document.getElementById('share-ko');
          const romEl = document.getElementById('share-roman');
          const meanEl = document.getElementById('share-meaning');
          const locEl = document.getElementById('share-location');
          const bgEl = document.getElementById('share-bg-img');
          BoraCultureSns.openStudio({
            ko: (koEl && koEl.textContent) ? koEl.textContent.trim() : state.ko,
            roman: (romEl && romEl.textContent) ? romEl.textContent.trim() : '',
            meaning: (meanEl && meanEl.textContent) ? meanEl.textContent.trim() : '',
            location: (locEl && locEl.textContent) ? locEl.textContent.replace(/^📍\s*/, '').trim() : undefined,
            externalPhotoUrl: (bgEl && bgEl.getAttribute('src')) ? bgEl.getAttribute('src').trim() : undefined
          });
        }, 0);
      }).observe(legacyModal, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function boot() {
    injectFontsAndStyles();
    injectModals();

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPwaPrompt = e;
      const btn = document.getElementById('pwa-install-btn');
      if (btn) btn.classList.remove('hidden');
    });

    const mobLangEl = document.getElementById('mob-lang-btn');
    const mobLang = mobLangEl ? mobLangEl.textContent.trim().toLowerCase() : '';
    if (mobLang && UI_COPY[mobLang]) state.lang = mobLang;

    hookExistingApp();
    hideTopSoundEffectButtons();
    renderCultureHub();
    renderStudio();
    syncPhotosJson();

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        BoraCultureSns.closeGuide();
        BoraCultureSns.closeStudio();
        BoraCultureSns.closeOwnerConsole();
        BoraCultureSns.closeDiscoverGallery();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        BoraCultureSns.openOwnerConsole();
      }
    });

    try {
      if (new URLSearchParams(window.location.search).get('admin') === '1') {
        BoraCultureSns.openOwnerConsole();
      }
    } catch (e) {}

    setTimeout(function () {
      const probe = document.querySelector('.text-bora-600');
      if (probe && window.getComputedStyle(probe).color !== 'rgb(124, 58, 237)' && typeof window.__loadTailwindFallback === 'function') {
        window.__loadTailwindFallback();
      }
    }, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 50); });
  } else {
    setTimeout(boot, 50);
  }
  window.addEventListener('load', function () {
    hookExistingApp();
    hideTopSoundEffectButtons();
    renderCultureHub();
  });
})();
