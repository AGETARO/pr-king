"""証券会社への発注インターフェース。

- PaperBroker : 模擬売買（既定）。現在値で即時約定したものとして data/paper_account.json に保存。
- SBIBroker   : SBI証券用の雛形。SBI証券は個人向けの公式発注APIを公開していないため、
                実装する場合はブラウザ自動操作（Playwright 等）になる。利用規約・
                二段階認証・取引パスワードの扱いを確認したうえで実装すること。

どちらも Broker を継承しているので、自動売買側は BROKER 設定を切り替えるだけで使える。
"""
from __future__ import annotations

import copy
import datetime as dt
import json
import threading
import uuid
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass, field

from ..config import DATA_DIR, settings

LOT_SIZE = 100  # 東証の売買単位（単元株）


@dataclass
class Order:
    code: str
    side: str            # "buy" / "sell"
    quantity: int        # 株数（100株単位）
    order_type: str = "market"   # "market"（成行） / "limit"（指値）
    limit_price: float | None = None
    account: str = "tokutei"     # 特定口座 / "nisa" など
    reason: str = ""             # 発注理由（自動売買のシグナルなど）
    id: str = field(default_factory=lambda: uuid.uuid4().hex[:12])
    created_at: str = field(default_factory=lambda: dt.datetime.now().isoformat(timespec="seconds"))
    status: str = "new"          # new / filled / rejected / cancelled / pending
    filled_price: float | None = None
    message: str = ""

    def validate(self) -> None:
        if self.side not in ("buy", "sell"):
            raise ValueError("side は buy か sell")
        if self.quantity <= 0 or self.quantity % LOT_SIZE:
            raise ValueError(f"数量は {LOT_SIZE} 株単位で指定してください")
        if self.order_type == "limit" and not self.limit_price:
            raise ValueError("指値注文には limit_price が必要です")


class Broker(ABC):
    name = "base"

    @abstractmethod
    def place_order(self, order: Order, market_price: float) -> Order: ...

    @abstractmethod
    def account(self) -> dict: ...

    @abstractmethod
    def orders(self) -> list[dict]: ...


class PaperBroker(Broker):
    name = "paper"
    INITIAL_CASH = 3_000_000

    def __init__(self, path=DATA_DIR / "paper_account.json"):
        self.path = path
        self._lock = threading.Lock()
        if path.exists():
            self.state = json.loads(path.read_text(encoding="utf-8"))
        else:
            self.state = {"cash": self.INITIAL_CASH, "positions": {}, "orders": []}

    def _save(self):
        self.path.write_text(json.dumps(self.state, ensure_ascii=False, indent=1), encoding="utf-8")

    def place_order(self, order: Order, market_price: float) -> Order:
        order.validate()
        with self._lock:
            price = market_price
            if order.order_type == "limit":
                ok = (order.side == "buy" and market_price <= order.limit_price) or \
                     (order.side == "sell" and market_price >= order.limit_price)
                if not ok:
                    order.status, order.message = "pending", "指値に届いていません（模擬では未約定のまま保存）"
                    self.state["orders"].append(asdict(order))
                    self._save()
                    return order
                price = order.limit_price
            amount = price * order.quantity
            pos = self.state["positions"].get(order.code, {"quantity": 0, "avg_price": 0.0})
            if order.side == "buy":
                if amount > self.state["cash"]:
                    order.status, order.message = "rejected", "買付余力不足"
                else:
                    total = pos["avg_price"] * pos["quantity"] + amount
                    pos["quantity"] += order.quantity
                    pos["avg_price"] = round(total / pos["quantity"], 2)
                    self.state["cash"] -= amount
                    order.status = "filled"
            else:
                if order.quantity > pos["quantity"]:
                    order.status, order.message = "rejected", "保有株数不足（空売りは未対応）"
                else:
                    pos["quantity"] -= order.quantity
                    self.state["cash"] += amount
                    order.status = "filled"
            if order.status == "filled":
                order.filled_price = price
                if pos["quantity"]:
                    self.state["positions"][order.code] = pos
                else:
                    self.state["positions"].pop(order.code, None)
            self.state["orders"].append(asdict(order))
            self._save()
            return order

    def account(self) -> dict:
        return {"broker": self.name, "cash": round(self.state["cash"]),
                "positions": copy.deepcopy(self.state["positions"])}

    def orders(self) -> list[dict]:
        return list(reversed(self.state["orders"][-200:]))


class SBIBroker(Broker):
    """SBI証券 発注の雛形（未実装）。

    実装方針（将来）:
      1. Playwright で https://www.sbisec.co.jp/ にログイン（SBI_USER_ID / SBI_PASSWORD）
      2. 国内株式の注文画面で銘柄コード・数量・成行/指値・口座区分を入力
      3. 取引パスワード（SBI_TRADE_PASSWORD）を入力して注文確認 → 発注
      4. 注文照会画面から注文番号・約定状況を取得して Order に反映
    デバイス認証（FIDO/メール認証）が求められる場合は初回に手動で通す必要がある。
    """
    name = "sbi"

    def place_order(self, order: Order, market_price: float) -> Order:
        raise NotImplementedError("SBI証券への発注は未実装です。BROKER=paper で模擬売買をご利用ください。")

    def account(self) -> dict:
        return {"broker": self.name, "error": "未実装"}

    def orders(self) -> list[dict]:
        return []


def make_broker() -> Broker:
    return SBIBroker() if settings.broker == "sbi" else PaperBroker()
