import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

// 把文字（加入連結）非同步轉成 data URL，畫成 <img>。
export default function QrCode({ text, size = 150 }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    if (!text) {
      setSrc("");
      return;
    }
    QRCode.toDataURL(text, { width: size, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [text, size]);

  if (!src) {
    return (
      <div
        className="grid place-items-center rounded-xl bg-white text-xs text-slate-400"
        style={{ width: size, height: size }}
      >
        產生中…
      </div>
    );
  }
  return <img src={src} width={size} height={size} alt="加入房間 QR Code" className="rounded-xl" />;
}
