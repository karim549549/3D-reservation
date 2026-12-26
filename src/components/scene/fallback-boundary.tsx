"use client";

import { Component, type ReactNode } from "react";

/** A chair view that fails to download leaves the fallback (or just the 3D model) visible instead of breaking the page. */
export class FallbackBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
