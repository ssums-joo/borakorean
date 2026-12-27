/**
 * ============================================================================
 * BoraKorean — 5대 한국 문화 가이드 4개 국어 완성 모듈 (js/culture-guides-i18n.js)
 * ============================================================================
 * - 대상 가이드: Etiquette(예절) · 4 Seasons(사계절) · K-Food(한식) · Hangul(한글) · Heritage(유산)
 * - 지원 언어: EN(영어) · ES(스페인어) · VI(베트남어) · ID(인도네시아어)
 * - 추가 기능: 각 문화 항목의 핵심 한국어 키워드 원클릭 발음 듣기(🔊) 연동
 * - 적용 방법: index.html의 </body> 바로 위에
 *              <script src="./js/culture-guides-i18n.js?v=1.0"></script> 1줄 추가
 * ============================================================================
 */
(function initBoraCultureGuidesI18n() {
  'use strict';

  if (window.__BORA_CULTURE_GUIDES_I18N_LOADED__) return;
  window.__BORA_CULTURE_GUIDES_I18N_LOADED__ = true;

  var GUIDE_KEYS = ['etiquette', 'seasons', 'kfood', 'hangul', 'aboutKorea'];

  // 모달 상단 5개 탭 라벨 (4개 국어)
  var TAB_LABELS = {
    en: {
      etiquette: '🏮 Etiquette',
      seasons: '🌸 4 Seasons',
      kfood: '🍚 K-Food',
      hangul: '🔤 Hangul',
      aboutKorea: '🇰🇷 Heritage',
      heritageBtn: '🇰🇷 Heritage',
      listenAria: 'Listen in Korean'
    },
    es: {
      etiquette: '🏮 Etiqueta',
      seasons: '🌸 4 Estaciones',
      kfood: '🍚 Comida K',
      hangul: '🔤 Hangul',
      aboutKorea: '🇰🇷 Herencia',
      heritageBtn: '🇰🇷 Herencia',
      listenAria: 'Escuchar en coreano'
    },
    vi: {
      etiquette: '🏮 Phép lịch sự',
      seasons: '🌸 4 Mùa',
      kfood: '🍚 Ẩm thực',
      hangul: '🔤 Hangul',
      aboutKorea: '🇰🇷 Di sản',
      heritageBtn: '🇰🇷 Di sản',
      listenAria: 'Nghe phát âm tiếng Hàn'
    },
    id: {
      etiquette: '🏮 Etika',
      seasons: '🌸 4 Musim',
      kfood: '🍚 Kuliner',
      hangul: '🔤 Hangul',
      aboutKorea: '🇰🇷 Warisan',
      heritageBtn: '🇰🇷 Warisan',
      listenAria: 'Dengar dalam bahasa Korea'
    }
  };

  // 5대 한국 문화 가이드 4개 국어 완역 데이터
  var GUIDES_I18N = {
    etiquette: {
      en: {
        badge: 'Warm Respect · 한국 예절',
        title: 'Korean Etiquette Made Simple',
        sub: 'Small gestures that immediately warm Korean hearts',
        items: [
          {
            icon: '🙇',
            title: 'A Gentle Bow (인사)',
            desc: 'A slight nod of the head paired with "안녕하세요" shows instant warmth, humility, and respect.',
            ko: '안녕하세요'
          },
          {
            icon: '👐',
            title: 'Two Hands Matter (두 손)',
            desc: 'When giving or receiving a card, gift, or drink with elders, use both hands—or lightly support your right wrist with your left hand.',
            ko: '감사합니다'
          },
          {
            icon: '👟',
            title: 'Shoes Off Indoors (신발 벗기)',
            desc: 'Korean homes, Hanok stays, and traditional floor-seating restaurants keep floors spotless. Always step out of your shoes at the entrance.',
            ko: '실례합니다'
          },
          {
            icon: '🥢',
            title: 'Dining Table Harmony (식사 예절)',
            desc: 'Wait for the eldest person to take the first bite, say "잘 먹겠습니다" before eating, and never stick chopsticks upright into rice.',
            ko: '잘 먹겠습니다'
          }
        ]
      },
      es: {
        badge: 'Respeto Cálido · 한국 예절',
        title: 'Etiqueta Coreana Fácil de Recordar',
        sub: 'Pequeños gestos que conquistan de inmediato el corazón en Corea',
        items: [
          {
            icon: '🙇',
            title: 'Una Leve Reverencia (인사)',
            desc: 'Inclinar suavemente la cabeza mientras dices "안녕하세요" transmite cercanía, educación y respeto al instante.',
            ko: '안녕하세요'
          },
          {
            icon: '👐',
            title: 'Usar Ambas Manos (두 손)',
            desc: 'Al dar o recibir una tarjeta, un regalo o una bebida de personas mayores, usa las dos manos o sostén tu muñeca derecha con la izquierda.',
            ko: '감사합니다'
          },
          {
            icon: '👟',
            title: 'Descalzarse al Entrar (신발 벗기)',
            desc: 'Los hogares coreanos, casas Hanok y restaurantes tradicionales mantienen el suelo impecable. Quítate siempre los zapatos en la entrada.',
            ko: '실례합니다'
          },
          {
            icon: '🥢',
            title: 'Armonía en la Mesa (식사 예절)',
            desc: 'Espera a que la persona mayor dé el primer bocado, di "잘 먹겠습니다" antes de comer y nunca claves los palillos verticalmente en el arroz.',
            ko: '잘 먹겠습니다'
          }
        ]
      },
      vi: {
        badge: 'Sự Tôn Trọng Ấm Áp · 한국 예절',
        title: 'Phép Lịch Sự Hàn Quốc Dễ Nhớ',
        sub: 'Những cử chỉ nhỏ giúp bạn ghi điểm ngay với người Hàn',
        items: [
          {
            icon: '🙇',
            title: 'Cúi Đầu Nhẹ Nhàng (인사)',
            desc: 'Một cái cúi đầu nhẹ kết hợp với lời chào "안녕하세요" luôn thể hiện sự ấm áp, khiêm tốn và lịch sự.',
            ko: '안녕하세요'
          },
          {
            icon: '👐',
            title: 'Trao Nhận Bằng Hai Tay (두 손)',
            desc: 'Khi đưa hoặc nhận thẻ, quà hay đồ uống với người lớn tuổi, hãy dùng cả hai tay hoặc lấy tay trái đỡ nhẹ cổ tay phải.',
            ko: '감사합니다'
          },
          {
            icon: '👟',
            title: 'Cởi Giày Khi Vào Nhà (신발 벗기)',
            desc: 'Nhà riêng, nhà cổ Hanok và các quán ăn ngồi bệt luôn giữ sàn sạch bóng. Hãy tháo giày ngay ở bậc cửa ra vào.',
            ko: '실례합니다'
          },
          {
            icon: '🥢',
            title: 'Văn Hóa Trên Bàn Ăn (식사 예절)',
            desc: 'Chờ người lớn tuổi cầm đũa trước, nói "잘 먹겠습니다" trước khi ăn và tuyệt đối không cắm thẳng đũa vào bát cơm.',
            ko: '잘 먹겠습니다'
          }
        ]
      },
      id: {
        badge: 'Sopan Santun Hangat · 한국 예절',
        title: 'Etika Korea yang Mudah Dipahami',
        sub: 'Sikap sederhana yang langsung menghangatkan hati orang Korea',
        items: [
          {
            icon: '🙇',
            title: 'Membungkuk Ringan (인사)',
            desc: 'Anggukan kepala ringan sambil mengucapkan "안녕하세요" langsung menunjukkan keramahan dan rasa hormat.',
            ko: '안녕하세요'
          },
          {
            icon: '👐',
            title: 'Gunakan Dua Tangan (두 손)',
            desc: 'Saat memberi atau menerima kartu, hadiah, atau minuman dari orang yang lebih tua, gunakan dua tangan atau topang pergelangan tangan kanan dengan tangan kiri.',
            ko: '감사합니다'
          },
          {
            icon: '👟',
            title: 'Lepas Sepatu di Dalam (신발 벗기)',
            desc: 'Rumah warga Korea, penginapan Hanok, dan restoran lesehan selalu menjaga lantai tetap bersih. Selalu lepas sepatu di area pintu masuk.',
            ko: '실례합니다'
          },
          {
            icon: '🥢',
            title: 'Harmoni di Meja Makan (식사 예절)',
            desc: 'Tunggu orang yang paling tua mulai makan terlebih dahulu, ucapkan "잘 먹겠습니다", dan jangan pernah menancapkan sumpit tegak lurus di atas nasi.',
            ko: '잘 먹겠습니다'
          }
        ]
      }
    },

    seasons: {
      en: {
        badge: "Nature's Palette · 한국의 사계절",
        title: 'Four Distinct Seasons of Korea',
        sub: 'Every season turns Korea into a brand-new painting',
        items: [
          {
            icon: '🌸',
            title: 'Spring · 봄 (Mar–May)',
            desc: 'Pink cherry blossoms blanket Yeouido, Jinhae, and Gyeongju under crisp sunshine and gentle breezes.',
            ko: '벚꽃이 예뻐요'
          },
          {
            icon: '🌊',
            title: 'Summer · 여름 (Jun–Aug)',
            desc: 'Emerald Jeju waters, lively Busan beaches, Han River night picnics, and sweet shaved-ice Bingsu.',
            ko: '바다에 가요'
          },
          {
            icon: '🍁',
            title: 'Autumn · 가을 (Sep–Nov)',
            desc: 'High cobalt skies and crimson maple leaves glowing over Namsan, Bukhansan, and Seoraksan.',
            ko: '단풍이 아름다워요'
          },
          {
            icon: '❄️',
            title: 'Winter · 겨울 (Dec–Feb)',
            desc: 'Snow-dusted palace roofs, warm street hotteok pancakes, and cozy Hanok teahouses with Ondol floor heating.',
            ko: '눈이 와요'
          }
        ]
      },
      es: {
        badge: 'Paleta de la Naturaleza · 한국의 사계절',
        title: 'Las Cuatro Estaciones de Corea',
        sub: 'Cada estación transforma el país en una pintura diferente',
        items: [
          {
            icon: '🌸',
            title: 'Primavera · 봄 (Mar–May)',
            desc: 'Los cerezos en flor cubren de rosa Yeouido, Jinhae y Gyeongju bajo una brisa suave y luminosa.',
            ko: '벚꽃이 예뻐요'
          },
          {
            icon: '🌊',
            title: 'Verano · 여름 (Jun–Ago)',
            desc: 'Aguas turquesas en Jeju, playas vibrantes en Busán, picnics junto al río Han y refrescante Bingsu.',
            ko: '바다에 가요'
          },
          {
            icon: '🍁',
            title: 'Otoño · 가을 (Sep–Nov)',
            desc: 'Cielos azules despejados y hojas de arce rojas brillando sobre Namsan, Bukhansan y Seoraksan.',
            ko: '단풍이 아름다워요'
          },
          {
            icon: '❄️',
            title: 'Invierno · 겨울 (Dic–Feb)',
            desc: 'Tejados palaciegos cubiertos de nieve, hotteok callejero recién hecho y acogedoras casas de té Hanok.',
            ko: '눈이 와요'
          }
        ]
      },
      vi: {
        badge: 'Sắc Màu Thiên Nhiên · 한국의 사계절',
        title: 'Bốn Mùa Rõ Rệt Của Hàn Quốc',
        sub: 'Mỗi mùa mang đến một bức tranh hoàn toàn mới',
        items: [
          {
            icon: '🌸',
            title: 'Mùa Xuân · 봄 (Tháng 3–5)',
            desc: 'Hoa anh đào phủ hồng khắp Yeouido, Jinhae và Gyeongju dưới nắng xuân dịu nhẹ.',
            ko: '벚꽃이 예뻐요'
          },
          {
            icon: '🌊',
            title: 'Mùa Hè · 여름 (Tháng 6–8)',
            desc: 'Biển xanh ngọc đảo Jeju, bãi biển Busan sôi động, picnic đêm bên sông Hàn và đá bào Bingsu mát lạnh.',
            ko: '바다에 가요'
          },
          {
            icon: '🍁',
            title: 'Mùa Thu · 가을 (Tháng 9–11)',
            desc: 'Bầu trời xanh cao vút và rừng lá phong đỏ rực phủ khắp núi Namsan, Bukhansan và Seoraksan.',
            ko: '단풍이 아름다워요'
          },
          {
            icon: '❄️',
            title: 'Mùa Đông · 겨울 (Tháng 12–2)',
            desc: 'Mái cung điện phủ tuyết trắng, bánh rán nóng hotteok ven đường và quán trà Hanok ấm áp.',
            ko: '눈이 와요'
          }
        ]
      },
      id: {
        badge: 'Palet Alam · 한국의 사계절',
        title: 'Empat Musim Memukau di Korea',
        sub: 'Setiap musim mengubah Korea menjadi lukisan baru yang indah',
        items: [
          {
            icon: '🌸',
            title: 'Musim Semi · 봄 (Mar–Mei)',
            desc: 'Bunga sakura merah muda menghiasi Yeouido, Jinhae, dan Gyeongju di bawah sinar matahari yang lembut.',
            ko: '벚꽃이 예뻐요'
          },
          {
            icon: '🌊',
            title: 'Musim Panas · 여름 (Jun–Agu)',
            desc: 'Laut zamrud Jeju, pantai Busan yang meriah, piknik malam di Sungai Han, dan es serut Bingsu yang segar.',
            ko: '바다에 가요'
          },
          {
            icon: '🍁',
            title: 'Musim Gugur · 가을 (Sep–Nov)',
            desc: 'Langit biru cerah dan dedaunan maple merah menyala di Namsan, Bukhansan, serta Seoraksan.',
            ko: '단풍이 아름다워요'
          },
          {
            icon: '❄️',
            title: 'Musim Dingin · 겨울 (Des–Feb)',
            desc: 'Atap istana berselimut salju, panekuk manis hotteok hangat, dan rumah teh Hanok yang nyaman.',
            ko: '눈이 와요'
          }
        ]
      }
    },

    kfood: {
      en: {
        badge: 'Taste of Korea · 한식 이야기',
        title: 'Traditional Korean Food & Jeong',
        sub: 'Balanced five colors, natural fermentation, and shared tables',
        items: [
          {
            icon: '🥬',
            title: 'Kimchi & Kimjang (김치와 김장)',
            desc: 'Inscribed as UNESCO Intangible Cultural Heritage, Kimjang is the autumn tradition where families and neighbors gather to make and share winter kimchi.',
            ko: '김치'
          },
          {
            icon: '🍚',
            title: 'Bibimbap & Five Colors (비빔밥)',
            desc: 'Warm rice topped with five colorful seasoned vegetables and gochujang—symbolizing harmony between nature and the human body.',
            ko: '비빔밥'
          },
          {
            icon: '🍲',
            title: 'Banchan & Shared Tables (반찬)',
            desc: "While rice and soup are served individually, generous side dishes sit in the center—reflecting Korea's communal warmth and hospitality.",
            ko: '반찬'
          },
          {
            icon: '🍵',
            title: 'Traditional Tea & Han-gwa (전통차)',
            desc: 'Roasted barley tea, sweet cinnamon Sujeonggwa, and honey-glazed Yakgwa pastries invite a calm, unhurried afternoon.',
            ko: '전통차'
          }
        ]
      },
      es: {
        badge: 'Sabor de Corea · 한식 이야기',
        title: 'Gastronomía Coreana y Calidez',
        sub: 'Cinco colores equilibrados, fermentación natural y mesas compartidas',
        items: [
          {
            icon: '🥬',
            title: 'Kimchi y Kimjang (김치와 김장)',
            desc: 'Patrimonio Cultural Inmaterial de la UNESCO: cada otoño, familias y vecinos se reúnen para preparar y compartir kimchi para el invierno.',
            ko: '김치'
          },
          {
            icon: '🍚',
            title: 'Bibimbap y Cinco Colores (비빔밥)',
            desc: 'Arroz tibio con vegetales sazonados de cinco colores y salsa gochujang, símbolo de equilibrio entre la naturaleza y la salud.',
            ko: '비빔밥'
          },
          {
            icon: '🍲',
            title: 'Banchan y Mesa Compartida (반찬)',
            desc: 'El arroz y la sopa son individuales, pero las guarniciones (banchan) se comparten al centro como muestra de generosidad y unión.',
            ko: '반찬'
          },
          {
            icon: '🍵',
            title: 'Té Tradicional y Han-gwa (전통차)',
            desc: 'El té de cebada tostada, el ponche dulce de canela Sujeonggwa y los dulces de miel Yakgwa invitan a una tarde serena.',
            ko: '전통차'
          }
        ]
      },
      vi: {
        badge: 'Tinh Hoa Ẩm Thực · 한식 이야기',
        title: 'Ẩm Thực Truyền Thống & Tình Cảm Hàn Quốc',
        sub: 'Hài hòa ngũ sắc, lên men tự nhiên và mâm cơm sum vầy',
        items: [
          {
            icon: '🥬',
            title: 'Kimchi & Văn Hóa Kimjang (김치와 김장)',
            desc: 'Di sản Văn hóa Phi vật thể UNESCO: mỗi mùa thu, gia đình và hàng xóm lại quây quần muối và chia sẻ kimchi cho mùa đông.',
            ko: '김치'
          },
          {
            icon: '🍚',
            title: 'Cơm Trộn Bibimbap Ngũ Sắc (비빔밥)',
            desc: 'Cơm nóng hòa quyện cùng rau củ năm màu sắc và tương ớt gochujang, tượng trưng cho sự cân bằng giữa thiên nhiên và sức khỏe.',
            ko: '비빔밥'
          },
          {
            icon: '🍲',
            title: 'Món Ăn Kèm Banchan (반찬)',
            desc: 'Cơm và canh dùng riêng nhưng các đĩa banchan đặt giữa bàn để cùng thưởng thức, thể hiện tinh thần gắn kết và hiếu khách.',
            ko: '반찬'
          },
          {
            icon: '🍵',
            title: 'Trà Truyền Thống & Bánh Han-gwa (전통차)',
            desc: 'Trà lúa mạch rang, nước quế ngọt Sujeonggwa và bánh mật ong Yakgwa mang lại buổi chiều thư thái đậm chất Hàn.',
            ko: '전통차'
          }
        ]
      },
      id: {
        badge: 'Cita Rasa Korea · 한식 이야기',
        title: 'Kuliner Tradisional Korea & Jeong',
        sub: 'Keseimbangan lima warna, fermentasi alami, dan meja makan bersama',
        items: [
          {
            icon: '🥬',
            title: 'Kimchi & Tradisi Kimjang (김치와 김장)',
            desc: 'Warisan Budaya Takbenda UNESCO: tradisi musim gugur saat keluarga dan tetangga berkumpul membuat serta berbagi kimchi untuk musim dingin.',
            ko: '김치'
          },
          {
            icon: '🍚',
            title: 'Bibimbap & Lima Warna (비빔밥)',
            desc: 'Nasi hangat dengan lima warna sayuran berbumbu dan saus gochujang yang melambangkan harmoni alam dan kesehatan tubuh.',
            ko: '비빔밥'
          },
          {
            icon: '🍲',
            title: 'Banchan & Kebersamaan (반찬)',
            desc: 'Nasi dan sup disajikan per orang, sedangkan aneka lauk pendamping (banchan) diletakkan di tengah sebagai wujud keramahan bersama.',
            ko: '반찬'
          },
          {
            icon: '🍵',
            title: 'Teh Tradisional & Han-gwa (전통차)',
            desc: 'Teh jelai panggang, minuman kayu manis Sujeonggwa, dan kue madu Yakgwa menghadirkan sore yang tenang di kedai teh Hanok.',
            ko: '전통차'
          }
        ]
      }
    },

    hangul: {
      en: {
        badge: 'World Heritage · 한글 이야기 (1443)',
        title: 'Hangul: Designed with Compassion',
        sub: 'Created by King Sejong so everyone could read and write',
        items: [
          {
            icon: '👑',
            title: 'Hunminjeongeum (훈민정음)',
            desc: 'Created in 1443 by King Sejong the Great so ordinary citizens—not only elite scholars—could easily express their thoughts.',
            ko: '훈민정음'
          },
          {
            icon: '👄',
            title: 'Consonants Mirror Speech Organs',
            desc: 'Basic consonants imitate mouth shapes: ㄱ mirrors the back of the tongue, ㅁ mirrors closed lips, and ㅇ reflects an open throat.',
            ko: '가나다'
          },
          {
            icon: '🌌',
            title: 'Sky, Earth & Human (천지인)',
            desc: 'Every vowel combines three cosmic symbols: a dot (•) for Sky, a horizontal line (ㅡ) for Earth, and a vertical line (ㅣ) for Human.',
            ko: '아야어여'
          },
          {
            icon: '🧩',
            title: 'Syllable Blocks (모아쓰기)',
            desc: 'Instead of stretching letters in a flat line, Hangul stacks them into crisp geometric blocks like 한 (ㅎ+ㅏ+ㄴ) and 글 (ㄱ+ㅡ+ㄹ).',
            ko: '한글'
          }
        ]
      },
      es: {
        badge: 'Patrimonio Mundial · 한글 이야기 (1443)',
        title: 'Hangul: Creado con Compasión',
        sub: 'Diseñado por el Rey Sejong para que todos pudieran leer y escribir',
        items: [
          {
            icon: '👑',
            title: 'Hunminjeongeum (훈민정음)',
            desc: 'Creado en 1443 por el Rey Sejong el Grande para que el pueblo común —y no solo los eruditos— pudiera expresar sus ideas fácilmente.',
            ko: '훈민정음'
          },
          {
            icon: '👄',
            title: 'Consonantes según la Boca',
            desc: 'Las consonantes imitan los órganos del habla: ㄱ refleja la parte posterior de la lengua, ㅁ los labios y ㅇ la garganta abierta.',
            ko: '가나다'
          },
          {
            icon: '🌌',
            title: 'Cielo, Tierra y Humano (천지인)',
            desc: 'Todas las vocales combinan tres elementos cósmicos: un punto (Cielo), una línea horizontal ㅡ (Tierra) y una línea vertical ㅣ (Humano).',
            ko: '아야어여'
          },
          {
            icon: '🧩',
            title: 'Bloques Silábicos (모아쓰기)',
            desc: 'En lugar de escribirse en fila larga, las letras se agrupan en bloques armónicos como 한 (ㅎ+ㅏ+ㄴ) y 글 (ㄱ+ㅡ+ㄹ).',
            ko: '한글'
          }
        ]
      },
      vi: {
        badge: 'Di Sản Ký Ức Thế Giới · 한글 이야기 (1443)',
        title: 'Hangul: Bảng Chữ Cái Của Lòng Nhân Ái',
        sub: 'Vua Sejong sáng tạo năm 1443 để mọi người dân đều biết đọc viết',
        items: [
          {
            icon: '👑',
            title: 'Huấn Dân Chính Âm (훈민정음)',
            desc: 'Ra đời năm 1443 nhờ Vua Sejong Đại đế để người dân bình thường — không chỉ giới học giả — đều có thể dễ dàng ghi lại suy nghĩ của mình.',
            ko: '훈민정음'
          },
          {
            icon: '👄',
            title: 'Phụ Âm Mô Phỏng Cơ Quan Phát Âm',
            desc: 'Các phụ âm cơ bản mô phỏng hình dáng miệng: ㄱ theo gốc lưỡi, ㅁ giống khuôn môi, còn ㅇ mô phỏng cổ họng mở tròn.',
            ko: '가나다'
          },
          {
            icon: '🌌',
            title: 'Thiên · Địa · Nhân (천지인)',
            desc: 'Mọi nguyên âm đều kết hợp từ 3 yếu tố vũ trụ: dấu chấm (Trời), nét ngang ㅡ (Đất) và nét dọc ㅣ (Con người).',
            ko: '아야어여'
          },
          {
            icon: '🧩',
            title: 'Ghép Khối Âm Tiết (모아쓰기)',
            desc: 'Các chữ cái được ghép gọn gàng thành từng khối vuông cân đối như 한 (ㅎ+ㅏ+ㄴ) và 글 (ㄱ+ㅡ+ㄹ), rất dễ đọc nhanh.',
            ko: '한글'
          }
        ]
      },
      id: {
        badge: 'Warisan Memori Dunia · 한글 이야기 (1443)',
        title: 'Hangul: Alfabet Penuh Kasih Sayang',
        sub: 'Diciptakan Raja Sejong agar semua rakyat dapat membaca dan menulis',
        items: [
          {
            icon: '👑',
            title: 'Hunminjeongeum (훈민정음)',
            desc: 'Diciptakan tahun 1443 oleh Raja Sejong Agung agar rakyat biasa—bukan hanya kaum bangsawan—dapat dengan mudah menulis dan belajar.',
            ko: '훈민정음'
          },
          {
            icon: '👄',
            title: 'Konsonan Meniru Organ Bicara',
            desc: 'Konsonan dasar meniru bentuk mulut saat berbicara: ㄱ mengikuti pangkal lidah, ㅁ menyerupai bibir, dan ㅇ menggambarkan tenggorokan.',
            ko: '가나다'
          },
          {
            icon: '🌌',
            title: 'Langit, Bumi & Manusia (천지인)',
            desc: 'Setiap vokal dibentuk dari tiga unsur alam semesta: titik (Langit), garis mendatar ㅡ (Bumi), dan garis tegak ㅣ (Manusia).',
            ko: '아야어여'
          },
          {
            icon: '🧩',
            title: 'Blok Suku Kata (모아쓰기)',
            desc: 'Huruf-huruf Hangul disusun rapi menjadi blok geometris yang mudah dibaca, seperti 한 (ㅎ+ㅏ+ㄴ) dan 글 (ㄱ+ㅡ+ㄹ).',
            ko: '한글'
          }
        ]
      }
    },

    aboutKorea: {
      en: {
        badge: 'Soul of Korea · 대한민국',
        title: 'Why the World Falls in Love with Korea',
        sub: "Where 5,000 years of heritage meets tomorrow's creativity",
        items: [
          {
            icon: '🏯',
            title: 'Harmony of Old & New (전통과 현대)',
            desc: 'Walk five minutes from a 600-year-old Joseon palace and discover cutting-edge architecture, art cafes, and vibrant street culture.',
            ko: '경복궁'
          },
          {
            icon: '💜',
            title: 'Jeong (정) & Heung (흥)',
            desc: 'Two beloved Korean spirits: "Jeong" is deep human warmth and care; "Heung" is joyful, infectious energy shared in music and festivals.',
            ko: '정'
          },
          {
            icon: '🏛️',
            title: 'Living UNESCO Heritage (유네스코 유산)',
            desc: 'From Gyeongju’s millennium temples and Jeonju Hanok Village to Jeju’s volcanic island, history breathes in everyday Korean life.',
            ko: '한옥'
          },
          {
            icon: '🌏',
            title: 'Open to the World (세계와 함께)',
            desc: 'From Hangul and traditional arts to K-Pop and K-Drama, Korean culture welcomes global friends with warmth and creativity.',
            ko: '대한민국'
          }
        ]
      },
      es: {
        badge: 'Alma de Corea · 대한민국',
        title: 'Por Qué el Mundo se Enamora de Corea',
        sub: 'Donde 5.000 años de historia se unen con la creatividad moderna',
        items: [
          {
            icon: '🏯',
            title: 'Armonía entre Pasado y Presente (전통과 현대)',
            desc: 'A solo cinco minutos de un palacio Joseon de 600 años encontrarás arquitectura futurista, cafés de diseño y arte callejero vibrante.',
            ko: '경복궁'
          },
          {
            icon: '💜',
            title: 'Jeong (정) y Heung (흥)',
            desc: 'Dos espíritus coreanos únicos: "Jeong" es el cariño profundo entre personas; "Heung" es la alegría contagiosa que vibra en la música y festivales.',
            ko: '정'
          },
          {
            icon: '🏛️',
            title: 'Patrimonio Vivo de la UNESCO (유네스코 유산)',
            desc: 'Desde los templos milenarios de Gyeongju y el pueblo Hanok de Jeonju hasta la isla volcánica de Jeju, la historia vive en cada rincón.',
            ko: '한옥'
          },
          {
            icon: '🌏',
            title: 'Abierta al Mundo (세계와 함께)',
            desc: 'Desde el Hangul y el arte tradicional hasta el K-Pop y los K-Dramas, Corea recibe al mundo con calidez e inspiración.',
            ko: '대한민국'
          }
        ]
      },
      vi: {
        badge: 'Tâm Hồn Hàn Quốc · 대한민국',
        title: 'Vì Sao Thế Giới Yêu Mến Hàn Quốc',
        sub: 'Nơi 5.000 năm di sản hòa quyện cùng sức sáng tạo tương lai',
        items: [
          {
            icon: '🏯',
            title: 'Giao Hòa Xưa & Nay (전통과 현대)',
            desc: 'Chỉ cách cung điện 600 năm tuổi vài phút đi bộ là những quán cafe thiết kế hiện đại, kiến trúc tinh tế và nghệ thuật đường phố.',
            ko: '경복궁'
          },
          {
            icon: '💜',
            title: 'Tình "Jeong" (정) & Khí Chất "Heung" (흥)',
            desc: '"Jeong" là tình cảm gắn bó ấm áp giữa người với người; "Heung" là niềm vui rộn ràng lan tỏa trong âm nhạc và lễ hội.',
            ko: '정'
          },
          {
            icon: '🏛️',
            title: 'Di Sản UNESCO Sống Động (유네스코 유산)',
            desc: 'Từ cố đô ngàn năm Gyeongju, làng cổ Hanok Jeonju đến đảo ngọc Jeju, lịch sử luôn hiện hữu trong đời sống thường ngày.',
            ko: '한옥'
          },
          {
            icon: '🌏',
            title: 'Kết Nối Cùng Thế Giới (세계와 함께)',
            desc: 'Từ chữ Hangul, nghệ thuật truyền thống đến K-Pop và K-Drama, văn hóa Hàn Quốc luôn chào đón bạn bè năm châu bằng sự nồng hậu.',
            ko: '대한민국'
          }
        ]
      },
      id: {
        badge: 'Jiwa Korea · 대한민국',
        title: 'Mengapa Dunia Jatuh Cinta pada Korea',
        sub: 'Perpaduan 5.000 tahun warisan sejarah dan kreativitas masa depan',
        items: [
          {
            icon: '🏯',
            title: 'Harmoni Tradisi & Modern (전통과 현대)',
            desc: 'Berjalan lima menit dari istana Joseon berusia 600 tahun, Anda langsung menemukan kafe desain modern dan seni jalanan yang hidup.',
            ko: '경복궁'
          },
          {
            icon: '💜',
            title: 'Semangat Jeong (정) & Heung (흥)',
            desc: '"Jeong" adalah kehangatan dan kepedulian tulus antarmanusia; "Heung" adalah energi ceria yang menular dalam musik dan festival.',
            ko: '정'
          },
          {
            icon: '🏛️',
            title: 'Warisan Hidup UNESCO (유네스코 유산)',
            desc: 'Dari kuil seribu tahun Gyeongju, Desa Hanok Jeonju, hingga pulau vulkanik Jeju, sejarah bernapas dalam kehidupan sehari-hari.',
            ko: '한옥'
          },
          {
            icon: '🌏',
            title: 'Terbuka untuk Dunia (세계와 함께)',
            desc: 'Dari Hangul dan seni tradisional hingga K-Pop dan K-Drama, budaya Korea menyambut sahabat global dengan penuh kehangatan.',
            ko: '대한민국'
          }
        ]
      }
    }
  };

  var activeLang = 'en';
  var activeGuideKey = 'etiquette';

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function detectLang() {
    var docLang = (document.documentElement.lang || '').trim().toLowerCase();
    if (TAB_LABELS[docLang]) return docLang;
    var mobBtn = document.getElementById('mob-lang-btn');
    if (mobBtn) {
      var code = (mobBtn.textContent || '').trim().toLowerCase();
      if (TAB_LABELS[code]) return code;
    }
    return TAB_LABELS[activeLang] ? activeLang : 'en';
  }

  function speakGuideKorean(text) {
    if (!text) return;
    if (typeof speakText === 'function') {
      speakText(text, 0.92);
      return;
    }
    if (typeof window.speakText === 'function') {
      window.speakText(text, 0.92);
      return;
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  window.__boraSpeakGuideKo = function (el) {
    if (!el) return;
    speakGuideKorean(el.getAttribute('data-ko') || '');
  };

  function updateHeritageButtons(lang) {
    var labels = TAB_LABELS[lang] || TAB_LABELS.en;
    document.querySelectorAll('button[onclick*="openGuide(\'aboutKorea\')"]').forEach(function (btn) {
      if (btn.id !== 'bcs-tab-aboutKorea') {
        btn.textContent = labels.heritageBtn;
      }
    });
  }

  function renderLocalizedGuide(tabKey, langOverride) {
    var key = GUIDES_I18N[tabKey] ? tabKey : 'etiquette';
    var lang = TAB_LABELS[langOverride] ? langOverride : detectLang();
    activeLang = lang;
    activeGuideKey = key;

    var guideByLang = GUIDES_I18N[key];
    var data = guideByLang[lang] || guideByLang.en;
    var tabs = TAB_LABELS[lang] || TAB_LABELS.en;

    var badgeEl = document.getElementById('bcs-cg-badge');
    var titleEl = document.getElementById('bcs-cg-title');
    var subEl = document.getElementById('bcs-cg-sub');
    var bodyEl = document.getElementById('bcs-cg-body');
    var modalEl = document.getElementById('bcs-guide-modal');

    if (badgeEl) badgeEl.textContent = data.badge;
    if (titleEl) titleEl.textContent = data.title;
    if (subEl) subEl.textContent = data.sub;

    GUIDE_KEYS.forEach(function (k) {
      var btn = document.getElementById('bcs-tab-' + k);
      if (!btn) return;
      btn.textContent = tabs[k];
      btn.className = k === key
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 bg-bora-600 text-white shadow-sm transition-all'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 bg-slate-100 text-slate-600 hover:bg-bora-50 transition-all';
    });

    if (bodyEl) {
      bodyEl.innerHTML = data.items.map(function (it) {
        var koPill = it.ko
          ? '<button type="button" data-ko="' + escHtml(it.ko) + '" onclick="window.__boraSpeakGuideKo(this)" aria-label="' + escHtml(tabs.listenAria) + '" class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-bora-100 border border-bora-200 text-bora-700 text-[11px] font-extrabold shadow-xs transition-colors">' +
              '<i class="fa-solid fa-volume-high text-[10px]"></i><span>' + escHtml(it.ko) + '</span>' +
            '</button>'
          : '';
        return (
          '<div class="bg-bora-50/75 border border-bora-100 rounded-2xl p-3.5 flex items-start gap-3">' +
            '<span class="text-xl leading-none mt-0.5 shrink-0">' + escHtml(it.icon) + '</span>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="font-black text-slate-900 text-[13px] leading-snug">' + escHtml(it.title) + '</p>' +
              '<p class="text-[11.5px] text-slate-600 leading-relaxed mt-1">' + escHtml(it.desc) + '</p>' +
              koPill +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    if (modalEl) modalEl.classList.remove('hidden');

    if (window.BoraAnalytics && typeof window.BoraAnalytics.track === 'function') {
      window.BoraAnalytics.track('culture_guide_open', { guide: key, lang: lang });
    }
  }

  function getHubObject() {
    if (typeof BoraCultureSns !== 'undefined' && BoraCultureSns) return BoraCultureSns;
    if (window.BoraCultureSns) return window.BoraCultureSns;
    return null;
  }

  function attachPatch() {
    var hub = getHubObject();
    if (!hub || hub.__guidesI18nPatched) return;

    hub.__guidesI18nPatched = true;
    activeLang = detectLang();

    // openGuide 메서드를 4개 국어 완역 버전으로 교체
    hub.openGuide = function (tabKey) {
      renderLocalizedGuide(tabKey || 'etiquette');
    };

    // 언어 전환 시 모달이 열려 있으면 즉시 새 언어로 재렌더링 + Heritage 버튼 번역
    var origSyncLang = typeof hub.syncLang === 'function' ? hub.syncLang.bind(hub) : null;
    hub.syncLang = function (lang) {
      if (origSyncLang) origSyncLang(lang);
      if (TAB_LABELS[lang]) {
        activeLang = lang;
        updateHeritageButtons(lang);
        var modalEl = document.getElementById('bcs-guide-modal');
        if (modalEl && !modalEl.classList.contains('hidden')) {
          renderLocalizedGuide(activeGuideKey, lang);
        }
      }
    };

    updateHeritageButtons(activeLang);
  }

  window.BoraCultureGuidesI18n = {
    version: '1.0.0',
    render: renderLocalizedGuide,
    refresh: attachPatch
  };

  attachPatch();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      attachPatch();
      updateHeritageButtons(detectLang());
    });
  }
  window.addEventListener('load', function () {
    attachPatch();
    updateHeritageButtons(detectLang());
  });
})();
