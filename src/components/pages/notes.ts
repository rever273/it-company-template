import type { CaseStudy } from '@/data/site';

/** Longer copy for the inner pages. Facts and figures stay in `@/data/site`. */

export const serviceNotes: Record<string, { note: string; seenIn: string }> = {
  'custom-software': {
    note: 'The first fortnight produces a model of your operation in plain nouns: what exists, who changes it, and what must never go missing. Screens come after that.',
    seenIn: 'portside',
  },
  'web-platforms': {
    note: 'Every page has a weight limit agreed before design starts. A release that breaks the limit does not ship until something is removed.',
    seenIn: 'gridline',
  },
  'mobile-apps': {
    note: 'The app treats the network as a bonus. Work is saved on the device first, queued in order, and sent when there is a signal to send it with.',
    seenIn: 'fieldnote',
  },
  'cloud-devops': {
    note: 'Nobody changes a server by hand. A change is written down, shown as a plan, read by two engineers and then applied by the pipeline.',
    seenIn: 'gridline',
  },
  'data-analytics': {
    note: 'A forecast is only useful with its margin attached, so ours always show the range, and last year’s forecast stays on the chart next to what happened.',
    seenIn: 'portside',
  },
  integration: {
    note: 'Each record carries one reference from the first system to the last. When someone asks where an order went, the answer takes seconds.',
    seenIn: 'relay',
  },
  'cyber-security': {
    note: 'We assume any single control will fail one day. Each likely threat has to be met at two stages or more before a system goes live.',
    seenIn: 'relay',
  },
  support: {
    note: 'The roster is drawn from the delivery team. If a system wakes someone at two in the morning, that person can also fix the cause on Monday.',
    seenIn: 'fieldnote',
  },
};

export type Figure = 'yard' | 'feeder' | 'offline' | 'trace';
export type Opening = 'wide' | 'tall' | 'over' | 'offset';

export interface CaseNotes {
  opening: Opening;
  fx: 'glitter' | 'scan' | 'split' | 'none';
  photoAlt: string;
  figure: Figure;
  problem: string;
  approach: string;
  outcome: string;
}

export const caseNotes: Record<CaseStudy['slug'], CaseNotes> = {
  portside: {
    opening: 'wide',
    fx: 'glitter',
    photoAlt: 'Container cranes at a port terminal, seen across the water',
    figure: 'yard',
    problem:
      'A vessel five hours late could undo a full shift of planning. The schedule lived in a spreadsheet, so by the time it was right again the yard had already moved on.',
    approach:
      'Every gate entry, crane lift and vessel update is an event. The planner reads them in order and moves only the boxes that have to move, because each extra lift costs time and fuel.',
    outcome:
      'The terminal ran both schedules side by side for four weeks before switching over. Planners can still override any slot, and the system records why.',
  },
  gridline: {
    opening: 'tall',
    fx: 'split',
    photoAlt: 'A lattice transmission tower seen from its base',
    figure: 'feeder',
    problem:
      'On a storm night the control room could take 600 calls in an hour. Each one described a dark house, and none of them said where the line was down.',
    approach:
      'A smart meter sends one last message when it loses power. Group those messages by feeder and the fault sits between the last meter with supply and the first without it.',
    outcome:
      'The dispatcher sees the likely fault, the nearest qualified crew and the parts on their truck in one view. The decision to send them stays with a person.',
  },
  fieldnote: {
    opening: 'over',
    fx: 'scan',
    photoAlt: 'An unfinished bridge deck with cranes above it',
    figure: 'offline',
    problem:
      'A supervisor would fill in the form at the trench, photograph it at the hut and email it from the motel. If a detail was missing, the trench was already full.',
    approach:
      'We spent the first two weeks on a highway project west of Toowoomba. The app that came out of it has large targets for gloved hands and never asks for a signal.',
    outcome:
      'Engineers now answer questions while the work is still open. At handover, each inspection is already filed against its lot, with photos and signatures.',
  },
  relay: {
    opening: 'offset',
    fx: 'glitter',
    photoAlt: 'Mostly empty racking inside a warehouse',
    figure: 'trace',
    problem:
      'By 2021 we had written eleven versions of the same purchase order sync. Every one of them worked, and every one failed in its own way at month end.',
    approach:
      'Relay keeps each message until the receiver confirms it. If a system is down, messages wait in order. If a mapping was wrong, you correct it and replay the day.',
    outcome:
      'We run our own finance and rostering on it, so our engineers are the first to notice when something is off. Customers get the same build on the same day.',
  },
};
