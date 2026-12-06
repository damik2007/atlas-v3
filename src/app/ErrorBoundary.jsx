// ErrorBoundary: catches render errors in a subtree and shows `fallback` (a node) or a friendly ErrorState.
import { Component } from 'react';
import { ErrorState } from '@design';

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.error('ATLAS view failed to render', err); }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return <ErrorState retry={() => this.setState({ failed: false })} />;
  }
}
