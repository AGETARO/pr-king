"""自動売買エンジン（土台）。

スクリーニング結果（買い/売り判定）を受け取り、リスク制限の範囲で Broker に発注する。
AUTOTRADE_ENABLED=true のときだけ実際に発注し、それ以外は「発注するとしたら」の
提案だけを記録する（ドライラン）。売買ルールは decide() を差し替えて拡張する。
"""
from __future__ import annotations

import datetime as dt
import logging

from ..config import settings
from .broker import LOT_SIZE, Broker, Order

log = logging.getLogger(__name__)


def in_market_hours(now: dt.datetime | None = None) -> bool:
    """東証の立会時間（前場 9:00-11:30 / 後場 12:30-15:30、平日）。祝日は未考慮。"""
    now = now or dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    if now.weekday() >= 5:
        return False
    t = now.hour * 60 + now.minute
    return 9 * 60 <= t < 11 * 60 + 30 or 12 * 60 + 30 <= t < 15 * 60 + 30


class AutoTrader:
    def __init__(self, broker: Broker):
        self.broker = broker
        self.log: list[dict] = []
        self.enabled = settings.autotrade_enabled
        self._orders_today: dict[str, int] = {}

    def decide(self, result: dict, account: dict) -> Order | None:
        """1銘柄分の分析結果から注文を決める（既定ルール）。

        - 総合スコア >= 40 かつ未保有 → 上限金額内で買い
        - 総合スコア <= -30 かつ保有あり → 全株売り
        """
        code, price = result["code"], result.get("price")
        if not price:
            return None
        held = account.get("positions", {}).get(code, {}).get("quantity", 0)
        score = result["total_score"]
        if score >= 40 and held == 0:
            lots = int(settings.autotrade_max_order_jpy // (price * LOT_SIZE))
            if lots >= 1:
                return Order(code=code, side="buy", quantity=lots * LOT_SIZE,
                             reason=f"総合スコア {score}")
        if score <= -30 and held > 0:
            return Order(code=code, side="sell", quantity=held, reason=f"総合スコア {score}")
        return None

    def run(self, screen_result: dict) -> list[dict]:
        today = dt.date.today().isoformat()
        count = self._orders_today.get(today, 0)
        actions = []
        account = self.broker.account()
        market_open = in_market_hours()
        for r in screen_result.get("results", []):
            if "error" in r:
                continue
            order = self.decide(r, account)
            if not order:
                continue
            entry = {"time": dt.datetime.now().isoformat(timespec="seconds"), "code": r["code"],
                     "name": r["name"], "side": order.side, "quantity": order.quantity,
                     "price": r["price"], "reason": order.reason}
            if not self.enabled:
                entry["status"] = "dry_run"
            elif not market_open:
                entry["status"] = "skipped_market_closed"
            elif count >= settings.autotrade_max_daily_orders:
                entry["status"] = "skipped_daily_limit"
            else:
                try:
                    placed = self.broker.place_order(order, r["price"])
                    entry["status"], entry["message"] = placed.status, placed.message
                    count += 1
                    account = self.broker.account()
                except Exception as e:
                    entry["status"], entry["message"] = "error", str(e)
            actions.append(entry)
        self._orders_today = {today: count}
        # 同じ提案が毎分積み上がらないよう、直近と同一の dry_run は記録しない
        last_keys = {(a["code"], a["side"], a["status"]) for a in self.log[-50:]}
        for a in actions:
            if a["status"] != "dry_run" or (a["code"], a["side"], a["status"]) not in last_keys:
                self.log.append(a)
        self.log = self.log[-500:]
        return actions
