"""アプリ設定。環境変数（または stock-tool/.env）から読み込む。"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
FRONTEND_DIR = BASE_DIR / "frontend"


def _load_dotenv(path: Path) -> None:
    """依存を増やさないための簡易 .env ローダー（既存の環境変数を優先）。"""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


_load_dotenv(BASE_DIR / ".env")

# 既定の監視銘柄（コード: 銘柄名）
DEFAULT_WATCHLIST: dict[str, str] = {
    "7203": "トヨタ自動車",
    "6758": "ソニーグループ",
    "9984": "ソフトバンクグループ",
    "8306": "三菱UFJフィナンシャル・グループ",
    "9432": "日本電信電話",
    "6861": "キーエンス",
    "8035": "東京エレクトロン",
    "4063": "信越化学工業",
    "9983": "ファーストリテイリング",
    "7974": "任天堂",
}


def _env_bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


@dataclass
class Settings:
    data_mode: str = field(default_factory=lambda: os.getenv("DATA_MODE", "live"))
    watchlist: list[str] = field(default_factory=lambda: [
        c.strip() for c in os.getenv("WATCHLIST", ",".join(DEFAULT_WATCHLIST)).split(",") if c.strip()
    ])
    bb_period: int = field(default_factory=lambda: int(os.getenv("BB_PERIOD", "20")))
    bb_sigma: float = field(default_factory=lambda: float(os.getenv("BB_SIGMA", "2.0")))
    bb_alert_threshold: float = field(default_factory=lambda: float(os.getenv("BB_ALERT_THRESHOLD", "0.9")))
    price_interval: int = field(default_factory=lambda: int(os.getenv("PRICE_INTERVAL", "60")))
    news_interval: int = field(default_factory=lambda: int(os.getenv("NEWS_INTERVAL", "600")))
    broker: str = field(default_factory=lambda: os.getenv("BROKER", "paper"))
    autotrade_enabled: bool = field(default_factory=lambda: _env_bool("AUTOTRADE_ENABLED", False))
    autotrade_max_order_jpy: int = field(default_factory=lambda: int(os.getenv("AUTOTRADE_MAX_ORDER_JPY", "300000")))
    autotrade_max_daily_orders: int = field(default_factory=lambda: int(os.getenv("AUTOTRADE_MAX_DAILY_ORDERS", "5")))

    # 全銘柄データを自動更新する（起動時・大引け後）。false なら画面のボタンで手動更新
    universe_auto: bool = field(default_factory=lambda: _env_bool("UNIVERSE_AUTO", True))

    @property
    def is_demo(self) -> bool:
        return self.data_mode.lower() == "demo"


settings = Settings()
DATA_DIR.mkdir(exist_ok=True)
