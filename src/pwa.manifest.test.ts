import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('PWA manifest', () => {
  const publicDir = resolve(process.cwd(), 'public');
  const manifestPath = resolve(publicDir, 'manifest.webmanifest');

  it('exists and is valid JSON with required fields', () => {
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as Record<string, unknown>;

    expect(manifest.name).toBe('LOMOR');
    expect(manifest.short_name).toBe('LOMOR');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.theme_color).toBe('#0b0b0b');
    expect(manifest.background_color).toBe('#0b0b0b');

    const icons = manifest.icons as Array<Record<string, string>>;
    expect(Array.isArray(icons)).toBe(true);
    const sizes = icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  it('references icon files that exist in public/', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
      icons: Array<{ src: string }>;
    };
    for (const icon of manifest.icons) {
      const file = resolve(publicDir, icon.src.replace(/^\//, ''));
      expect(existsSync(file), `missing icon: ${icon.src}`).toBe(true);
    }
  });

  it('service worker referenced icons exist', () => {
    const sw = readFileSync(resolve(publicDir, 'sw.js'), 'utf-8');
    const refs = [...sw.matchAll(/icon:\s*'([^']+)'|badge:\s*'([^']+)'/g)]
      .map((m) => m[1] || m[2])
      .filter(Boolean);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      const file = resolve(publicDir, ref.replace(/^\//, ''));
      expect(existsSync(file), `missing sw asset: ${ref}`).toBe(true);
    }
  });
});

describe('index.html PWA/iOS shell', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');

  it('has LOMOR branding and PWA metadata', () => {
    expect(html).toContain('<title>LOMOR | The New Era</title>');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="LOMOR"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"');
  });

  it('uses favicons and no Vite favicon reference', () => {
    expect(html).toContain('href="/favicon.svg"');
    expect(html).toContain('href="/favicon-32x32.png"');
    expect(html).toContain('href="/favicon-16x16.png"');
    expect(html).not.toContain('vite.svg');
  });

  it('does not use black-translucent status bar style (prevents iOS standalone navbar overlap)', () => {
    expect(html).not.toContain('black-translucent');
    expect(html).toContain('name="apple-mobile-web-app-status-bar-style" content="default"');
  });
});
