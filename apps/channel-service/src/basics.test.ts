import { serviceBasics } from '../../../packages/test-support/src/service-basics';

serviceBasics({
  readPath: '/sessions/00000000-0000-4000-8000-000000000000',
  readStatuses: [200, 404],
  service: 'channel-service',
});
