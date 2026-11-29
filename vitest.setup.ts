import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Without this, renders accumulate across tests in the same file and
// queries find multiple matching buttons (e.g. two 'Export answer').
afterEach(() => cleanup());

// jsdom's PointerEvent drops MouseEvent fields (clientX/clientY), so
// React pointer handlers read undefined and resize math becomes NaN
// (DraggableCard resize reported NaN instead of the clamped width).
// Replace it with a MouseEvent subclass that carries them.
if (typeof window !== 'undefined') {
  class PointerEventStub extends MouseEvent {
    pointerId: number;
    pointerType: string;
    isPrimary: boolean;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.pointerType = init.pointerType ?? 'mouse';
      this.isPrimary = init.isPrimary ?? true;
    }
  }
  window.PointerEvent = PointerEventStub as unknown as typeof PointerEvent;
}

// jsdom gaps the panel touches at runtime. Stub them so component tests
// exercise the panel logic, not the DOM implementation.
if (typeof Element !== 'undefined' && !Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {};
}
if (typeof Element !== 'undefined' && !Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {};
}
