export type UrgencyKind = 'leak' | 'drain' | 'hot_water' | 'sump' | 'water_quality';

export type EmergencyLevel = 'yes' | 'conditional' | 'no';

export interface UrgencyGuide {
  kind: UrgencyKind;
  label: string;
  emergency: EmergencyLevel;
  emergencyLabel: string;
  summary: string;
  shutoff: string[];
  technicianChecks: string[];
}

export const URGENCY_OPTIONS: Array<{ kind: UrgencyKind; label: string; hint: string }> = [
  { kind: 'leak', label: 'Leak / Burst Pipe', hint: 'Water is escaping a pipe or fixture' },
  { kind: 'drain', label: 'Slow Drain', hint: 'A sink, tub, or toilet is not clearing' },
  { kind: 'hot_water', label: 'No Hot Water', hint: 'The tank or tankless unit is cold' },
  { kind: 'sump', label: 'Sump Pump', hint: 'The pit, pump, or backup is in trouble' },
  { kind: 'water_quality', label: 'Water Quality', hint: 'Hardness, staining, taste, or odour' },
];

const GUIDES: Record<UrgencyKind, UrgencyGuide> = {
  leak: {
    kind: 'leak',
    label: 'Leak / Burst Pipe',
    emergency: 'yes',
    emergencyLabel: 'This is an emergency',
    summary:
      'Running water, a burst pipe, or a ceiling that is bulging can damage the building quickly. Call 1-888-981-8811 while you shut the water off.',
    shutoff: [
      'If the leak is at one fixture, close that fixture’s shut-off first. It is usually a small oval or round handle on the supply line.',
      'If water is still running, close the main shut-off. In many homes it is where the water line enters — near the meter, a basement wall, or a utility room. Turn it clockwise.',
      'If you smell gas, leave the building and call the gas utility or 911. Do not stay to shut off water.',
      'Keep people off wet floors and away from outlets water can reach. Switch off a breaker only if the panel is dry and you can reach it without standing in water.',
    ],
    technicianChecks: [
      'Where the water is coming from, and whether the main or a fixture valve actually closed.',
      'Which fixtures still run, and whether pressure dropped after the shut-off.',
      'Whether the damaged pipe or fitting is accessible for repair.',
      'What got wet, so we can tell you what to dry and what should wait for a restoration company.',
    ],
  },
  drain: {
    kind: 'drain',
    label: 'Slow Drain',
    emergency: 'conditional',
    emergencyLabel: 'An emergency only if sewage is rising',
    summary:
      'One slow sink or tub is a scheduled visit. It is an emergency if sewage is coming back into the home, several fixtures are overflowing, or you cannot stop the water from rising.',
    shutoff: [
      'Stop using the fixture. Do not pour a chemical drain opener — it can burn skin, damage piping, and still be in the line when it is opened.',
      'If a toilet is overflowing, close the supply valve on the wall or floor behind the bowl. If the tank is still filling, lift the lid and press the flapper down.',
      'If sewage is rising from a floor drain or from more than one fixture, stop using water in the building and call 1-888-981-8811.',
    ],
    technicianChecks: [
      'The trap and any visible stopper or pop-up.',
      'Whether the stoppage is one fixture or the building drain.',
      'An accessible cleanout, before anyone talks about opening a wall or floor.',
      'Whether a camera is actually needed. We say so before that work is added.',
    ],
  },
  hot_water: {
    kind: 'hot_water',
    label: 'No Hot Water',
    emergency: 'conditional',
    emergencyLabel: 'Urgent for the house — an emergency if you smell gas',
    summary:
      'No hot water should be booked promptly, but it is not the same as water running through a ceiling. If you smell gas or see scorching at a gas water heater, leave and call the gas utility and 911. Do not relight a pilot.',
    shutoff: [
      'If the tank is leaking, close the cold-water valve on top of the heater. A leaking tank is a leak — use the leak steps as well.',
      'Shut off power at the breaker for an electric heater, or the gas valve if you can do that safely.',
      'Do not drain a hot tank onto a finished floor unless there is a floor drain and a hose path. A typical tank holds 40 to 60 gallons.',
    ],
    technicianChecks: [
      'Whether the unit is tank or tankless, how old it is, and any error code on the display.',
      'Power or gas supply, and the temperature-and-pressure relief valve.',
      'Signs of scale, a failed electric element, or a failed thermocouple — repair when that is the sound option, replacement when it is not.',
      'Venting and combustion air on gas units. An unsafe heater does not get left running.',
    ],
  },
  sump: {
    kind: 'sump',
    label: 'Sump Pump',
    emergency: 'conditional',
    emergencyLabel: 'An emergency if water is rising',
    summary:
      'A pump that has quit during wet weather, or a pit that is about to overflow, is an emergency. A pump that is noisy but still keeping the pit down can be booked for the next available visit — say which one it is when you call.',
    shutoff: [
      'If the pump is hot, buzzing, or tripping a breaker, switch that breaker off. Do not stand in water to unplug the pump.',
      'Move storage off the floor. Groundwater does not stop because the pump did.',
      'If a battery backup is installed, check that it is connected and that the battery is not swollen. Do not open the battery.',
    ],
    technicianChecks: [
      'The pump, the float switch, and the check valve.',
      'The discharge line outside, including ice, a stuck flap, or a buried outlet.',
      'Pit condition, and whether the pump is worn out or simply too small for the inflow.',
      'Whether a backup is already there. If it is not, we will quote one — we will not pretend it is installed.',
    ],
  },
  water_quality: {
    kind: 'water_quality',
    label: 'Water Quality',
    emergency: 'no',
    emergencyLabel: 'Not an emergency',
    summary:
      'Hard water, staining, taste, or odour is a water-treatment visit, not a shut-off emergency. Tri City Plumbing is a NOVO Water Conditioning Certified ProAdvantage Dealer. If water went cloudy across the neighbourhood after watermain work, run a cold tap until it clears and hold off on laundry. Call if it does not clear.',
    shutoff: [
      'Taste, scale, and staining do not require shutting the water off.',
      'If a softener or filter is actively leaking, close its bypass if you know it, or close the house main. That is then a leak call.',
      'Before the visit, note the colour, the smell, which taps are affected, and whether a softener is already installed. The brand on the tank and the salt level help.',
    ],
    technicianChecks: [
      'Equipment already in the house, including the bypass position and salt or cartridge condition.',
      'Staining or scale at fixtures, which separates hardness from iron more honestly than a guess.',
      'Whether a water test should happen before any NOVO softener or filter is recommended.',
      'We do not publish lab results from this page, and a system is not sold from it.',
    ],
  },
};

export function getUrgencyGuide(kind: UrgencyKind): UrgencyGuide {
  return GUIDES[kind];
}

export function isUrgencyKind(value: string): value is UrgencyKind {
  return value in GUIDES;
}
