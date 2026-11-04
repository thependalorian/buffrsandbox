import { serviceBasics } from '../../../packages/test-support/src/service-basics';

serviceBasics({
  readPath: '/runs',
  service: 'reconciliation-service',
});
