import { expect, it } from 'vitest';
import { enquiryPayload, plannerBrief } from './wondergarten-enquiry';

const planner = {
  projectType: 'New setup', studentCapacity: '50–100', floorArea: '500 sq ft',
  classroomCount: '3', requiredRooms: ['Art', 'Art', 'Play'], budgetRange: 'Undecided',
};
const input = { name: 'Buyer', phone: '+91 9876543210', email: 'A@example.org', institutionName: '', consent: true, planner, message: '' };

it('builds a readable brief with selected package and preserves ranges', () => {
  const body = enquiryPayload(input, { intent: 'planner', selection: { kind: 'package', label: 'Starter', id: 'pkg-1' } });
  expect(body.message).toContain('Starter (pkg-1)');
  expect(body.message).toContain('Required rooms: Art, Play');
  expect(body.message).toContain('50–100');
  expect(body.budget).toBe('Undecided');
});

it('rejects missing rooms, invalid contact, unchecked consent and truncation', () => {
  expect(() => plannerBrief({ ...planner, requiredRooms: [] })).toThrow();
  for (const patch of [{ consent: false }, { phone: 'abc' }, { email: 'x' }, { message: 'x'.repeat(5000) }, { planner: undefined }]) {
    expect(() => enquiryPayload({ ...input, ...patch }, { intent: 'planner' })).toThrow();
  }
});
