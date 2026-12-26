"use client";

import { Component, type ReactNode } from "react";

/** A chair view that fails to download leaves the 3D model visible instead of breaking the page. */
export class FallbackBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
