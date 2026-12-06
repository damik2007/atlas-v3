// Error boundary used around the lazy globe (and by Home around GlobeHero if it wishes). Renders `fallback` and tells the parent.
import { Component } from 'react';

export default class GlobeBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (this.props.onError) this.props.onError(error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
