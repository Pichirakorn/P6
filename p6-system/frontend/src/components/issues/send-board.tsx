"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { BackLink } from "@/components/ui/panel";
import { formatThaiDate } from "@/lib/format";
import type { Delivery, SendItem } from "@/types/issue";

interface SendBoardProps {
  items: SendItem[];
  history: Delivery[];
  initialSelected: string[];
}

const today = () => new Date().toISOString().slice(0, 10);

// Send approved issues and round summaries to P1/P2 (Figma 13). Sending only moves the rows
// to the history as "waiting for a reply"; nothing reaches P1 or P2 until the API is connected.
export function SendBoard({ items: initialItems, history: initialHistory, initialSelected }: SendBoardProps) {
  const [items, setItems] = useState(initialItems);
  const [history, setHistory] = useState(initialHistory);
  const [selected, setSelected] = useState(initialSelected);
  const [announcement, setAnnouncement] = useState("");
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const toggle = (id: string) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const send = () => {
    const sending = items.filter((item) => selected.includes(item.id));
    if (sending.length === 0) return;
    const targets = [...new Set(sending.map((item) => item.target))].join(" และ ");
    if (!window.confirm(`ส่ง ${sending.length} รายการไปยัง ${targets}?`)) return;

    const sentOn = today();
    setHistory((list) => [
      ...sending.map((item) => ({
        id: `d-${item.id}-${sentOn}`,
        title: item.title,
        target: item.target,
        sentOn,
        result: "pending" as const,
        message: `รอ ${item.target} ตอบรับ`,
      })),
      ...list,
    ]);
    setItems((list) => list.filter((item) => !selected.includes(item.id)));
    setSelected([]);
    setAnnouncement(`ส่ง ${sending.length} รายการแล้ว รอระบบปลายทางตอบรับ`);
    pendingFocus.current = "send-history-heading";
  };

  const resend = (delivery: Delivery) => {
    setHistory((list) =>
      list.map((item) =>
        item.id === delivery.id
          ? { ...item, sentOn: today(), result: "pending", message: `ส่งใหม่แล้ว รอ ${item.target} ตอบรับ` }
          : item,
      ),
    );
    setAnnouncement(`ส่ง “${delivery.title}” ใหม่แล้ว`);
    pendingFocus.current = "send-history-heading";
  };

  const count = items.filter((item) => selected.includes(item.id)).length;

  return (
    <section aria-labelledby="send-heading" className="card panel send">
      <header className="panel-head">
        <div>
          <BackLink href="/issues" label="รายการประเด็น" />
          <h1 id="send-heading">ส่งต่อ P1/P2</h1>
          <p>ส่งเฉพาะผลสรุปและประเด็นที่รับรองแล้ว ไม่ส่งคำตอบรายบุคคล</p>
        </div>
      </header>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <section aria-labelledby="send-ready-heading">
        <h2 className="section-title" id="send-ready-heading">
          พร้อมส่ง
        </h2>
        <div className="table-scroll">
          <table className="table send-table">
            <thead>
              <tr>
                <th scope="col">รายการ</th>
                <th scope="col">ปลายทาง</th>
                <th scope="col">ข้อมูลที่ส่ง</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <label className="check send-check">
                      <input
                        checked={selected.includes(item.id)}
                        className="sr-only"
                        onChange={() => toggle(item.id)}
                        type="checkbox"
                      />
                      <span aria-hidden="true" className="check-box">
                        <Icon name="tick" />
                      </span>
                      {item.title}
                    </label>
                  </td>
                  <td>{item.target}</td>
                  <td>{item.contents}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td className="table-empty" colSpan={3}>
                    ไม่มีรายการที่พร้อมส่ง
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <button className="btn btn-text btn-fill send-button" disabled={count === 0} onClick={send} type="button">
          ส่ง {count} รายการ
        </button>
      </section>

      <section aria-labelledby="send-history-heading" className="send-history">
        <h2 className="section-title" id="send-history-heading" tabIndex={-1}>
          ประวัติการส่ง
        </h2>
        <div className="table-scroll">
          <table className="table history-table">
            <thead>
              <tr>
                <th scope="col">รายการ</th>
                <th scope="col">ปลายทาง</th>
                <th scope="col">เวลา</th>
                <th scope="col">ผล</th>
                <th scope="col">
                  <span className="sr-only">ทำต่อ</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((delivery) => (
                <tr key={delivery.id}>
                  <td>{delivery.title}</td>
                  <td>{delivery.target}</td>
                  <td>{formatThaiDate(delivery.sentOn)}</td>
                  <td>
                    {delivery.result === "failed" ? (
                      <span className="delivery-failed">ส่งไม่สำเร็จ: {delivery.message}</span>
                    ) : (
                      <span className={delivery.result === "pending" ? "muted" : undefined}>{delivery.message}</span>
                    )}
                  </td>
                  <td>
                    {delivery.result === "failed" && (
                      <button
                        aria-label={`ส่งใหม่: ${delivery.title}`}
                        className="btn btn-text"
                        onClick={() => resend(delivery)}
                        type="button"
                      >
                        ส่งใหม่
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
