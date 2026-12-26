#!/usr/bin/env python3
"""
===============================================================================
BoraKorean — 2단계: HD AI 한국어 음성 자동 생성 로봇 (hd_voice_robot.py)
===============================================================================
Zero-Cost PWA(borakorean.com)를 위한 무인 한국어 HD 오디오 빌드 파이프라인입니다.

주요 기능:
  1. 자동 스캔: data/*.json, 내보낸 CSV(Lessons/Words), 커스텀 파일에서 한국어 문장 자동 추출
  2. 무료 신경망 HD 음성: Microsoft Edge Neural TTS (ko-KR-SunHiNeural / InJoonNeural 등)
     - 선택 옵션(--engine openai)으로 OpenAI TTS(tts-1-hd) 전환 지원
  3. 발음 전처리: 괄호 설명, 이모지, 특수기호 등을 정제해 AI 성우가 자연스럽게 낭독
  4. 증분 빌드 캐시: 텍스트·성우·속도 해시(SHA-256)를 비교해 변경된 문장만 생성 (시간/트래픽 절약)
  5. 고속 병렬 처리: asyncio 비동기 워커 풀 + 지수 백오프 자동 재시도(Rate-Limit 방어)
  6. 매니페스트 & 웹앱 자동 연동:
     - audio/hd_manifest.json 자동 생성 (ID 매핑 + 정규화 텍스트 매핑 동시 지원)
     - --emit-bridge 옵션으로 index.html에 바로 붙이는 js/hd-audio-bridge.js 자동 생성
     - index.html의 #quiz-audio-badge(TTS → HD AI) 및 #audio-hd-count 상태 자동 갱신

설치 방법:
  pip install edge-tts

빠른 테스트 (내장 BoraKorean 샘플 문장으로 즉시 실행):
  python hd_voice_robot.py --demo --emit-bridge

실전 실행 (프로젝트 data 폴더 스캔 + 느린 버전 포함 + 브릿지 생성):
  python hd_voice_robot.py --input ./data --voice sunhi --with-slow --emit-bridge
===============================================================================
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import hashlib
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple

# ---------------------------------------------------------------------------
# 1. 상수 및 음성 프리셋 정의
# ---------------------------------------------------------------------------

VERSION = "2.0.0"

# 한국어 자연 발음 AI 성우 프리셋 (Microsoft Neural Voices — 무료, API 키 불필요)
EDGE_VOICE_PRESETS: Dict[str, str] = {
    "sunhi": "ko-KR-SunHiNeural",                 # 여성 · 밝고 또렷한 표준 서울 발음 (기본 추천)
    "injoon": "ko-KR-InJoonNeural",               # 남성 · 차분하고 안정적인 표준 서울 발음
    "hyunsu": "ko-KR-HyunsuMultilingualNeural",   # 남성 · 부드러운 다국어 신경망 톤
}

# OpenAI TTS 프리셋 (--engine openai 사용 시)
OPENAI_VOICE_PRESETS: Dict[str, str] = {
    "nova": "nova",
    "alloy": "alloy",
    "shimmer": "shimmer",
    "onyx": "onyx",
    "echo": "echo",
}

# JSON 재귀 탐색 시 한국어 학습 문장으로 인식할 필드명 화이트리스트
KOREAN_TEXT_KEYS: Set[str] = {
    "ko",
    "korean",
    "polite",
    "casual",
    "banmal",
    "phrase",
    "sentence",
    "word",
    "line",
    "prompt_ko",
    "answer_ko",
    "example_ko",
}

# JSON 탐색 시 제외할 설명/메타데이터 필드명 블랙리스트
IGNORED_KEYS: Set[str] = {
    "note",
    "notes",
    "grammar",
    "explanation",
    "desc",
    "description",
    "roman",
    "romanization",
    "en",
    "es",
    "vi",
    "id_lang",
    "meaning",
    "meaning_en",
    "meaning_es",
    "meaning_vi",
    "meaning_id",
    "credit",
    "img",
    "image",
    "url",
    "audioUrl",
    "audio_url",
    "slowAudioUrl",
}

# 한글 포함 여부 판별 정규식 (완성형 한글 가-힣)
HANGUL_RE = re.compile(r"[\uAC00-\uD7A3]")

# 이모지 및 비언어 특수문자 제거용 정규식
EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0001F1E0-\U0001F1FF"
    "]+",
    flags=re.UNICODE,
)

# 괄호 안 부가 설명 제거용 (예: "안녕하세요 (존댓말)" -> "안녕하세요")
PAREN_NOTE_RE = re.compile(r"\s*[\(\[\{（][^\)\]\}]*[\)\]\}）]\s*")

# 웹앱 텍스트 매칭용 정규화 정규식 (문장부호/공백 통일)
NORM_STRIP_RE = re.compile(r"[^\uAC00-\uD7A3a-zA-Z0-9\s]")

# ---------------------------------------------------------------------------
# 2. 내장 데모 데이터 (index.html의 기본 트랙/단어와 100% 일치)
# ---------------------------------------------------------------------------

DEMO_ITEMS: List[Dict[str, str]] = [
    {"id": "c1", "category": "cafe", "style": "polite", "ko": "아아 한 잔 주세요."},
    {"id": "c2", "category": "cafe", "style": "polite", "ko": "매장에서 먹고 갈게요."},
    {"id": "c3", "category": "cafe", "style": "polite", "ko": "덜 달게 해주세요."},
    {"id": "a1", "category": "airport", "style": "polite", "ko": "공항철도 어디서 타요?"},
    {"id": "a2", "category": "airport", "style": "polite", "ko": "유심 여기서 살 수 있어요?"},
    {"id": "k1", "category": "kpop", "style": "polite", "ko": "최애가 누구예요?"},
    {"id": "k2", "category": "kpop", "style": "polite", "ko": "컴백 너무 기대돼요!"},
    {"id": "s1", "category": "shopping", "style": "polite", "ko": "이거 얼마예요?"},
    {"id": "s2", "category": "shopping", "style": "polite", "ko": "텍스 리펀 되나요?"},
    {"id": "w1", "category": "word", "style": "polite", "ko": "안녕하세요"},
    {"id": "w2", "category": "word", "style": "polite", "ko": "아이스 아메리카노"},
    {"id": "w3", "category": "word", "style": "polite", "ko": "감사합니다"},
    {"id": "rp1", "category": "roleplay", "style": "polite", "ko": "어서 오세요! 무엇을 도와드릴까요?"},
    {"id": "rp2", "category": "roleplay", "style": "polite", "ko": "포장해 주세요."},
]


# ---------------------------------------------------------------------------
# 3. 데이터 모델
# ---------------------------------------------------------------------------

@dataclass
class VoiceTask:
    """단일 한국어 음성 생성 작업 단위"""
    item_id: str                 # 고유 ID (예: c1, c1_casual, word_001)
    raw_text: str                # 원본 텍스트
    clean_text: str              # TTS에 전달할 정제 한국어 텍스트
    norm_key: str                # 웹앱 텍스트 조회용 정규화 키
    category: str = "general"    # 트랙/카테고리 (예: cafe, kpop, word)
    style: str = "polite"        # 발화 스타일 (polite / casual / normal)
    source_file: str = "demo"    # 원본 파일 경로
    voice: str = ""              # 배정된 AI 성우 ID
    filename: str = ""           # 생성될 기본 MP3 파일명
    slow_filename: str = ""      # 느린 버전 MP3 파일명 (--with-slow 사용 시)


@dataclass
class BuildStats:
    """빌드 실행 결과 통계"""
    total_tasks: int = 0
    generated: int = 0
    cached_skipped: int = 0
    failed: int = 0
    orphans_removed: int = 0
    total_bytes: int = 0
    errors: List[str] = field(default_factory=list)


# ---------------------------------------------------------------------------
# 4. 텍스트 전처리 및 정규화 유틸리티
# ---------------------------------------------------------------------------

def has_hangul(text: str) -> bool:
    """문자열에 한글(가-힣)이 하나 이상 포함되어 있는지 확인합니다."""
    return bool(text and HANGUL_RE.search(text))


def clean_korean_for_tts(text: str) -> str:
    """
    AI 성우가 어색한 기호나 영어 설명을 읽지 않도록 문장을 정제합니다.
    예: "☕ 아아 한 잔 주세요. (Iced Americano)" -> "아아 한 잔 주세요."
    """
    cleaned = str(text or "").strip()
    cleaned = EMOJI_RE.sub(" ", cleaned)
    cleaned = PAREN_NOTE_RE.sub(" ", cleaned)
    # 슬래시로 구분된 표현은 자연스러운 쉼표로 치환 (예: "네 / 아니요" -> "네, 아니요")
    cleaned = cleaned.replace("/", ", ")
    # 마크다운 강조 기호 제거
    cleaned = re.sub(r"[*_`~#<>]", "", cleaned)
    # 중복 공백 정리
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def normalize_lookup_key(text: str) -> str:
    """
    웹앱의 speakText(text) 호출 시 문장부호 차이로 매칭이 실패하지 않도록
    일관된 정규화 키를 생성합니다. (js/hd-audio-bridge.js와 동일 알고리즘)
    """
    cleaned = clean_korean_for_tts(text)
    stripped = NORM_STRIP_RE.sub("", cleaned)
    return re.sub(r"\s+", " ", stripped).strip().lower()


def safe_slug(value: str, fallback_text: str) -> str:
    """
    GitHub Pages / Cloudflare / Safari iOS에서 URL 인코딩 문제가 생기지 않도록
    파일명을 안전한 ASCII 문자(영문/숫자/_/-)로 변환합니다.
    """
    ascii_only = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(value or "")).strip("_").lower()
    if ascii_only and len(ascii_only) <= 48:
        return ascii_only
    short_hash = hashlib.sha1(fallback_text.encode("utf-8")).hexdigest()[:12]
    prefix = ascii_only[:20] + "_" if ascii_only else "ko_"
    return f"{prefix}{short_hash}"


def compute_task_hash(clean_text: str, voice: str, rate: str, pitch: str, engine: str) -> str:
    """증분 빌드(캐시 히트) 판별을 위한 SHA-256 해시를 계산합니다."""
    payload = f"{engine}|{voice}|{rate}|{pitch}|{clean_text}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()[:16]


def to_web_path(path: Path, project_root: Path) -> str:
    """OS 경로(\\)를 웹 표준 상대 경로(./audio/hd/...)로 변환합니다."""
    try:
        rel = path.resolve().relative_to(project_root.resolve())
        return "./" + rel.as_posix()
    except ValueError:
        return path.as_posix()


# ---------------------------------------------------------------------------
# 5. BoraKorean 데이터 스캐너 (JSON / CSV / 폴더 자동 탐색)
# ---------------------------------------------------------------------------

class BoraDataScanner:
    """
    BoraKorean 프로젝트 내 JSON 커리큘럼 및 CSV 내보내기 파일에서
    음성화가 필요한 모든 한국어 표현을 자동 추출합니다.
    """

    def __init__(self) -> None:
        self.tasks: List[VoiceTask] = []
        self._seen_norm_and_style: Set[Tuple[str, str]] = set()
        self._used_ids: Set[str] = set()
        self._auto_seq = 1

    def _next_unique_id(self, base_id: str, clean_text: str) -> str:
        """중복 없는 안전한 작업 ID를 보장합니다."""
        candidate = safe_slug(base_id, clean_text)
        if candidate not in self._used_ids:
            self._used_ids.add(candidate)
            return candidate
        idx = 2
        while f"{candidate}_{idx}" in self._used_ids:
            idx += 1
        final_id = f"{candidate}_{idx}"
        self._used_ids.add(final_id)
        return final_id

    def add_phrase(
        self,
        raw_text: str,
        item_id: Optional[str] = None,
        category: str = "general",
        style: str = "polite",
        source_file: str = "unknown",
    ) -> None:
        """단일 한국어 표현을 검증·정제 후 작업 목록에 추가합니다."""
        if not isinstance(raw_text, str) or not has_hangul(raw_text):
            return

        clean_text = clean_korean_for_tts(raw_text)
        if not clean_text or not has_hangul(clean_text):
            return

        # 250자 초과의 장문 설명 텍스트는 학습용 단문/대화 발화에서 제외
        if len(clean_text) > 250:
            return

        norm_key = normalize_lookup_key(clean_text)
        if not norm_key:
            return

        dedup_key = (norm_key, style)
        if dedup_key in self._seen_norm_and_style:
            return
        self._seen_norm_and_style.add(dedup_key)

        if not item_id:
            item_id = f"{category}_{self._auto_seq:04d}"
            self._auto_seq += 1
        elif style == "casual" and not str(item_id).endswith("_casual"):
            item_id = f"{item_id}_casual"

        unique_id = self._next_unique_id(item_id, clean_text)
        self.tasks.append(
            VoiceTask(
                item_id=unique_id,
                raw_text=raw_text.strip(),
                clean_text=clean_text,
                norm_key=norm_key,
                category=category,
                style=style,
                source_file=source_file,
            )
        )

    def scan_json_node(
        self,
        node: Any,
        source_file: str,
        category_hint: str = "general",
        parent_id: Optional[str] = None,
    ) -> None:
        """
        임의 깊이의 JSON 트리(레슨, 단어장, 롤플레이, 사진 핫스팟 등)를
        재귀적으로 순회하며 한국어 표현을 추출합니다.
        """
        if isinstance(node, list):
            for idx, child in enumerate(node):
                child_id = f"{parent_id}_{idx + 1}" if parent_id else None
                self.scan_json_node(child, source_file, category_hint, child_id)
            return

        if not isinstance(node, dict):
            return

        # 현재 객체의 ID와 카테고리 단서 추출
        node_id = node.get("id") or node.get("lessonId") or node.get("code") or parent_id
        node_cat = (
            node.get("category")
            or node.get("track")
            or node.get("cat")
            or category_hint
        )
        if not isinstance(node_cat, str):
            node_cat = category_hint

        for key, value in node.items():
            key_lower = str(key).lower()
            if key in IGNORED_KEYS or key_lower in IGNORED_KEYS:
                continue

            if isinstance(value, str):
                if key_lower in KOREAN_TEXT_KEYS:
                    style = "casual" if key_lower in {"casual", "banmal"} else "polite"
                    self.add_phrase(
                        raw_text=value,
                        item_id=str(node_id) if node_id else None,
                        category=node_cat,
                        style=style,
                        source_file=source_file,
                    )
            elif isinstance(value, (dict, list)):
                next_cat = key_lower if key_lower not in {"items", "lessons", "words", "spots", "lines", "choices", "data"} else node_cat
                self.scan_json_node(
                    value,
                    source_file=source_file,
                    category_hint=next_cat,
                    parent_id=str(node_id) if node_id else None,
                )

    def scan_json_file(self, path: Path) -> None:
        """JSON 파일 하나를 읽어 한국어 표현을 추출합니다."""
        try:
            with path.open("r", encoding="utf-8-sig") as f:
                data = json.load(f)
            self.scan_json_node(data, source_file=str(path), category_hint=path.stem)
        except Exception as exc:
            print(f"[경고] JSON 파싱 실패 ({path}): {exc}", file=sys.stderr)

    def scan_csv_file(self, path: Path) -> None:
        """BoraKorean 관리자 콘솔에서 내보낸 Lessons/Words CSV 파일을 읽습니다."""
        try:
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                reader = csv.DictReader(f)
                if not reader.fieldnames:
                    return
                for row_idx, row in enumerate(reader, start=1):
                    row_id = row.get("id") or row.get("ID") or f"{path.stem}_{row_idx:04d}"
                    cat = row.get("category") or row.get("track") or row.get("cat") or path.stem
                    for col, val in row.items():
                        if not col or not val:
                            continue
                        col_lower = col.strip().lower()
                        if col_lower in KOREAN_TEXT_KEYS:
                            style = "casual" if col_lower in {"casual", "banmal"} else "polite"
                            self.add_phrase(
                                raw_text=val,
                                item_id=row_id,
                                category=cat,
                                style=style,
                                source_file=str(path),
                            )
        except Exception as exc:
            print(f"[경고] CSV 파싱 실패 ({path}): {exc}", file=sys.stderr)

    def scan_paths(self, paths: Sequence[Path], manifest_path: Path) -> List[VoiceTask]:
        """지정된 파일/폴더 목록을 모두 스캔하여 VoiceTask 리스트를 반환합니다."""
        resolved_manifest = manifest_path.resolve()
        for raw_path in paths:
            if not raw_path.exists():
                print(f"[경고] 경로를 찾을 수 없어 건너뜁니다: {raw_path}", file=sys.stderr)
                continue

            if raw_path.is_file():
                if raw_path.resolve() == resolved_manifest:
                    continue
                if raw_path.suffix.lower() == ".json":
                    self.scan_json_file(raw_path)
                elif raw_path.suffix.lower() == ".csv":
                    self.scan_csv_file(raw_path)
            elif raw_path.is_dir():
                for child in sorted(raw_path.rglob("*")):
                    if not child.is_file():
                        continue
                    if child.resolve() == resolved_manifest:
                        continue
                    # 빌드 산출물/숨김 폴더/node_modules 제외
                    if any(part.startswith(".") or part in {"node_modules", "dist", "audio"} for part in child.parts):
                        continue
                    ext = child.suffix.lower()
                    if ext == ".json" and child.name not in {"package.json", "package-lock.json", "tsconfig.json"}:
                        self.scan_json_file(child)
                    elif ext == ".csv":
                        self.scan_csv_file(child)
        return self.tasks

    def load_demo_items(self) -> List[VoiceTask]:
        """내장 데모 커리큘럼을 로드합니다."""
        for item in DEMO_ITEMS:
            self.add_phrase(
                raw_text=item["ko"],
                item_id=item["id"],
                category=item["category"],
                style=item["style"],
                source_file="built-in-demo",
            )
        return self.tasks


# ---------------------------------------------------------------------------
# 6. AI 음성 합성 엔진 (Edge Neural TTS / OpenAI TTS)
# ---------------------------------------------------------------------------

class BaseTtsEngine:
    """TTS 엔진 추상 인터페이스"""
    name: str = "base"

    async def synthesize(self, text: str, voice: str, rate: str, pitch: str, output_path: Path) -> None:
        raise NotImplementedError


class EdgeNeuralTtsEngine(BaseTtsEngine):
    """
    무료 고품질 Microsoft Azure Neural TTS 엔진 (edge-tts 기반).
    API 키나 과금 없이 스튜디오급 한국어 성우(SunHi / InJoon) 음성을 MP3로 생성합니다.
    """
    name = "edge-neural"

    def __init__(self) -> None:
        try:
            import edge_tts  # type: ignore
            self._edge_tts = edge_tts
        except ImportError as exc:
            raise RuntimeError(
                "edge-tts 패키지가 설치되어 있지 않습니다.\n"
                "터미널에서 아래 명령어로 설치한 뒤 다시 실행해 주세요:\n\n"
                "    pip install edge-tts\n"
            ) from exc

    async def synthesize(self, text: str, voice: str, rate: str, pitch: str, output_path: Path) -> None:
        temp_path = output_path.with_suffix(".tmp.mp3")
        try:
            communicate = self._edge_tts.Communicate(
                text=text,
                voice=voice,
                rate=rate,
                pitch=pitch,
            )
            await communicate.save(str(temp_path))
            if not temp_path.exists() or temp_path.stat().st_size < 256:
                raise RuntimeError("생성된 오디오 파일이 비어 있거나 손상되었습니다.")
            temp_path.replace(output_path)
        except Exception:
            if temp_path.exists():
                temp_path.unlink(missing_ok=True)
            raise


class OpenAiTtsEngine(BaseTtsEngine):
    """
    선택형 OpenAI TTS 엔진 (외부 라이브러리 없이 표준 urllib 사용).
    환경변수 OPENAI_API_KEY가 설정되어 있어야 합니다.
    """
    name = "openai-tts"

    def __init__(self, model: str = "tts-1-hd") -> None:
        self.api_key = os.environ.get("OPENAI_API_KEY", "").strip()
        if not self.api_key:
            raise RuntimeError(
                "OPENAI_API_KEY 환경변수가 설정되어 있지 않습니다.\n"
                "무료 엔진(--engine edge)을 사용하거나 OPENAI_API_KEY를 설정해 주세요."
            )
        self.model = model

    def _sync_call(self, text: str, voice: str, speed: float, output_path: Path) -> None:
        url = "https://api.openai.com/v1/audio/speech"
        payload = json.dumps(
            {
                "model": self.model,
                "input": text,
                "voice": voice,
                "response_format": "mp3",
                "speed": max(0.5, min(2.0, speed)),
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            url=url,
            data=payload,
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        temp_path = output_path.with_suffix(".tmp.mp3")
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                audio_bytes = resp.read()
            if len(audio_bytes) < 256:
                raise RuntimeError("OpenAI API 응답 오디오 크기가 비정상적입니다.")
            temp_path.write_bytes(audio_bytes)
            temp_path.replace(output_path)
        except urllib.error.HTTPError as http_err:
            err_body = http_err.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"OpenAI HTTP {http_err.code}: {err_body}") from http_err
        except Exception:
            if temp_path.exists():
                temp_path.unlink(missing_ok=True)
            raise

    async def synthesize(self, text: str, voice: str, rate: str, pitch: str, output_path: Path) -> None:
        # "+0%" / "-30%" 문자열을 배속 실수(1.0 / 0.7)로 변환
        pct = 0
        m = re.match(r"^([+-]?\d+)%$", rate.strip())
        if m:
            pct = int(m.group(1))
        speed = round(1.0 + (pct / 100.0), 2)
        await asyncio.to_thread(self._sync_call, text, voice, speed, output_path)


# ---------------------------------------------------------------------------
# 7. 성우 배정기 & 비동기 로봇 오케스트레이터
# ---------------------------------------------------------------------------

def resolve_voice(voice_arg: str, engine_name: str, task_index: int) -> str:
    """
    --voice 인자를 실제 엔진 성우 ID로 변환합니다.
    'alternate' 지정 시 여성(SunHi)과 남성(InJoon)을 자연스럽게 번갈아 배정합니다.
    """
    key = voice_arg.strip().lower()
    if engine_name == "openai":
        if key == "alternate":
            return "nova" if task_index % 2 == 0 else "onyx"
        return OPENAI_VOICE_PRESETS.get(key, voice_arg if voice_arg in OPENAI_VOICE_PRESETS.values() else "nova")

    if key == "alternate":
        return EDGE_VOICE_PRESETS["sunhi"] if task_index % 2 == 0 else EDGE_VOICE_PRESETS["injoon"]
    return EDGE_VOICE_PRESETS.get(key, voice_arg)


def load_existing_manifest(manifest_path: Path) -> Dict[str, Any]:
    """기존 hd_manifest.json이 있으면 로드하여 증분 캐시에 활용합니다."""
    if not manifest_path.exists():
        return {}
    try:
        with manifest_path.open("r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except Exception:
        return {}


async def synthesize_with_retry(
    engine: BaseTtsEngine,
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    output_path: Path,
    max_retries: int = 3,
) -> None:
    """일시적 네트워크 오류나 API 속도 제한에 대비해 지수 백오프로 재시도합니다."""
    last_err: Optional[Exception] = None
    for attempt in range(1, max_retries + 1):
        try:
            await engine.synthesize(text=text, voice=voice, rate=rate, pitch=pitch, output_path=output_path)
            return
        except Exception as exc:
            last_err = exc
            if attempt < max_retries:
                wait_sec = 1.2 * (2 ** (attempt - 1))
                await asyncio.sleep(wait_sec)
    raise RuntimeError(f"{max_retries}회 재시도 후 실패: {last_err}")


async def run_voice_robot(args: argparse.Namespace) -> int:
    """HD AI 음성 생성 로봇 메인 실행 루프"""
    started_at = time.perf_counter()
    project_root = Path(args.project_root).resolve()
    output_dir = (project_root / args.output_dir).resolve()
    manifest_path = (project_root / args.manifest).resolve()

    print("=" * 72)
    print(f"🎙️  BoraKorean HD AI 한국어 음성 자동 생성 로봇 v{VERSION}")
    print("=" * 72)

    # 1) 데이터 스캔
    scanner = BoraDataScanner()
    if args.demo:
        print("📦 모드: 내장 데모 커리큘럼 (--demo)")
        tasks = scanner.load_demo_items()
    else:
        input_paths = [Path(p) for p in args.input] if args.input else [project_root / "data"]
        print(f"🔍 스캔 경로: {', '.join(str(p) for p in input_paths)}")
        tasks = scanner.scan_paths(input_paths, manifest_path=manifest_path)

    if not tasks:
        print("\n⚠️  추출된 한국어 문장이 없습니다.")
        print("   - ./data 폴더에 JSON/CSV 파일이 있는지 확인하거나")
        print("   - 즉시 테스트하려면 `python hd_voice_robot.py --demo --emit-bridge` 를 실행해 보세요.")
        return 1

    # 성우 및 출력 파일명 배정
    for idx, task in enumerate(tasks):
        task.voice = resolve_voice(args.voice, args.engine, idx)
        task.filename = f"{task.item_id}.mp3"
        if args.with_slow:
            task.slow_filename = f"{task.item_id}_slow.mp3"

    print(f"✅ 추출 완료: 총 {len(tasks)}개 한국어 표현")
    print(f"⚙️  엔진: {args.engine} | 성우 설정: {args.voice} | 느린 버전(0.7x): {'ON' if args.with_slow else 'OFF'}")
    print(f"📁 출력 폴더: {output_dir}")

    # --dry-run 모드: 실제 파일 생성 없이 목록 미리보기만 출력
    if args.dry_run:
        print("\n🧪 [DRY-RUN] 아래 항목들이 생성 대상입니다 (최대 30개 표시):")
        for t in tasks[:30]:
            print(f"   - [{t.item_id}] ({t.voice}) {t.clean_text} -> {t.filename}")
        if len(tasks) > 30:
            print(f"   ... 외 {len(tasks) - 30}개")
        if args.emit_bridge:
            print(f"🧪 [DRY-RUN] 브릿지 스크립트 예정 위치: {project_root / args.bridge_path}")
        return 0

    # 2) 엔진 초기화
    try:
        engine: BaseTtsEngine = (
            OpenAiTtsEngine(model=args.openai_model)
            if args.engine == "openai"
            else EdgeNeuralTtsEngine()
        )
    except RuntimeError as exc:
        print(f"\n❌ 엔진 초기화 실패:\n{exc}", file=sys.stderr)
        return 2

    output_dir.mkdir(parents=True, exist_ok=True)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)

    prev_manifest = load_existing_manifest(manifest_path)
    prev_items: Dict[str, Any] = prev_manifest.get("items", {}) if isinstance(prev_manifest.get("items"), dict) else {}

    # 3) 비동기 병렬 생성 실행
    sem = asyncio.Semaphore(max(1, args.concurrency))
    stats = BuildStats(total_tasks=len(tasks) * (2 if args.with_slow else 1))
    manifest_items: Dict[str, Dict[str, Any]] = {}
    manifest_by_text: Dict[str, Dict[str, Any]] = {}
    active_filenames: Set[str] = set()
    completed_counter = 0

    async def process_single_task(task: VoiceTask) -> None:
        nonlocal completed_counter

        # 기본 속도(1.0x)와 선택형 느린 속도(0.7x, -30%) 리스트 구성
        variants: List[Tuple[str, str, str]] = [("normal", task.filename, args.rate)]
        if args.with_slow and task.slow_filename:
            variants.append(("slow", task.slow_filename, "-30%"))

        prev_entry = prev_items.get(task.item_id, {}) if isinstance(prev_items.get(task.item_id), dict) else {}
        entry_record: Dict[str, Any] = {
            "id": task.item_id,
            "ko": task.clean_text,
            "norm": task.norm_key,
            "category": task.category,
            "style": task.style,
            "voice": task.voice,
            "engine": engine.name,
            "url": "",
            "hash": "",
        }

        for kind, fname, rate_val in variants:
            active_filenames.add(fname)
            out_file = output_dir / fname
            web_url = to_web_path(out_file, project_root)
            task_hash = compute_task_hash(task.clean_text, task.voice, rate_val, args.pitch, engine.name)

            prev_hash = prev_entry.get("hash") if kind == "normal" else prev_entry.get("slowHash")
            is_cached = (not args.force) and out_file.exists() and out_file.stat().st_size > 256 and (prev_hash == task_hash)

            async with sem:
                if is_cached:
                    stats.cached_skipped += 1
                    status_tag = "SKIP"
                else:
                    try:
                        await synthesize_with_retry(
                            engine=engine,
                            text=task.clean_text,
                            voice=task.voice,
                            rate=rate_val,
                            pitch=args.pitch,
                            output_path=out_file,
                        )
                        stats.generated += 1
                        status_tag = "NEW "
                    except Exception as exc:
                        stats.failed += 1
                        err_msg = f"[{task.item_id}:{kind}] '{task.clean_text}' -> {exc}"
                        stats.errors.append(err_msg)
                        status_tag = "FAIL"
                        web_url = ""

                completed_counter += 1
                pct = int((completed_counter / max(1, stats.total_tasks)) * 100)
                preview_txt = task.clean_text if len(task.clean_text) <= 22 else task.clean_text[:21] + "…"
                print(f"  [{pct:3d}%] {status_tag} | {fname:<24} | {preview_txt}")

            if web_url and out_file.exists():
                stats.total_bytes += out_file.stat().st_size
                if kind == "normal":
                    entry_record["url"] = web_url
                    entry_record["hash"] = task_hash
                else:
                    entry_record["slowUrl"] = web_url
                    entry_record["slowHash"] = task_hash

        if entry_record["url"]:
            manifest_items[task.item_id] = entry_record
            # 텍스트 직접 조회용 맵 등록 (index.html의 speakText() 자동 연동 핵심)
            text_entry: Dict[str, Any] = {
                "id": task.item_id,
                "url": entry_record["url"],
                "voice": task.voice,
            }
            if entry_record.get("slowUrl"):
                text_entry["slowUrl"] = entry_record["slowUrl"]
            manifest_by_text[task.norm_key] = text_entry

    await asyncio.gather(*(process_single_task(t) for t in tasks))

    # 4) 고아 MP3 정리 (--clean 옵션)
    if args.clean:
        for mp3_file in output_dir.glob("*.mp3"):
            if mp3_file.name not in active_filenames:
                try:
                    mp3_file.unlink()
                    stats.orphans_removed += 1
                except Exception as exc:
                    stats.errors.append(f"고아 파일 삭제 실패 ({mp3_file.name}): {exc}")

    # 5) hd_manifest.json 저장
    manifest_payload = {
        "version": VERSION,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "engine": engine.name,
        "defaultVoice": resolve_voice(args.voice, args.engine, 0),
        "count": len(manifest_items),
        "hasSlowVariants": bool(args.with_slow),
        "items": manifest_items,
        "byText": manifest_by_text,
    }
    manifest_path.write_text(json.dumps(manifest_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # 6) 선택형: 원본 JSON에 audioUrl 직접 주입 (--inject-json)
    if args.inject_json and not args.demo:
        injected_files = inject_audio_urls_to_json(args.input or [str(project_root / "data")], manifest_by_text, manifest_path)
        print(f"💉 JSON audioUrl 자동 주입 완료: {injected_files}개 파일 업데이트 (.bak 백업 보관)")

    # 7) 선택형: 웹앱 즉시 연동 브릿지 스크립트 생성 (--emit-bridge)
    if args.emit_bridge:
        bridge_file = (project_root / args.bridge_path).resolve()
        emit_web_audio_bridge(bridge_file, to_web_path(manifest_path, project_root))
        print(f"🔌 웹앱 연동 브릿지 생성 완료: {bridge_file}")

    # 8) 최종 리포트 출력
    elapsed = time.perf_counter() - started_at
    total_mb = stats.total_bytes / (1024 * 1024)
    print("\n" + "=" * 72)
    print("📊 HD AI 음성 자동 생성 완료 리포트")
    print("=" * 72)
    print(f"  • 신규 생성 : {stats.generated}개")
    print(f"  • 캐시 유지 : {stats.cached_skipped}개 (변경 없음 — 자동 건너뜀)")
    print(f"  • 실패 항목 : {stats.failed}개")
    if args.clean:
        print(f"  • 정리된 파일: {stats.orphans_removed}개")
    print(f"  • 총 용량   : {total_mb:.2f} MB")
    print(f"  • 소요 시간 : {elapsed:.1f}초")
    print(f"  • 매니페스트: {manifest_path}")
    print("=" * 72)

    if stats.errors:
        print("\n⚠️  오류 상세 내역:")
        for err in stats.errors[:10]:
            print(f"  - {err}")
        if len(stats.errors) > 10:
            print(f"  ... 외 {len(stats.errors) - 10}건")
        return 1

    return 0


# ---------------------------------------------------------------------------
# 8. 원본 JSON audioUrl 주입기 (안전 백업 포함)
# ---------------------------------------------------------------------------

def _inject_recursive(node: Any, by_text: Dict[str, Dict[str, Any]]) -> bool:
    """JSON 객체에 일치하는 한국어 문장이 있으면 audioUrl / slowAudioUrl을 주입합니다."""
    changed = False
    if isinstance(node, list):
        for child in node:
            if _inject_recursive(child, by_text):
                changed = True
        return changed

    if isinstance(node, dict):
        for key in ("ko", "korean", "phrase", "word", "polite"):
            val = node.get(key)
            if isinstance(val, str) and has_hangul(val):
                match = by_text.get(normalize_lookup_key(val))
                if match:
                    if node.get("audioUrl") != match["url"]:
                        node["audioUrl"] = match["url"]
                        changed = True
                    if match.get("slowUrl") and node.get("slowAudioUrl") != match["slowUrl"]:
                        node["slowAudioUrl"] = match["slowUrl"]
                        changed = True
                break
        for val in node.values():
            if isinstance(val, (dict, list)):
                if _inject_recursive(val, by_text):
                    changed = True
    return changed


def inject_audio_urls_to_json(
    input_strs: Sequence[str],
    by_text: Dict[str, Dict[str, Any]],
    manifest_path: Path,
) -> int:
    """대상 JSON 파일들에 .bak 백업을 남긴 뒤 audioUrl 필드를 안전하게 주입합니다."""
    updated_count = 0
    resolved_manifest = manifest_path.resolve()
    json_files: List[Path] = []

    for s in input_strs:
        p = Path(s)
        if p.is_file() and p.suffix.lower() == ".json":
            json_files.append(p)
        elif p.is_dir():
            json_files.extend(p.rglob("*.json"))

    for jf in json_files:
        if jf.resolve() == resolved_manifest or jf.name in {"package.json", "package-lock.json"}:
            continue
        try:
            data = json.loads(jf.read_text(encoding="utf-8-sig"))
            if _inject_recursive(data, by_text):
                backup_path = jf.with_suffix(jf.suffix + ".bak")
                shutil.copy2(jf, backup_path)
                jf.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
                updated_count += 1
        except Exception as exc:
            print(f"[경고] JSON 주입 건너뜀 ({jf}): {exc}", file=sys.stderr)
    return updated_count


# ---------------------------------------------------------------------------
# 9. BoraKorean 웹앱 자동 연동 브릿지(js/hd-audio-bridge.js) 생성기
# ---------------------------------------------------------------------------

def emit_web_audio_bridge(bridge_path: Path, manifest_web_url: str) -> None:
    """
    index.html의 <script src="./js/tools.js"></script> 바로 아래에
    <script src="./js/hd-audio-bridge.js"></script> 한 줄만 추가하면
    기존 앱을 수정하지 않고도 HD AI 음성과 UI 배지가 즉시 동작하도록 브릿지 파일을 생성합니다.
    """
    bridge_path.parent.mkdir(parents=True, exist_ok=True)
    js_code = f"""/**
 * BoraKorean — HD AI Audio Bridge (자동 생성됨 by hd_voice_robot.py v{VERSION})
 * index.html의 ./js/tools.js 아래에 <script src="./js/hd-audio-bridge.js"></script> 를 추가하세요.
 * - audio/hd_manifest.json을 로드해 window.speakText() 호출을 HD MP3로 자동 업그레이드합니다.
 * - 오프라인이거나 미등록 문장은 기존 Web Speech API(ko-KR TTS)로 자동 폴백합니다.
 * - index.html의 #quiz-audio-badge 및 관리자 콘솔 #audio-hd-count 상태를 실시간 갱신합니다.
 */
(function initBoraHdAudioBridge() {{
  const MANIFEST_URL = {json.dumps(manifest_web_url)};
  let manifest = null;
  let activeAudio = null;
  let origSpeakText = null;

  function cleanAndNormalize(text) {{
    try {{
      let s = String(text || '').trim();
      s = s.replace(/[\\u{{1F300}}-\\u{{1FAFF}}\\u{{2600}}-\\u{{27BF}}]/gu, ' ');
      s = s.replace(/\\s*[\\(\\[\\{{（][^\\)\\]\\}}]*[\\)\\]\\}}）]\\s*/g, ' ');
      s = s.replace(/\\//g, ', ').replace(/[*_`~#<>]/g, '');
      s = s.replace(/[^\\uAC00-\\uD7A3a-zA-Z0-9\\s]/g, '');
      return s.replace(/\\s+/g, ' ').trim().toLowerCase();
    }} catch (e) {{
      return String(text || '').trim().toLowerCase();
    }}
  }}

  function findHdEntry(text) {{
    if (!manifest || !manifest.byText) return null;
    const key = cleanAndNormalize(text);
    return manifest.byText[key] || null;
  }}

  function updateConsoleAndBadge() {{
    try {{
      if (!manifest) return;
      const count = manifest.count || Object.keys(manifest.items || {{}}).length;
      const voiceNameEl = document.getElementById('audio-voice-name');
      if (voiceNameEl) {{
        voiceNameEl.textContent = '🎙️ HD AI: ' + (manifest.defaultVoice || 'ko-KR-SunHiNeural');
      }}
      const hdCountEl = document.getElementById('audio-hd-count');
      if (hdCountEl) {{
        const cur = hdCountEl.textContent || 'HD: 0';
        hdCountEl.textContent = cur.replace(/HD:\\s*\\d+/, 'HD: ' + count);
        hdCountEl.classList.remove('bg-bora-100', 'text-bora-700');
        hdCountEl.classList.add('bg-emerald-100', 'text-emerald-700');
      }}
      refreshQuizAudioBadge();
    }} catch (e) {{}}
  }}

  function refreshQuizAudioBadge() {{
    try {{
      const badge = document.getElementById('quiz-audio-badge');
      const koEl = document.getElementById('quiz-korean');
      if (!badge || !koEl) return;
      const entry = findHdEntry(koEl.textContent);
      if (entry) {{
        badge.textContent = 'HD AI';
        badge.className = 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200';
      }} else {{
        badge.textContent = 'TTS';
        badge.className = 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-600';
      }}
    }} catch (e) {{}}
  }}

  function stopActiveAudio() {{
    try {{
      if (activeAudio) {{
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
      }}
    }} catch (e) {{}}
  }}

  function fallbackSpeak(text, rate) {{
    if (typeof origSpeakText === 'function') {{
      return origSpeakText(text, rate);
    }}
    try {{
      if ('speechSynthesis' in window) {{
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = rate || 1;
        window.speechSynthesis.speak(u);
      }}
    }} catch (e) {{}}
  }}

  function hookSpeakText() {{
    if (window.speakText && window.speakText.__boraHdWrapped) return;
    origSpeakText = typeof window.speakText === 'function' ? window.speakText : null;

    const wrapped = function (text, rate = 1) {{
      const entry = findHdEntry(text);
      if (!entry) {{
        return fallbackSpeak(text, rate);
      }}

      stopActiveAudio();
      try {{
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      }} catch (e) {{}}

      // 느린 전용 MP3가 있고 요청 배속이 0.75 이하이면 원음 느린 파일 우선 재생
      const useSlowFile = Boolean(entry.slowUrl && Number(rate) <= 0.75);
      const src = useSlowFile ? entry.slowUrl : entry.url;
      const audio = new Audio(src);
      audio.playbackRate = useSlowFile ? 1.0 : Math.max(0.5, Math.min(1.5, Number(rate) || 1));
      activeAudio = audio;

      audio.addEventListener('error', () => {{
        fallbackSpeak(text, rate);
      }}, {{ once: true }});

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {{
        playPromise.catch(() => fallbackSpeak(text, rate));
      }}
    }};

    wrapped.__boraHdWrapped = true;
    window.speakText = wrapped;
    window.BoraHdAudio = {{
      hasHd: (text) => Boolean(findHdEntry(text)),
      getManifest: () => manifest,
      refreshBadge: refreshQuizAudioBadge,
      stop: stopActiveAudio,
    }};
  }}

  async function boot() {{
    hookSpeakText();
    // 퀴즈 문장이 바뀔 때마다 HD AI / TTS 배지 자동 갱신
    const koEl = document.getElementById('quiz-korean');
    if (koEl && typeof MutationObserver !== 'undefined') {{
      new MutationObserver(refreshQuizAudioBadge).observe(koEl, {{ childList: true, characterData: true, subtree: true }});
    }}

    try {{
      const res = await fetch(MANIFEST_URL, {{ cache: 'no-cache' }});
      if (!res.ok) return;
      manifest = await res.json();
      updateConsoleAndBadge();
    }} catch (e) {{
      // 로컬 file:// 또는 매니페스트 미생성 환경에서는 조용히 기본 TTS 유지
    }}
  }}

  if (document.readyState === 'loading') {{
    document.addEventListener('DOMContentLoaded', boot);
  }} else {{
    boot();
  }}
}})();
"""
    bridge_path.write_text(js_code, encoding="utf-8")


# ---------------------------------------------------------------------------
# 10. CLI 인자 파서 및 진입점
# ---------------------------------------------------------------------------

def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="hd_voice_robot.py",
        description="BoraKorean 2단계: HD AI 한국어 음성 자동 생성 로봇",
        formatter_class=argparse.RawTextHelpFormatter,
    )
    parser.add_argument(
        "--input", "-i",
        nargs="+",
        default=None,
        help="스캔할 JSON/CSV 파일 또는 폴더 경로 (기본값: ./data)",
    )
    parser.add_argument(
        "--project-root",
        default=".",
        help="BoraKorean 프로젝트 루트 경로 (기본값: 현재 디렉터리)",
    )
    parser.add_argument(
        "--output-dir", "-o",
        default="audio/hd",
        help="생성된 MP3 파일을 저장할 상대 경로 (기본값: audio/hd)",
    )
    parser.add_argument(
        "--manifest", "-m",
        default="audio/hd_manifest.json",
        help="생성될 매니페스트 JSON 경로 (기본값: audio/hd_manifest.json)",
    )
    parser.add_argument(
        "--engine",
        choices=["edge", "openai"],
        default="edge",
        help="TTS 엔진 선택: edge(무료 신경망 기본값) 또는 openai(유료 API)",
    )
    parser.add_argument(
        "--voice", "-v",
        default="sunhi",
        help=(
            "성우 선택:\n"
            "  edge   : sunhi(여성 표준, 기본), injoon(남성 표준), hyunsu, alternate(남녀 교차)\n"
            "  openai : nova, alloy, shimmer, onyx, echo, alternate"
        ),
    )
    parser.add_argument(
        "--openai-model",
        default="tts-1-hd",
        help="OpenAI 엔진 사용 시 모델명 (기본값: tts-1-hd)",
    )
    parser.add_argument(
        "--rate",
        default="+0%",
        help="기본 발화 속도 (예: +0%%, -10%%, +5%%)",
    )
    parser.add_argument(
        "--pitch",
        default="+0Hz",
        help="음높이 미세 조정 (Edge 엔진 전용, 기본값: +0Hz)",
    )
    parser.add_argument(
        "--with-slow",
        action="store_true",
        help="초보자 듣기용 자연스러운 느린 버전(-30%%, *_slow.mp3)도 함께 생성",
    )
    parser.add_argument(
        "--concurrency", "-c",
        type=int,
        default=4,
        help="동시 생성 워커 수 (기본값: 4, 너무 높이면 속도 제한 발생 가능)",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="기존 캐시된 MP3도 모두 무시하고 강제 재생성",
    )
    parser.add_argument(
        "--clean",
        action="store_true",
        help="현재 커리큘럼에서 삭제된 고아 MP3 파일을 자동 정리",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="실제 MP3를 생성하지 않고 스캔된 문장 목록만 미리 확인",
    )
    parser.add_argument(
        "--demo",
        action="store_true",
        help="내장된 BoraKorean 샘플 문장 14개로 즉시 동작 테스트",
    )
    parser.add_argument(
        "--emit-bridge",
        action="store_true",
        help="index.html에 바로 연결할 수 있는 ./js/hd-audio-bridge.js 자동 생성",
    )
    parser.add_argument(
        "--bridge-path",
        default="js/hd-audio-bridge.js",
        help="--emit-bridge로 생성할 JS 파일 경로 (기본값: js/hd-audio-bridge.js)",
    )
    parser.add_argument(
        "--inject-json",
        action="store_true",
        help="원본 JSON 파일에 audioUrl 필드를 자동 주입 (.bak 백업 자동 생성)",
    )
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    try:
        return asyncio.run(run_voice_robot(args))
    except KeyboardInterrupt:
        print("\n🛑 사용자에 의해 작업이 중단되었습니다.")
        return 130


if __name__ == "__main__":
    sys.exit(main())