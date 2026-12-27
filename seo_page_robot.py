#!/usr/bin/env python3
"""
===============================================================================
BoraKorean — 구글 검색(SEO) 정적 페이지 자동 생성 로봇 (seo_page_robot.py)
===============================================================================
외부 패키지 설치 불필요 (Python 3.10+ 표준 라이브러리 100% 사용).

주요 기능:
  1. data/lessons.json(구글 시트 동기화 데이터)을 자동 스캔 (배열/객체/카테고리 구조 모두 호환)
  2. audio/hd_manifest.json과 자동 연동해 각 SEO 페이지에 실제 HD AI 성우 MP3 플레이어 삽입
     (미등록 문장은 브라우저 ko-KR 음성으로 자동 폴백)
  3. 4개 국어(EN / ES / VI / ID) 검색 최적화 정적 HTML 페이지 + 허브 페이지 자동 생성
     - 영어: ./phrases/index.html, ./phrases/<slug>/index.html
     - 스페인어: ./es/phrases/index.html, ./es/phrases/<slug>/index.html
     - 베트남어: ./vi/phrases/index.html, ./vi/phrases/<slug>/index.html
     - 인도네시아어: ./id/phrases/index.html, ./id/phrases/<slug>/index.html
  4. 구글 검색 상위 노출 핵심 기술 자동 반영:
     - hreflang (en, es, vi, id, x-default) 다국어 상호 연결
     - JSON-LD 구조화 데이터 (LearningResource + BreadcrumbList + FAQPage)
     - 외부 CDN 차단 없는 초경량 인라인 CSS (Core Web Vitals / PageSpeed 95+ 최적화)
     - 관련 표현 내부 링크(Internal Linking Mesh) & 메인 PWA 딥링크 CTA
  5. sitemap.xml (xhtml:link 다국어 포함) 및 robots.txt 자동 생성

실행 예시:
  python seo_page_robot.py --input ./data --base-url https://borakorean.com --clean
  python seo_page_robot.py --demo --base-url https://borakorean.com
===============================================================================
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import shutil
import sys
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple
from urllib.parse import quote

VERSION = "1.1.0"
SUPPORTED_LANGS = ("en", "es", "vi", "id")

# ---------------------------------------------------------------------------
# 1. 다국어 UI 및 SEO 템플릿 사전 (EN / ES / VI / ID)
# ---------------------------------------------------------------------------

LANG_META: Dict[str, Dict[str, str]] = {
    "en": {
        "name": "English",
        "native": "🇺🇸 English",
        "locale": "en_US",
        "prefix": "",
        "hub_title": "Essential Korean Phrases with Audio & Pronunciation | BoraKorean",
        "hub_desc": "Learn real-life Korean phrases for Seoul cafes, travel, dining, K-Pop, and culture. Free HD AI Korean audio, romanization, and cultural notes.",
        "hub_h1": "Essential Korean Phrases",
        "hub_sub": "Tap any phrase to hear real Korean pronunciation, learn cultural tips, and practice interactively for free.",
        "page_title": 'How to say "{meaning}" in Korean — {ko} | BoraKorean',
        "page_desc": 'Learn how to say "{meaning}" in Korean: {ko} ({roman}). Listen to native-like HD Korean audio, pronunciation guide, and culture tips.',
        "how_to_say": "How to say in Korean",
        "listen_normal": "Listen (1.0x)",
        "listen_slow": "Slow (0.65x)",
        "audio_hd_badge": "HD AI Korean Voice",
        "audio_tts_badge": "Korean Voice Guide",
        "pron_label": "Pronunciation (Romanization)",
        "meaning_label": "Meaning",
        "note_title": "Grammar & Culture Note",
        "faq_title": "Frequently Asked Questions",
        "faq_q1": 'How do you say "{meaning}" in Korean?',
        "faq_a1": 'In polite Korean (존댓말), you say "{ko}", pronounced "{roman}".',
        "faq_q2": 'How do you pronounce "{ko}"?',
        "faq_a2": 'It is pronounced "{roman}". Use the normal (1.0x) and slow (0.65x) audio buttons above to practice shadowing.',
        "faq_q3": 'When should I use "{ko}" in Korea?',
        "faq_a3": "{note}",
        "cta_title": "Practice this phrase interactively",
        "cta_desc": "Take a 30-second quiz, practice speaking, and build your Korean streak on BoraKorean — 100% free offline PWA.",
        "cta_btn": "Practice in BoraKorean App →",
        "related_title": "Related Korean Phrases",
        "all_phrases_btn": "← All Korean Phrases",
        "home_crumb": "Home",
        "phrases_crumb": "Korean Phrases",
        "level_label": "Level",
        "polite_badge": "Polite Korean (존댓말)",
        "footer_text": "100% Free Korean & K-Culture PWA",
    },
    "es": {
        "name": "Spanish",
        "native": "🇪🇸 Español",
        "locale": "es_ES",
        "prefix": "es",
        "hub_title": "Frases Esenciales en Coreano con Audio y Pronunciación | BoraKorean",
        "hub_desc": "Aprende frases reales en coreano para cafés de Seúl, viajes, restaurantes, K-Pop y cultura. Audio HD gratis y guía de pronunciación.",
        "hub_h1": "Frases Esenciales en Coreano",
        "hub_sub": "Elige una frase para escuchar la pronunciación real en coreano, notas culturales y practicar gratis.",
        "page_title": 'Cómo decir "{meaning}" en coreano — {ko} | BoraKorean',
        "page_desc": 'Aprende cómo decir "{meaning}" en coreano: {ko} ({roman}). Escucha audio HD en coreano, pronunciación y consejos culturales.',
        "how_to_say": "Cómo decir en coreano",
        "listen_normal": "Escuchar (1.0x)",
        "listen_slow": "Lento (0.65x)",
        "audio_hd_badge": "Voz IA Coreana HD",
        "audio_tts_badge": "Guía de Voz Coreana",
        "pron_label": "Pronunciación (Romanización)",
        "meaning_label": "Significado",
        "note_title": "Nota de Gramática y Cultura",
        "faq_title": "Preguntas Frecuentes",
        "faq_q1": '¿Cómo se dice "{meaning}" en coreano?',
        "faq_a1": 'En coreano formal (존댓말) se dice "{ko}", pronunciado "{roman}".',
        "faq_q2": '¿Cómo se pronuncia "{ko}"?',
        "faq_a2": 'Se pronuncia "{roman}". Usa los botones de audio normal (1.0x) y lento (0.65x) arriba para practicar.',
        "faq_q3": '¿Cuándo usar "{ko}" en Corea?',
        "faq_a3": "{note}",
        "cta_title": "Practica esta frase de forma interactiva",
        "cta_desc": "Haz un quiz de 30 segundos y practica coreano gratis en BoraKorean PWA.",
        "cta_btn": "Practicar en la App BoraKorean →",
        "related_title": "Frases Coreanas Relacionadas",
        "all_phrases_btn": "← Todas las Frases",
        "home_crumb": "Inicio",
        "phrases_crumb": "Frases en Coreano",
        "level_label": "Nivel",
        "polite_badge": "Coreano Formal (존댓말)",
        "footer_text": "PWA 100% Gratuita de Coreano y K-Cultura",
    },
    "vi": {
        "name": "Vietnamese",
        "native": "🇻🇳 Tiếng Việt",
        "locale": "vi_VN",
        "prefix": "vi",
        "hub_title": "Mẫu Câu Tiếng Hàn Giao Tiếp Thực Tế Có Âm Thanh | BoraKorean",
        "hub_desc": "Học các câu tiếng Hàn thực tế cho quán cafe Seoul, du lịch, ăn uống, K-Pop và văn hóa Hàn Quốc. Có giọng đọc HD và phiên âm miễn phí.",
        "hub_h1": "Mẫu Câu Tiếng Hàn Thực Tế",
        "hub_sub": "Chọn bất kỳ câu nào để nghe phát âm tiếng Hàn chuẩn, xem mẹo văn hóa và luyện tập miễn phí.",
        "page_title": '"{meaning}" trong tiếng Hàn nói thế nào — {ko} | BoraKorean',
        "page_desc": 'Học cách nói "{meaning}" bằng tiếng Hàn: {ko} ({roman}). Nghe giọng đọc AI HD, phiên âm chi tiết và ghi chú văn hóa.',
        "how_to_say": "Cách nói bằng tiếng Hàn",
        "listen_normal": "Nghe (1.0x)",
        "listen_slow": "Nghe chậm (0.65x)",
        "audio_hd_badge": "Giọng đọc AI Tiếng Hàn HD",
        "audio_tts_badge": "Hướng dẫn phát âm Tiếng Hàn",
        "pron_label": "Phiên âm (Romanization)",
        "meaning_label": "Ý nghĩa",
        "note_title": "Ghi chú Ngữ pháp & Văn hóa",
        "faq_title": "Câu hỏi thường gặp",
        "faq_q1": '"{meaning}" trong tiếng Hàn nói như thế nào?',
        "faq_a1": 'Trong tiếng Hàn lịch sự (존댓말), bạn nói "{ko}", phát âm là "{roman}".',
        "faq_q2": 'Cách phát âm "{ko}" như thế nào?',
        "faq_a2": 'Phiên âm là "{roman}". Hãy bấm nút nghe 1.0x và nghe chậm 0.65x ở trên để đọc theo.',
        "faq_q3": 'Khi nào nên dùng "{ko}" ở Hàn Quốc?',
        "faq_a3": "{note}",
        "cta_title": "Luyện tập câu này trực tiếp ngay",
        "cta_desc": "Làm bài trắc nghiệm 30 giây và luyện nói tiếng Hàn hoàn toàn miễn phí trên BoraKorean PWA.",
        "cta_btn": "Luyện tập trong ứng dụng BoraKorean →",
        "related_title": "Các câu tiếng Hàn liên quan",
        "all_phrases_btn": "← Tất cả mẫu câu tiếng Hàn",
        "home_crumb": "Trang chủ",
        "phrases_crumb": "Mẫu câu tiếng Hàn",
        "level_label": "Cấp độ",
        "polite_badge": "Tiếng Hàn lịch sự (존댓말)",
        "footer_text": "Ứng dụng PWA học tiếng Hàn & Văn hóa Hàn miễn phí 100%",
    },
    "id": {
        "name": "Indonesian",
        "native": "🇮🇩 Bahasa Indonesia",
        "locale": "id_ID",
        "prefix": "id",
        "hub_title": "Frasa Bahasa Korea Penting dengan Audio & Pelafalan | BoraKorean",
        "hub_desc": "Pelajari frasa bahasa Korea asli untuk kafe Seoul, wisata, kuliner, K-Pop, dan budaya Korea. Dilengkapi audio AI HD gratis dan romanisasi.",
        "hub_h1": "Frasa Bahasa Korea Penting",
        "hub_sub": "Pilih frasa untuk mendengar pelafalan Korea asli, catatan budaya, dan latihan interaktif gratis.",
        "page_title": 'Cara bilang "{meaning}" dalam bahasa Korea — {ko} | BoraKorean',
        "page_desc": 'Pelajari cara mengatakan "{meaning}" dalam bahasa Korea: {ko} ({roman}). Dengarkan audio Korea HD, romanisasi, dan tips budaya.',
        "how_to_say": "Cara mengatakan dalam bahasa Korea",
        "listen_normal": "Dengar (1.0x)",
        "listen_slow": "Pelan (0.65x)",
        "audio_hd_badge": "Suara AI Korea HD",
        "audio_tts_badge": "Panduan Suara Korea",
        "pron_label": "Pelafalan (Romanisasi)",
        "meaning_label": "Arti",
        "note_title": "Catatan Tata Bahasa & Budaya",
        "faq_title": "Pertanyaan yang Sering Diajukan",
        "faq_q1": 'Bagaimana cara mengatakan "{meaning}" dalam bahasa Korea?',
        "faq_a1": 'Dalam bahasa Korea sopan (존댓말), Anda mengucapkan "{ko}", dibaca "{roman}".',
        "faq_q2": 'Bagaimana cara melafalkan "{ko}"?',
        "faq_a2": 'Pelafalannya adalah "{roman}". Gunakan tombol audio normal (1.0x) dan pelan (0.65x) di atas untuk berlatih.',
        "faq_q3": 'Kapan menggunakan "{ko}" di Korea?',
        "faq_a3": "{note}",
        "cta_title": "Latih frasa ini secara interaktif",
        "cta_desc": "Ikuti kuis 30 detik dan latih bahasa Korea gratis di BoraKorean Offline PWA.",
        "cta_btn": "Latihan di Aplikasi BoraKorean →",
        "related_title": "Frasa Korea Terkait",
        "all_phrases_btn": "← Semua Frasa Korea",
        "home_crumb": "Beranda",
        "phrases_crumb": "Frasa Korea",
        "level_label": "Level",
        "polite_badge": "Bahasa Korea Sopan (존댓말)",
        "footer_text": "PWA Belajar Bahasa & Budaya Korea 100% Gratis",
    },
}

CATEGORY_LABELS: Dict[str, Dict[str, str]] = {
    "cafe": {"en": "☕ Cafe Ordering", "es": "☕ Pedir en Café", "vi": "☕ Quán Cafe", "id": "☕ Kafe"},
    "streetfood": {"en": "🍢 Restaurant & Dining", "es": "🍢 Restaurante", "vi": "🍢 Nhà hàng", "id": "🍢 Restoran"},
    "travel": {"en": "🚇 Transport & Subway", "es": "🚇 Transporte", "vi": "🚇 Di chuyển", "id": "🚇 Transportasi"},
    "shopping": {"en": "🛍️ Shopping & Payment", "es": "🛍️ Compras", "vi": "🛍️ Mua sắm", "id": "🛍️ Belanja"},
    "friends": {"en": "🤝 Making Friends", "es": "🤝 Amigos", "vi": "🤝 Kết bạn", "id": "🤝 Pertemanan"},
    "basic": {"en": "👋 Greetings & Basics", "es": "👋 Saludos", "vi": "👋 Cơ bản", "id": "👋 Dasar"},
    "airport": {"en": "✈️ Airport Arrival", "es": "✈️ Aeropuerto", "vi": "✈️ Sân bay", "id": "✈️ Bandara"},
    "unit2_meal": {"en": "🍚 Meal Greetings", "es": "🍚 Comida", "vi": "🍚 Bữa ăn", "id": "🍚 Makan"},
    "unit3_seongsu": {"en": "🥐 Seongsu Cafe", "es": "🥐 Café Seongsu", "vi": "🥐 Cafe Seongsu", "id": "🥐 Kafe Seongsu"},
    "drama": {"en": "🎬 K-Drama", "es": "🎬 K-Drama", "vi": "🎬 K-Drama", "id": "🎬 K-Drama"},
    "kpop": {"en": "🎤 K-Pop & Fandom", "es": "🎤 K-Pop", "vi": "🎤 K-Pop", "id": "🎤 K-Pop"},
    "culture": {"en": "🏯 Korean Traditions", "es": "🏯 Tradiciones", "vi": "🏯 Truyền thống", "id": "🏯 Tradisi Korea"},
    "culture2": {"en": "✨ Etiquette & Daily", "es": "✨ Etiqueta", "vi": "✨ Phép lịch sự", "id": "✨ Etika"},
}

CATEGORY_ALIASES: Dict[str, str] = {
    "restaurant": "streetfood",
    "dining": "streetfood",
    "food": "streetfood",
    "street_food": "streetfood",
    "transport": "travel",
    "subway": "travel",
    "taxi": "travel",
    "greetings": "basic",
    "basics": "basic",
    "meal": "unit2_meal",
    "seongsu": "unit3_seongsu",
    "kdrama": "drama",
    "k_drama": "drama",
    "k_pop": "kpop",
    "tradition": "culture",
    "etiquette": "culture2",
    "modern": "culture2",
}

# data 폴더가 비어 있거나 --demo 모드일 때 사용하는 기본 커리큘럼
DEMO_LESSONS: List[Dict[str, Any]] = [
    {
        "id": "c1", "category": "cafe", "lv": 1,
        "ko": "아아 한 잔 주세요.", "roman": "a-a han jan ju-se-yo.",
        "en": "One Iced Americano, please.", "es": "Un americano helado, por favor.",
        "vi": "Cho tôi một ly Americano đá.", "id": "Tolong satu Es Americano.",
        "note": "아아 is short for 아이스 아메리카노, Korea's #1 cafe drink year-round.",
    },
    {
        "id": "c2", "category": "cafe", "lv": 1,
        "ko": "매장에서 먹고 갈게요.", "roman": "mae-jang-e-seo meok-go gal-ge-yo.",
        "en": "For here, please.", "es": "Para tomar aquí, por favor.",
        "vi": "Tôi dùng tại quán nhé.", "id": "Minum di sini, ya.",
        "note": "Use this phrase at Korean cafes when you want to drink inside the store.",
    },
    {
        "id": "c3", "category": "cafe", "lv": 2,
        "ko": "덜 달게 해주세요.", "roman": "deol dal-ge hae-ju-se-yo.",
        "en": "Please make it less sweet.", "es": "Hazlo menos dulce, por favor.",
        "vi": "Làm ít ngọt giúp tôi nhé.", "id": "Tolong buat kurang manis.",
        "note": "덜 means 'less'. Very helpful when ordering Korean lattes or fruit ades.",
    },
    {
        "id": "a1", "category": "airport", "lv": 1,
        "ko": "공항철도 어디서 타요?", "roman": "gong-hang-cheol-do eo-di-seo ta-yo?",
        "en": "Where is the Airport Railroad?", "es": "¿Dónde tomo el tren del aeropuerto?",
        "vi": "Đi tàu sân bay ở đâu ạ?", "id": "Di mana naik kereta bandara?",
        "note": "AREX (Airport Railroad Express) connects Incheon Airport directly to Seoul Station.",
    },
    {
        "id": "sf1", "category": "streetfood", "lv": 1,
        "ko": "안 맵게 해주세요.", "roman": "an maep-ge hae-ju-se-yo.",
        "en": "Please make it not spicy.", "es": "Sin picante, por favor.",
        "vi": "Làm không cay giúp tôi nhé.", "id": "Tolong buat tidak pedas.",
        "note": "Essential phrase when ordering tteokbokki, stews, or street food in Korea.",
    },
    {
        "id": "s1", "category": "shopping", "lv": 1,
        "ko": "이거 얼마예요?", "roman": "i-geo eol-ma-ye-yo?",
        "en": "How much is this?", "es": "¿Cuánto cuesta esto?",
        "vi": "Cái này bao nhiêu tiền ạ?", "id": "Berapa harga ini?",
        "note": "Essential at traditional markets, pop-up stores, and Seoul boutiques.",
    },
    {
        "id": "k1", "category": "kpop", "lv": 1,
        "ko": "최애가 누구예요?", "roman": "choe-ae-ga nu-gu-ye-yo?",
        "en": "Who is your bias?", "es": "¿Quién es tu bias favorito?",
        "vi": "Bias của bạn là ai thế?", "id": "Siapa bias kamu?",
        "note": "최애 (최고로 애정하는) means 'ultimate favorite' in K-Pop fandom culture.",
    },
    {
        "id": "cu1", "category": "culture", "lv": 2,
        "ko": "한국의 전통은 정말 아름다워요.", "roman": "han-gu-gui jeon-tong-eun jeong-mal a-reum-da-wo-yo.",
        "en": "Korean tradition is truly beautiful.", "es": "La tradición coreana es realmente hermosa.",
        "vi": "Truyền thống Hàn Quốc thật sự rất đẹp.", "id": "Tradisi Korea sungguh sangat indah.",
        "note": "아름다워요 expresses heartfelt admiration for Korean palaces, Hanbok, and heritage.",
    },
]

# ---------------------------------------------------------------------------
# 2. 데이터 모델 & 텍스트 정규화 유틸리티
# ---------------------------------------------------------------------------

HANGUL_RE = re.compile(r"[\uAC00-\uD7A3]")
PAREN_RE = re.compile(r"\s*[\(\[\{（][^\)\]\}]*[\)\]\}）]\s*")
NORM_STRIP_RE = re.compile(r"[^\uAC00-\uD7A3a-zA-Z0-9\s]")


@dataclass
class PhraseEntry:
    item_id: str
    slug: str
    category: str
    lv: int
    ko: str
    roman: str
    meanings: Dict[str, str]
    notes: Dict[str, str]
    audio_url: str = ""
    slow_audio_url: str = ""


def normalize_ko_key(text: str) -> str:
    """hd_voice_robot.py와 동일한 키 정규화 알고리즘 (HD MP3 자동 매칭용)"""
    s = str(text or "").strip()
    s = PAREN_RE.sub(" ", s)
    s = s.replace("/", ", ")
    s = NORM_STRIP_RE.sub("", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def normalize_category(raw_cat: Any) -> str:
    key = re.sub(r"\s+", "_", str(raw_cat or "cafe").strip().lower())
    return CATEGORY_ALIASES.get(key, key)


def make_seo_slug(roman: str, en_text: str, ko_text: str, used_slugs: set[str]) -> str:
    """구글 검색 친화적 영문 소문자 하이픈 슬러그 생성 (예: a-a-han-jan-ju-se-yo)"""
    source = roman.strip() or en_text.strip()
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]+", "", source).strip().lower()
    slug = re.sub(r"[\s_-]+", "-", cleaned).strip("-")
    if len(slug) > 54:
        slug = slug[:54].rsplit("-", 1)[0] or slug[:54]
    if not slug or len(slug) < 2:
        slug = "ko-" + hashlib.sha1(ko_text.encode("utf-8")).hexdigest()[:10]
    candidate = slug
    seq = 2
    while candidate in used_slugs:
        candidate = f"{slug}-{seq}"
        seq += 1
    used_slugs.add(candidate)
    return candidate


def pick_meaning(row: Dict[str, Any], lang: str, fallback: str) -> str:
    m = row.get("meanings") if isinstance(row.get("meanings"), dict) else {}
    if lang == "en":
        keys = ("en", "meaning_en", "meaningEn", "meaning", "english")
    elif lang == "es":
        keys = ("es", "meaning_es", "meaningEs", "spanish")
    elif lang == "vi":
        keys = ("vi", "meaning_vi", "meaningVi", "vietnamese")
    else:
        keys = ("id_lang", "meaning_id", "meaningId", "id_meaning", "indonesian")
    for k in keys:
        val = row.get(k)
        if isinstance(val, str) and val.strip():
            return val.strip()
    if isinstance(m.get(lang), str) and m[lang].strip():
        return m[lang].strip()
    return fallback


def pick_note(row: Dict[str, Any], lang: str, fallback: str) -> str:
    note_field = row.get("note")
    if isinstance(note_field, dict):
        val = note_field.get(lang) or note_field.get("en")
        if isinstance(val, str) and val.strip():
            return val.strip()
    grammar_field = row.get("grammar")
    if isinstance(grammar_field, dict):
        val = grammar_field.get(lang) or grammar_field.get("en")
        if isinstance(val, str) and val.strip():
            return val.strip()

    lang_keys = {
        "en": ("note", "note_en", "grammar", "culture_note", "tip"),
        "es": ("note_es", "grammar_es", "tip_es"),
        "vi": ("note_vi", "grammar_vi", "tip_vi"),
        "id": ("note_id", "grammar_id", "tip_id"),
    }.get(lang, ())
    for k in lang_keys:
        val = row.get(k)
        if isinstance(val, str) and val.strip():
            return val.strip()

    for k in ("note", "note_en", "grammar", "culture_note", "tip"):
        val = row.get(k)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return fallback


def safe_json_ld(data: Any) -> str:
    """</script> 인젝션을 방어한 JSON-LD 직렬화"""
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


# ---------------------------------------------------------------------------
# 3. 데이터 및 HD 오디오 매니페스트 로더
# ---------------------------------------------------------------------------

def load_hd_audio_map(manifest_path: Path) -> Dict[str, Tuple[str, str]]:
    """audio/hd_manifest.json을 읽어 {정규화키: (일반MP3경로, 느린MP3경로)} 맵 반환"""
    audio_map: Dict[str, Tuple[str, str]] = {}
    if not manifest_path.exists():
        return audio_map
    try:
        raw = json.loads(manifest_path.read_text(encoding="utf-8-sig"))
    except Exception as exc:
        print(f"[경고] hd_manifest.json 읽기 실패: {exc}", file=sys.stderr)
        return audio_map

    def clean_rel(url: str) -> str:
        u = str(url or "").strip()
        if u.startswith("./"):
            u = u[2:]
        return u.lstrip("/")

    if isinstance(raw.get("items"), dict):
        for item in raw["items"].values():
            if not isinstance(item, dict):
                continue
            ko = item.get("ko", "")
            u = clean_rel(item.get("url", ""))
            su = clean_rel(item.get("slowUrl", ""))
            if ko and u:
                audio_map[normalize_ko_key(ko)] = (u, su)

    if isinstance(raw.get("byText"), dict):
        for key, item in raw["byText"].items():
            if not isinstance(item, dict):
                continue
            u = clean_rel(item.get("url", ""))
            su = clean_rel(item.get("slowUrl", ""))
            norm = normalize_ko_key(key)
            if norm and u and norm not in audio_map:
                audio_map[norm] = (u, su)

    return audio_map


def extract_lesson_rows(raw: Any) -> List[Dict[str, Any]]:
    """배열 / wrapped 객체 / 카테고리 딕셔너리 등 모든 lessons.json 구조 자동 파싱"""
    rows: List[Dict[str, Any]] = []
    if isinstance(raw, list):
        rows.extend(r for r in raw if isinstance(r, dict))
    elif isinstance(raw, dict):
        for wrap_key in ("lessons", "items", "data"):
            if isinstance(raw.get(wrap_key), list):
                rows.extend(r for r in raw[wrap_key] if isinstance(r, dict))
                return rows
        for cat_key, val in raw.items():
            if isinstance(val, list):
                for r in val:
                    if isinstance(r, dict):
                        copied = dict(r)
                        copied.setdefault("category", cat_key)
                        rows.append(copied)
            elif isinstance(val, dict) and isinstance(val.get("items"), list):
                for r in val["items"]:
                    if isinstance(r, dict):
                        copied = dict(r)
                        copied.setdefault("category", cat_key)
                        rows.append(copied)
    return rows


def load_phrases(input_dir: Path, demo_mode: bool, hd_map: Dict[str, Tuple[str, str]]) -> List[PhraseEntry]:
    raw_rows: List[Dict[str, Any]] = []

    if demo_mode:
        raw_rows = list(DEMO_LESSONS)
    else:
        lessons_file = input_dir / "lessons.json"
        if lessons_file.exists():
            try:
                raw_rows.extend(extract_lesson_rows(json.loads(lessons_file.read_text(encoding="utf-8-sig"))))
            except Exception as exc:
                print(f"[경고] {lessons_file} 파싱 실패: {exc}", file=sys.stderr)
        elif input_dir.is_file() and input_dir.suffix.lower() == ".json":
            try:
                raw_rows.extend(extract_lesson_rows(json.loads(input_dir.read_text(encoding="utf-8-sig"))))
            except Exception as exc:
                print(f"[경고] {input_dir} 파싱 실패: {exc}", file=sys.stderr)

        # 데이터가 없으면 기본 데모 문장으로 안전 폴백
        if not raw_rows:
            print("ℹ️  data/lessons.json에서 유효한 레슨을 찾지 못해 기본 커리큘럼으로 생성합니다.")
            raw_rows = list(DEMO_LESSONS)

    phrases: List[PhraseEntry] = []
    seen_ko: set[str] = set()
    used_slugs: set[str] = set()

    for idx, row in enumerate(raw_rows, start=1):
        ko = str(row.get("ko") or row.get("korean") or row.get("polite") or row.get("phrase") or row.get("sentence") or "").strip()
        if not ko or not HANGUL_RE.search(ko):
            continue
        norm = normalize_ko_key(ko)
        if not norm or norm in seen_ko:
            continue

        en = pick_meaning(row, "en", "")
        if not en:
            continue
        seen_ko.add(norm)

        cat = normalize_category(row.get("category") or row.get("track") or row.get("cat") or "cafe")
        item_id = str(row.get("id") or row.get("lessonId") or f"{cat}_{idx}")
        try:
            lv = max(1, min(3, int(row.get("lv") or row.get("level") or 1)))
        except (TypeError, ValueError):
            lv = 1

        roman = str(row.get("roman") or row.get("romanization") or "").strip()
        slug = make_seo_slug(roman, en, ko, used_slugs)

        meanings = {
            "en": en,
            "es": pick_meaning(row, "es", en),
            "vi": pick_meaning(row, "vi", en),
            "id": pick_meaning(row, "id", en),
        }

        default_note_en = f'Used naturally in everyday Korean ({cat}) situations.'
        notes = {
            "en": pick_note(row, "en", default_note_en),
            "es": pick_note(row, "es", pick_note(row, "en", default_note_en)),
            "vi": pick_note(row, "vi", pick_note(row, "en", default_note_en)),
            "id": pick_note(row, "id", pick_note(row, "en", default_note_en)),
        }

        audio_url = str(row.get("audioUrl") or row.get("audio_url") or "").strip().lstrip("./")
        slow_url = str(row.get("slowAudioUrl") or row.get("slow_audio_url") or "").strip().lstrip("./")
        if norm in hd_map:
            hd_u, hd_s = hd_map[norm]
            audio_url = audio_url or hd_u
            slow_url = slow_url or hd_s

        phrases.append(
            PhraseEntry(
                item_id=item_id,
                slug=slug,
                category=cat,
                lv=lv,
                ko=ko,
                roman=roman,
                meanings=meanings,
                notes=notes,
                audio_url=audio_url,
                slow_audio_url=slow_url,
            )
        )

    return phrases


# ---------------------------------------------------------------------------
# 4. 초경량 고성능 정적 HTML 렌더러 (PageSpeed 95+ 최적화)
# ---------------------------------------------------------------------------

SHARED_CSS = """
:root{--bora:#7c3aed;--bora-dark:#5b21b6;--bora-soft:#f5f3ff;--bora-border:#ede9fe;--ink:#0f172a;--muted:#475569;--surface:#ffffff}
*{box-sizing:border-box}
html,body{margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans KR',sans-serif;background:linear-gradient(135deg,#f5f3ff 0%,#ffffff 55%,#faf5ff 100%);color:var(--ink);line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:780px;margin:0 auto;padding:18px 16px 56px}
.topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;flex-wrap:wrap}
.brand{display:inline-flex;align-items:center;gap:9px;font-weight:900;font-size:17px;letter-spacing:-0.02em;color:var(--ink)}
.brand-dot{width:32px;height:32px;border-radius:11px;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
.lang-nav{display:flex;gap:6px;flex-wrap:wrap}
.lang-pill{font-size:11px;font-weight:800;padding:5px 10px;border-radius:999px;background:#fff;border:1px solid var(--bora-border);color:var(--muted)}
.lang-pill.active{background:var(--bora);border-color:var(--bora);color:#fff}
.crumbs{font-size:12px;color:var(--muted);margin-bottom:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.crumbs a:hover{color:var(--bora)}
.hero-card{background:var(--surface);border:1px solid var(--bora-border);border-radius:26px;padding:26px 22px;box-shadow:0 16px 40px -18px rgba(76,29,149,0.22);margin-bottom:18px}
.badges{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.badge{font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--bora-soft);color:var(--bora-dark)}
.badge-hd{background:#ecfdf5;color:#047857}
.kicker{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--bora);margin:0 0 6px}
.ko-main{font-size:clamp(28px,6vw,42px);font-weight:900;line-height:1.25;letter-spacing:-0.02em;margin:0 0 10px;color:var(--ink);word-break:keep-all}
.roman-main{font-size:16px;font-weight:700;color:var(--bora);margin:0 0 12px}
.meaning-main{font-size:20px;font-weight:800;color:#1e293b;margin:0 0 18px}
.audio-row{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 18px;border-radius:14px;font-size:13px;font-weight:800;border:0;cursor:pointer;transition:transform .12s ease,opacity .12s ease}
.btn:active{transform:scale(0.98)}
.btn-primary{background:var(--bora);color:#fff;box-shadow:0 8px 20px -8px rgba(124,58,237,0.65)}
.btn-soft{background:var(--bora-soft);color:var(--bora-dark);border:1px solid #ddd6fe}
.card{background:var(--surface);border:1px solid var(--bora-border);border-radius:22px;padding:20px;margin-bottom:16px}
.card h2{font-size:15px;font-weight:900;margin:0 0 10px;color:var(--ink)}
.card p{margin:0;font-size:14px;color:var(--muted)}
.cta-box{background:linear-gradient(135deg,#6d28d9,#7c3aed,#4338ca);color:#fff;border-radius:24px;padding:24px 22px;margin:20px 0;display:flex;flex-direction:column;gap:12px}
.cta-box h2{margin:0;font-size:20px;font-weight:900;line-height:1.25}
.cta-box p{margin:0;font-size:13px;color:#ede9fe}
.cta-btn{display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#5b21b6;font-weight:900;font-size:14px;padding:13px 20px;border-radius:14px;width:fit-content}
.faq-item{padding:12px 0;border-top:1px solid #f1f5f9}
.faq-item:first-of-type{border-top:0;padding-top:0}
.faq-q{font-size:14px;font-weight:800;color:var(--ink);margin:0 0 4px}
.faq-a{font-size:13px;color:var(--muted);margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.phrase-tile{display:block;background:#fff;border:1px solid var(--bora-border);border-radius:18px;padding:15px;transition:border-color .15s ease,transform .15s ease}
.phrase-tile:hover{border-color:#a78bfa;transform:translateY(-2px)}
.tile-ko{font-size:16px;font-weight:900;color:var(--ink);margin:0 0 4px}
.tile-rom{font-size:11px;font-weight:700;color:var(--bora);margin:0 0 4px}
.tile-mean{font-size:13px;color:var(--muted);margin:0}
.cat-heading{font-size:16px;font-weight:900;margin:24px 0 10px;display:flex;align-items:center;justify-content:space-between}
.footer{margin-top:30px;padding-top:18px;border-top:1px solid var(--bora-border);display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12px;color:var(--muted)}
""".strip()


def page_url_path(lang: str, slug: Optional[str] = None) -> str:
    prefix = LANG_META[lang]["prefix"]
    base = f"/{prefix}/phrases" if prefix else "/phrases"
    return f"{base}/{slug}/" if slug else f"{base}/"


def root_rel_prefix(lang: str, is_detail: bool) -> str:
    # phrases/index.html -> ../
    # phrases/<slug>/index.html -> ../../
    # es/phrases/index.html -> ../../
    # es/phrases/<slug>/index.html -> ../../../
    depth = 1 + (1 if LANG_META[lang]["prefix"] else 0) + (1 if is_detail else 0)
    return "../" * depth


def build_hreflang_tags(base_url: str, slug: Optional[str], active_langs: Sequence[str]) -> str:
    lines: List[str] = []
    for l in active_langs:
        full_url = base_url + page_url_path(l, slug)
        lines.append(f'  <link rel="alternate" hreflang="{l}" href="{html.escape(full_url)}" />')
    default_url = base_url + page_url_path("en" if "en" in active_langs else active_langs[0], slug)
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{html.escape(default_url)}" />')
    return "\n".join(lines)


def build_lang_switcher(root_rel: str, slug: Optional[str], current_lang: str, active_langs: Sequence[str]) -> str:
    pills: List[str] = []
    for l in active_langs:
        rel_path = page_url_path(l, slug).lstrip("/")
        href = f"{root_rel}{rel_path}"
        cls = "lang-pill active" if l == current_lang else "lang-pill"
        pills.append(f'<a class="{cls}" href="{html.escape(href)}">{l.upper()}</a>')
    return "".join(pills)


def get_cat_label(category: str, lang: str) -> str:
    labels = CATEGORY_LABELS.get(category)
    if labels:
        return labels.get(lang) or labels["en"]
    return "✨ " + category.replace("_", " ").title()


def build_analytics_head(ga4_id: str, clarity_id: str) -> str:
    """GA4 및 Microsoft Clarity ID가 제공된 경우 SEO 정적 페이지 <head>에 자동 삽입"""
    blocks: List[str] = []
    gid = (ga4_id or "").strip()
    cid = (clarity_id or "").strip()

    if gid.startswith("G-") and "XXXX" not in gid:
        safe_gid = html.escape(gid)
        blocks.append(
            f'  <script async src="https://www.googletagmanager.com/gtag/js?id={safe_gid}"></script>\n'
            f"  <script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}"
            f"gtag('js',new Date());gtag('config',{json.dumps(gid)},{{anonymize_ip:true}});</script>"
        )

    if len(cid) >= 6 and "XXXX" not in cid:
        blocks.append(
            f'  <script>(function(c,l,a,r,i,t,y){{c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};'
            f't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+encodeURIComponent(i);'
            f'y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);}})'
            f'(window,document,"clarity","script",{json.dumps(cid)});</script>'
        )

    return "\n".join(blocks)


def render_phrase_detail_html(
    phrase: PhraseEntry,
    lang: str,
    base_url: str,
    related: List[PhraseEntry],
    active_langs: Sequence[str],
    ga4_id: str = "",
    clarity_id: str = "",
) -> str:
    meta = LANG_META[lang]
    root_rel = root_rel_prefix(lang, is_detail=True)
    canonical = base_url + page_url_path(lang, phrase.slug)
    og_image = f"{base_url}/og-image.png"
    meaning = phrase.meanings.get(lang) or phrase.meanings["en"]
    note = phrase.notes.get(lang) or phrase.notes["en"]
    cat_label = get_cat_label(phrase.category, lang)

    title = meta["page_title"].format(meaning=meaning, ko=phrase.ko)
    desc = meta["page_desc"].format(meaning=meaning, ko=phrase.ko, roman=phrase.roman or phrase.ko)

    hub_href = f"{root_rel}{page_url_path(lang).lstrip('/')}"
    app_deep_link = f"{root_rel}index.html?lang={quote(lang)}&track={quote(phrase.category)}&quiz={quote(phrase.item_id)}"

    audio_rel = f"{root_rel}{phrase.audio_url}" if phrase.audio_url else ""
    slow_rel = f"{root_rel}{phrase.slow_audio_url}" if phrase.slow_audio_url else ""
    has_hd = bool(audio_rel)

    faq_items = [
        (
            meta["faq_q1"].format(meaning=meaning, ko=phrase.ko),
            meta["faq_a1"].format(meaning=meaning, ko=phrase.ko, roman=phrase.roman or phrase.ko),
        ),
        (
            meta["faq_q2"].format(meaning=meaning, ko=phrase.ko),
            meta["faq_a2"].format(meaning=meaning, ko=phrase.ko, roman=phrase.roman or phrase.ko),
        ),
        (
            meta["faq_q3"].format(meaning=meaning, ko=phrase.ko),
            meta["faq_a3"].format(note=note),
        ),
    ]

    # 구글 리치 스니펫용 JSON-LD 3종 (LearningResource + BreadcrumbList + FAQPage)
    ld_graph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "LearningResource",
                "name": title,
                "description": desc,
                "url": canonical,
                "inLanguage": lang,
                "teaches": f"{phrase.ko} — {meaning}",
                "educationalLevel": f"Level {phrase.lv}",
                "isAccessibleForFree": True,
                "provider": {"@type": "Organization", "name": "BoraKorean", "url": f"{base_url}/"},
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": meta["home_crumb"], "item": f"{base_url}/"},
                    {"@type": "ListItem", "position": 2, "name": meta["phrases_crumb"], "item": base_url + page_url_path(lang)},
                    {"@type": "ListItem", "position": 3, "name": phrase.ko, "item": canonical},
                ],
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": q,
                        "acceptedAnswer": {"@type": "Answer", "text": a},
                    }
                    for q, a in faq_items
                ],
            },
        ],
    }

    related_html = "".join(
        f"""<a class="phrase-tile" href="{html.escape(root_rel + page_url_path(lang, r.slug).lstrip('/'))}">
          <p class="tile-ko">{html.escape(r.ko)}</p>
          <p class="tile-rom">{html.escape(r.roman)}</p>
          <p class="tile-mean">{html.escape(r.meanings.get(lang) or r.meanings['en'])}</p>
        </a>"""
        for r in related
    )

    faq_html = "".join(
        f"""<div class="faq-item">
          <p class="faq-q">{html.escape(q)}</p>
          <p class="faq-a">{html.escape(a)}</p>
        </div>"""
        for q, a in faq_items
    )

    audio_badge = meta["audio_hd_badge"] if has_hd else meta["audio_tts_badge"]
    badge_cls = "badge badge-hd" if has_hd else "badge"
    analytics_head = build_analytics_head(ga4_id, clarity_id)

    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#7c3aed" />
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}" />
  <link rel="canonical" href="{html.escape(canonical)}" />
{build_hreflang_tags(base_url, phrase.slug, active_langs)}
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="BoraKorean" />
  <meta property="og:title" content="{html.escape(title)}" />
  <meta property="og:description" content="{html.escape(desc)}" />
  <meta property="og:url" content="{html.escape(canonical)}" />
  <meta property="og:image" content="{html.escape(og_image)}" />
  <meta property="og:locale" content="{meta['locale']}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{html.escape(title)}" />
  <meta name="twitter:description" content="{html.escape(desc)}" />
  <meta name="twitter:image" content="{html.escape(og_image)}" />
  <script type="application/ld+json">{safe_json_ld(ld_graph)}</script>
{analytics_head}
  <style>{SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="{html.escape(root_rel)}index.html?lang={quote(lang)}">
        <span class="brand-dot" aria-hidden="true">🌏</span>
        <span>BoraKorean</span>
      </a>
      <nav class="lang-nav" aria-label="Language">{build_lang_switcher(root_rel, phrase.slug, lang, active_langs)}</nav>
    </header>

    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="{html.escape(root_rel)}index.html?lang={quote(lang)}">{html.escape(meta['home_crumb'])}</a>
      <span>/</span>
      <a href="{html.escape(hub_href)}">{html.escape(meta['phrases_crumb'])}</a>
      <span>/</span>
      <span>{html.escape(phrase.ko)}</span>
    </nav>

    <main>
      <article class="hero-card">
        <div class="badges">
          <span class="badge">{html.escape(cat_label)}</span>
          <span class="badge">{html.escape(meta['level_label'])} {phrase.lv}</span>
          <span class="badge">{html.escape(meta['polite_badge'])}</span>
          <span class="{badge_cls}">🎙️ {html.escape(audio_badge)}</span>
        </div>
        <p class="kicker">{html.escape(meta['how_to_say'])}</p>
        <h1 class="ko-main" lang="ko">{html.escape(phrase.ko)}</h1>
        {f'<p class="roman-main">{html.escape(phrase.roman)}</p>' if phrase.roman else ''}
        <p class="meaning-main">{html.escape(meaning)}</p>
        <div class="audio-row">
          <button type="button" class="btn btn-primary" onclick="playKorean(1)">🔊 {html.escape(meta['listen_normal'])}</button>
          <button type="button" class="btn btn-soft" onclick="playKorean(0.65)">🐢 {html.escape(meta['listen_slow'])}</button>
        </div>
      </article>

      <section class="card">
        <h2>💡 {html.escape(meta['note_title'])}</h2>
        <p>{html.escape(note)}</p>
      </section>

      <section class="cta-box">
        <h2>{html.escape(meta['cta_title'])}</h2>
        <p>{html.escape(meta['cta_desc'])}</p>
        <a class="cta-btn" href="{html.escape(app_deep_link)}" onclick="if(window.gtag)gtag('event','seo_cta_click',{{phrase_id:{json.dumps(phrase.item_id)},lang:{json.dumps(lang)}}});">{html.escape(meta['cta_btn'])}</a>
      </section>

      <section class="card">
        <h2>❓ {html.escape(meta['faq_title'])}</h2>
        {faq_html}
      </section>

      <section>
        <div class="cat-heading">
          <span>{html.escape(meta['related_title'])}</span>
          <a href="{html.escape(hub_href)}" style="font-size:12px;color:var(--bora);font-weight:800">{html.escape(meta['all_phrases_btn'])}</a>
        </div>
        <div class="grid">{related_html}</div>
      </section>
    </main>

    <footer class="footer">
      <span>© 2026 BoraKorean · {html.escape(meta['footer_text'])}</span>
      <a href="{html.escape(root_rel)}index.html?lang={quote(lang)}" style="color:var(--bora);font-weight:800">borakorean.com →</a>
    </footer>
  </div>

  <script>
    (function(){{
      var koText = {json.dumps(phrase.ko, ensure_ascii=False)};
      var hdUrl = {json.dumps(audio_rel, ensure_ascii=False)};
      var slowUrl = {json.dumps(slow_rel, ensure_ascii=False)};
      var activeAudio = null;

      function speakFallback(rate){{
        try{{
          if('speechSynthesis' in window){{
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(koText);
            u.lang = 'ko-KR';
            u.rate = rate;
            window.speechSynthesis.speak(u);
          }}
        }}catch(e){{}}
      }}

      window.playKorean = function(rate){{
        if(window.gtag) gtag('event', 'seo_audio_play', {{ phrase_id: {json.dumps(phrase.item_id)}, rate: rate }});
        var src = (rate <= 0.75 && slowUrl) ? slowUrl : hdUrl;
        if(src){{
          try{{
            if(activeAudio){{ activeAudio.pause(); activeAudio.currentTime = 0; }}
            if('speechSynthesis' in window) window.speechSynthesis.cancel();
            activeAudio = new Audio(src);
            activeAudio.playbackRate = (rate <= 0.75 && slowUrl) ? 1.0 : rate;
            activeAudio.addEventListener('error', function(){{ speakFallback(rate); }}, {{ once: true }});
            var p = activeAudio.play();
            if(p && p.catch) p.catch(function(){{ speakFallback(rate); }});
            return;
          }}catch(e){{}}
        }}
        speakFallback(rate);
      }};
    }})();
  </script>
</body>
</html>
"""


def render_hub_html(
    phrases: List[PhraseEntry],
    lang: str,
    base_url: str,
    active_langs: Sequence[str],
    ga4_id: str = "",
    clarity_id: str = "",
) -> str:
    meta = LANG_META[lang]
    root_rel = root_rel_prefix(lang, is_detail=False)
    canonical = base_url + page_url_path(lang)
    og_image = f"{base_url}/og-image.png"

    by_cat: Dict[str, List[PhraseEntry]] = {}
    for p in phrases:
        by_cat.setdefault(p.category, []).append(p)

    sections_html: List[str] = []
    for cat, items in by_cat.items():
        tiles = "".join(
            f"""<a class="phrase-tile" href="{html.escape(root_rel + page_url_path(lang, p.slug).lstrip('/'))}">
              <p class="tile-ko">{html.escape(p.ko)}</p>
              <p class="tile-rom">{html.escape(p.roman)}</p>
              <p class="tile-mean">{html.escape(p.meanings.get(lang) or p.meanings['en'])}</p>
            </a>"""
            for p in items
        )
        sections_html.append(
            f"""<section>
              <h2 class="cat-heading"><span>{html.escape(get_cat_label(cat, lang))}</span><span style="font-size:12px;color:var(--muted)">{len(items)}</span></h2>
              <div class="grid">{tiles}</div>
            </section>"""
        )

    ld_collection = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": meta["hub_title"],
        "description": meta["hub_desc"],
        "url": canonical,
        "inLanguage": lang,
        "isPartOf": {"@type": "WebSite", "name": "BoraKorean", "url": f"{base_url}/"},
    }
    analytics_head = build_analytics_head(ga4_id, clarity_id)

    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#7c3aed" />
  <title>{html.escape(meta['hub_title'])}</title>
  <meta name="description" content="{html.escape(meta['hub_desc'])}" />
  <link rel="canonical" href="{html.escape(canonical)}" />
{build_hreflang_tags(base_url, None, active_langs)}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="BoraKorean" />
  <meta property="og:title" content="{html.escape(meta['hub_title'])}" />
  <meta property="og:description" content="{html.escape(meta['hub_desc'])}" />
  <meta property="og:url" content="{html.escape(canonical)}" />
  <meta property="og:image" content="{html.escape(og_image)}" />
  <meta property="og:locale" content="{meta['locale']}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="{html.escape(og_image)}" />
  <script type="application/ld+json">{safe_json_ld(ld_collection)}</script>
{analytics_head}
  <style>{SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="{html.escape(root_rel)}index.html?lang={quote(lang)}">
        <span class="brand-dot" aria-hidden="true">🌏</span>
        <span>BoraKorean</span>
      </a>
      <nav class="lang-nav" aria-label="Language">{build_lang_switcher(root_rel, None, lang, active_langs)}</nav>
    </header>

    <section class="hero-card">
      <p class="kicker">BoraKorean · {len(phrases)} Phrases</p>
      <h1 class="ko-main" style="font-size:clamp(26px,5vw,36px)">{html.escape(meta['hub_h1'])}</h1>
      <p style="font-size:14px;color:var(--muted);margin:0 0 16px">{html.escape(meta['hub_sub'])}</p>
      <a class="btn btn-primary" href="{html.escape(root_rel)}index.html?lang={quote(lang)}">{html.escape(meta['cta_btn'])}</a>
    </section>

    <main>
      {''.join(sections_html)}
    </main>

    <footer class="footer">
      <span>© 2026 BoraKorean · {html.escape(meta['footer_text'])}</span>
      <a href="{html.escape(root_rel)}index.html?lang={quote(lang)}" style="color:var(--bora);font-weight:800">borakorean.com →</a>
    </footer>
  </div>
</body>
</html>
"""


# ---------------------------------------------------------------------------
# 5. sitemap.xml & robots.txt 생성기
# ---------------------------------------------------------------------------

def build_sitemap_xml(
    base_url: str,
    phrases: List[PhraseEntry],
    active_langs: Sequence[str],
) -> str:
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    entries: List[str] = []

    def add_url(loc: str, priority: str, freq: str, alternates: Optional[List[Tuple[str, str]]] = None) -> None:
        lines = [
            "  <url>",
            f"    <loc>{html.escape(loc)}</loc>",
            f"    <lastmod>{today}</lastmod>",
            f"    <changefreq>{freq}</changefreq>",
            f"    <priority>{priority}</priority>",
        ]
        if alternates:
            for hreflang, href in alternates:
                lines.append(f'    <xhtml:link rel="alternate" hreflang="{hreflang}" href="{html.escape(href)}" />')
        lines.append("  </url>")
        entries.append("\n".join(lines))

    # 1) 메인 PWA 홈페이지
    add_url(f"{base_url}/", "1.0", "weekly")

    # 2) 다국어 허브 페이지
    hub_alts = [(l, base_url + page_url_path(l)) for l in active_langs]
    hub_alts.append(("x-default", base_url + page_url_path("en" if "en" in active_langs else active_langs[0])))
    for l in active_langs:
        add_url(base_url + page_url_path(l), "0.9", "weekly", hub_alts)

    # 3) 개별 표현 SEO 페이지
    for p in phrases:
        p_alts = [(l, base_url + page_url_path(l, p.slug)) for l in active_langs]
        p_alts.append(("x-default", base_url + page_url_path("en" if "en" in active_langs else active_langs[0], p.slug)))
        for l in active_langs:
            add_url(base_url + page_url_path(l, p.slug), "0.8", "monthly", p_alts)

    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )


def build_robots_txt(base_url: str) -> str:
    return (
        "User-agent: *\n"
        "Allow: /\n\n"
        f"Sitemap: {base_url}/sitemap.xml\n"
    )


# ---------------------------------------------------------------------------
# 6. 메인 실행 오케스트레이터 & CLI
# ---------------------------------------------------------------------------

def pick_related(target: PhraseEntry, all_phrases: List[PhraseEntry], limit: int = 6) -> List[PhraseEntry]:
    same_cat = [p for p in all_phrases if p.slug != target.slug and p.category == target.category]
    others = [p for p in all_phrases if p.slug != target.slug and p.category != target.category]
    return (same_cat + others)[:limit]


def run_seo_robot(args: argparse.Namespace) -> int:
    project_root = Path(args.project_root).resolve()
    input_path = (project_root / args.input).resolve()
    manifest_path = (project_root / args.manifest).resolve()
    base_url = args.base_url.rstrip("/")

    active_langs = [l.strip().lower() for l in args.langs.split(",") if l.strip().lower() in SUPPORTED_LANGS]
    if not active_langs:
        active_langs = list(SUPPORTED_LANGS)

    print("=" * 72)
    print(f"🔍 BoraKorean 구글 검색(SEO) 정적 페이지 자동 생성 로봇 v{VERSION}")
    print("=" * 72)

    hd_map = load_hd_audio_map(manifest_path)
    phrases = load_phrases(input_path, demo_mode=args.demo, hd_map=hd_map)

    if not phrases:
        print("❌ 생성할 한국어 문장이 없습니다.", file=sys.stderr)
        return 1

    hd_matched = sum(1 for p in phrases if p.audio_url)
    print(f"✅ 문장 로드 완료: {len(phrases)}개 표현 (HD AI 음성 매칭: {hd_matched}개)")
    print(f"🌍 생성 언어: {', '.join(l.upper() for l in active_langs)}")
    print(f"🔗 기준 도메인: {base_url}")

    # --clean 옵션: 이전 빌드에서 생성된 SEO 하위 폴더만 안전하게 초기화
    if args.clean:
        for l in SUPPORTED_LANGS:
            prefix = LANG_META[l]["prefix"]
            target_dir = project_root / prefix / "phrases" if prefix else project_root / "phrases"
            if target_dir.exists() and target_dir.is_dir():
                shutil.rmtree(target_dir)

    pages_written = 0
    for lang in active_langs:
        prefix = LANG_META[lang]["prefix"]
        hub_dir = project_root / prefix / "phrases" if prefix else project_root / "phrases"
        hub_dir.mkdir(parents=True, exist_ok=True)

        # 허브 페이지 생성
        (hub_dir / "index.html").write_text(
            render_hub_html(phrases, lang, base_url, active_langs, ga4_id=args.ga4_id, clarity_id=args.clarity_id),
            encoding="utf-8",
        )
        pages_written += 1

        # 개별 표현 페이지 생성
        for p in phrases:
            rel_list = pick_related(p, phrases, limit=6)
            detail_dir = hub_dir / p.slug
            detail_dir.mkdir(parents=True, exist_ok=True)
            (detail_dir / "index.html").write_text(
                render_phrase_detail_html(p, lang, base_url, rel_list, active_langs, ga4_id=args.ga4_id, clarity_id=args.clarity_id),
                encoding="utf-8",
            )
            pages_written += 1

    # sitemap.xml & robots.txt 생성
    sitemap_path = project_root / "sitemap.xml"
    robots_path = project_root / "robots.txt"
    sitemap_path.write_text(build_sitemap_xml(base_url, phrases, active_langs), encoding="utf-8")
    robots_path.write_text(build_robots_txt(base_url), encoding="utf-8")

    print("\n" + "=" * 72)
    print("📊 SEO 자동 생성 완료 리포트")
    print("=" * 72)
    print(f"  • 생성된 HTML 페이지 : {pages_written}개 (허브 {len(active_langs)} + 표현 {pages_written - len(active_langs)})")
    print(f"  • HD AI 오디오 연결  : {hd_matched}/{len(phrases)}개 표현")
    print(f"  • 사이트맵 생성      : {sitemap_path}")
    print(f"  • 크롤러 안내        : {robots_path}")
    print("=" * 72)
    return 0


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="BoraKorean 구글 검색 SEO 정적 페이지 자동 생성 로봇")
    parser.add_argument("--project-root", default=".", help="프로젝트 루트 경로 (기본값: .)")
    parser.add_argument("--input", "-i", default="data", help="lessons.json 폴더 또는 파일 경로 (기본값: data)")
    parser.add_argument("--manifest", "-m", default="audio/hd_manifest.json", help="HD 음성 매니페스트 경로")
    parser.add_argument("--base-url", default="https://borakorean.com", help="사이트 공식 도메인 (예: https://borakorean.com)")
    parser.add_argument("--langs", default="en,es,vi,id", help="생성할 언어 목록 (기본값: en,es,vi,id)")
    parser.add_argument("--ga4-id", default="G-H7Q00FQSHL", help="Google Analytics 4 측정 ID")
    parser.add_argument("--clarity-id", default="zzhchtkpyh", help="Microsoft Clarity 프로젝트 ID")
    parser.add_argument("--clean", action="store_true", help="기존 생성된 phrases 폴더를 정리 후 새로 생성")
    parser.add_argument("--demo", action="store_true", help="내장 샘플 커리큘럼으로 즉시 테스트 생성")
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    return run_seo_robot(args)


if __name__ == "__main__":
    sys.exit(main())
