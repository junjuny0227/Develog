import type { Environment } from './types';

const LOCAL_NAMES = new Set(['localhost', '0.0.0.0', '::1', '[::1]']);
// 루프백, 사설망(RFC 1918), 링크 로컬 대역
const LOCAL_IPV4 =
  /^(?:127\.\d{1,3}|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168|169\.254)\.\d{1,3}\.\d{1,3}$/;
// 마지막 label(TLD)은 제외한다: `myapp.dev`는 dev 환경이 아니다.
const DEV_LABEL = /(?:^|\.)(?:dev|development)\./;
const STAGE_LABEL = /(?:^|\.)(?:stage|staging)\./;
const PRODUCTION_LABEL = /(?:^|\.)(?:www|prod|production)\./;

/**
 * hostname으로 실행 환경을 추측한다.
 * @param hostname - 생략하면 `location.hostname`을 쓴다. 둘 다 없으면 `'unknown'`.
 */
export function detectEnvironment(hostname?: string): Environment {
  const raw = hostname ?? globalThis.location?.hostname;
  if (!raw) return 'unknown';

  const host = raw.toLowerCase().replace(/\.$/, '');
  if (LOCAL_NAMES.has(host) || host.endsWith('.localhost') || host.endsWith('.local')) {
    return 'local';
  }
  if (LOCAL_IPV4.test(host)) return 'local';
  if (DEV_LABEL.test(host)) return 'dev';
  if (STAGE_LABEL.test(host)) return 'stage';
  if (PRODUCTION_LABEL.test(host)) return 'production';
  return 'unknown';
}
