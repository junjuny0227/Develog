import { describe, expect, it } from 'vitest';

import { detectEnvironment } from '../src/environment';

describe('detectEnvironment', () => {
  it.each([
    'localhost',
    'app.localhost',
    '127.0.0.1',
    '127.12.0.3',
    '0.0.0.0',
    '::1',
    '[::1]',
    '10.0.0.5',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.0.10',
    '169.254.1.1',
    'my-mac.local',
  ])('%s는 local이다', (hostname) => {
    expect(detectEnvironment(hostname)).toBe('local');
  });

  it.each([
    'localhost.evil.com',
    '127.0.0.1.nip.io',
    '172.32.0.1',
    '11.0.0.1',
    'local.example.com',
  ])('%s는 local이 아니다', (hostname) => {
    expect(detectEnvironment(hostname)).not.toBe('local');
  });

  it.each(['dev.example.com', 'api.dev.example.com', 'development.example.io'])(
    '%s는 dev다',
    (hostname) => {
      expect(detectEnvironment(hostname)).toBe('dev');
    },
  );

  it.each(['stage.example.com', 'app.staging.example.io'])('%s는 stage다', (hostname) => {
    expect(detectEnvironment(hostname)).toBe('stage');
  });

  it.each(['www.example.com', 'prod.example.com', 'api.production.example.io'])(
    '%s는 production이다',
    (hostname) => {
      expect(detectEnvironment(hostname)).toBe('production');
    },
  );

  it.each(['example.com', 'myapp.dev', 'devtools.example.com', 'app-git-main.vercel.app'])(
    '%s는 unknown이다',
    (hostname) => {
      expect(detectEnvironment(hostname)).toBe('unknown');
    },
  );

  it('대소문자와 끝의 점을 무시한다', () => {
    expect(detectEnvironment('LocalHost.')).toBe('local');
    expect(detectEnvironment('DEV.Example.com')).toBe('dev');
  });

  it('hostname이 없고 location도 없으면 unknown이다', () => {
    expect(detectEnvironment()).toBe('unknown');
  });
});
