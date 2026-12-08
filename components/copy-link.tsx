"use client";

import { useState } from "react";

export function CopyLink() {
  const [label, setLabel] = useState("Copy link to this list");
  return (
    <button
      className="btn ghost"
      onClick={() =>
        navigator.clipboard.writeText(window.location.href).then(
          () => setLabel("Link copied"),
          () => setLabel("Copy it from the address bar"),
        )
      }
    >
      {label}
    </button>
  );
}
