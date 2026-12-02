import { expect, type Locator, type Page } from '@playwright/test';
import { gotoAdmin, mutation, type Mutation } from './common.ts';

export const DC_WRITE = /\/api\/v1\/admin\/delivery-charges/;

export class DeliveryChargePage {
  readonly main: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
  }

  async goto() {
    await gotoAdmin(this.page, '/admin/delivery-charge', /Delivery Charge/);
    await expect(this.inside()).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(600);
  }

  /** Two rate inputs in page order: Inside Dhaka (ZONE-DHK-01), Outside Dhaka (ZONE-NAT-02). */
  inside(): Locator {
    return this.main.getByRole('spinbutton').nth(0);
  }
  outside(): Locator {
    return this.main.getByRole('spinbutton').nth(1);
  }
  zone(which: 'inside' | 'outside'): Locator {
    const spin = which === 'inside' ? this.inside() : this.outside();
    return spin.locator('xpath=ancestor::*[.//button[normalize-space()="৳0"]][1]');
  }
  preset(which: 'inside' | 'outside', value: number): Locator {
    return this.zone(which).getByRole('button', { name: `৳${value}`, exact: true });
  }
  save(): Locator {
    return this.main.getByRole('button', { name: 'Save Schedule' });
  }

  async tiles(): Promise<{ inside: number; outside: number; spread: number; couriers: string }> {
    // Tile labels are uppercased by CSS, so match case-insensitively.
    const t = (await this.main.innerText()).replace(/\s+/g, ' ');
    const num = (re: RegExp) => Number(t.match(re)?.[1]?.replace(/,/g, '') ?? NaN);
    return {
      inside: num(/Inside Dhaka\s*৳([\d,.]+)/i),
      outside: num(/Outside Dhaka\s*৳([\d,.]+)/i),
      spread: num(/Regional Spread\s*[+−-]?৳([\d,.]+)/i),
      couriers: t.match(/Couriers Active\s*(.{0,40}?)(DOC-|$)/i)?.[1]?.trim() ?? '',
    };
  }

  async set(inside: string, outside: string) {
    await this.inside().fill(inside);
    await this.outside().fill(outside);
  }

  async submit(): Promise<Mutation | null> {
    return mutation(this.page, DC_WRITE, () => this.save().click());
  }
}
