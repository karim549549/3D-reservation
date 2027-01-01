"use client";

import { Component, type ReactNode } from "react";

/** Something in the 3D view that fails to download is reported to the guest instead of breaking the page. */
type Props = {
  children: ReactNode;
  onError: () => void;
  /** Tries again when this changes. */
  resetKey?: string;
};

export class FallbackBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
