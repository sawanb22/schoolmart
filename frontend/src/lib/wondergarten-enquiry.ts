import type { WgPlannerInputState } from '@/components/wondergarten/contracts';

export interface EnquiryInput {
  name: string;
  email: string;
  phone: string;
  institutionName: string;
  message: string;
  consent: boolean;
  planner?: WgPlannerInputState;
}

export interface EnquiryOptions {
  color?: string;
  intent: 'contact' | 'quote' | 'consultation' | 'demo' | 'planner';
  selection?: { kind: 'product' | 'package' | 'project' | 'solution'; id: string; label: string };
}

export const emptyEnquiry: EnquiryInput = {
  name: '', email: '', phone: '', institutionName: '', message: '', consent: false,
};

function field(value: string, label: string, max = 100) {
  const clean = value.trim();
  if (!clean || clean.length > max || /[\r\n]/.test(clean)) throw new Error('Please check ' + label + '.');
  return clean;
}

export function plannerBrief(plan: WgPlannerInputState) {
  const rooms = [...new Set(plan.requiredRooms.map(room => field(room, 'room name')))];
  if (!rooms.length) throw new Error('Choose at least one room.');
  return [
    'Kindergarten project brief',
    'Project type: ' + field(plan.projectType, 'project type'),
    'Student capacity: ' + field(plan.studentCapacity, 'student capacity'),
    'Floor area: ' + field(plan.floorArea, 'floor area'),
    'Classrooms: ' + field(plan.classroomCount, 'classrooms'),
    'Required rooms: ' + rooms.join(', '),
    'Budget: ' + field(plan.budgetRange, 'budget'),
    plan.notes?.trim(),
  ].filter(Boolean).join('\n');
}

export function enquiryPayload(input: EnquiryInput, { intent, selection, color }: EnquiryOptions) {
  const name = field(input.name, 'your name', 120);
  const email = field(input.email, 'your email', 120).toLowerCase();
  const phone = field(input.phone, 'your phone number', 30);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  if (!/^\d{7,15}$/.test(phone.replace(/[()\s+-]/g, ''))) throw new Error('Please enter a valid phone number.');
  if (input.consent !== true) throw new Error('Please confirm your consent.');
  const plan = intent === 'planner' ? input.planner : undefined;
  if (intent === 'planner' && !plan) throw new Error('Please complete the planner.');
  const message = [
    'Wondergarten ' + intent,
    selection && 'Selected ' + selection.kind + ': ' + field(selection.label, 'selection', 200) + ' (' + field(selection.id, 'selection ID', 150) + ')',
    selection?.kind === 'product' && color && 'Colour: ' + field(color, 'colour', 100),
    plan && plannerBrief(plan),
    input.message.trim(),
  ].filter(Boolean).join('\n');
  if (message.length > 5000) throw new Error('Please shorten your enquiry.');
  return {
    name, email, phone, message, consent: true,
    institutionName: input.institutionName.trim() ? field(input.institutionName, 'institution', 150) : '',
    ...(plan && { projectType: plan.projectType.trim(), budget: plan.budgetRange.trim() }),
  };
}
