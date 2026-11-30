import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-icon',
  template: `<svg
    [attr.width]="size"
    [attr.height]="size"
    [attr.stroke-width]="strokeWidth"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  ><use [attr.href]="'#i-' + name"></use></svg>`,
  styles: [':host{display:inline-flex;align-items:center;justify-content:center;flex:none}svg{display:block}'],
})
export class IconComponent {
  @Input({ required: true }) name = '';
  @Input() size: number | string = 20;
  @Input() strokeWidth: number | string = 1.9;
}
