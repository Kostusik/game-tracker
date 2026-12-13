import { DestroyRef, Directive, ElementRef, afterNextRender, inject, output } from '@angular/core';

/** Opens its <dialog> as a modal when rendered. Destroy the element to close it. */
@Directive({
  selector: 'dialog[appModal]',
  host: { '(cancel)': '$event.preventDefault(); dismissed.emit()' },
})
export class Modal {
  readonly dismissed = output<void>();

  constructor() {
    const dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
    // Removing an open <dialog> does not restore focus, so do it by hand.
    const opener = document.activeElement as HTMLElement | null;
    afterNextRender(() => dialog.showModal());
    inject(DestroyRef).onDestroy(() => setTimeout(() => opener?.isConnected && opener.focus()));
  }
}
