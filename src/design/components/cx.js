// Tiny class-name joiner used by every component. Internal, not exported from @design.
export const cx = (...a) => a.filter(Boolean).join(' ');
