import type { GameRole, Scenario } from './scenarioEngine.js';
import { getScenariosForRole, shuffleScenarios } from './scenarioEngine.js';

export interface OfficeNpc {
  id: number;
  name: string;
  role: string;
  scenario: Scenario;
  completed: boolean;
  isActiveRequest: boolean;
}

export function activateNextNpc(npcs: OfficeNpc[]): {
  npcs: OfficeNpc[];
  nextNpcId: number | null;
} {
  const nextNpcId = npcs.find((npc) => !npc.completed)?.id ?? null;
  return {
    nextNpcId,
    npcs: npcs.map((npc) => ({
      ...npc,
      isActiveRequest: npc.id === nextNpcId,
    })),
  };
}

const NPC_PROFILES = [
  { id: 1101, name: 'Maya', role: 'Sales' },
  { id: 1102, name: 'Jordan', role: 'Growth' },
  { id: 1103, name: 'Priya', role: 'RevOps' },
  { id: 1104, name: 'Noah', role: 'Account Exec' },
  { id: 1105, name: 'Avery', role: 'Customer Success' },
  { id: 1106, name: 'Elena', role: 'Sales Ops' },
  { id: 1107, name: 'Marcus', role: 'Partnerships' },
  { id: 1108, name: 'Iris', role: 'Pipeline Manager' },
  { id: 1109, name: 'Owen', role: 'Product Marketing' },
  { id: 1110, name: 'Zara', role: 'Closer' },
] as const;

export function buildOfficeNpcs(role: GameRole, fallbackScenarios: Scenario[]): OfficeNpc[] {
  const matchingScenarios = getScenariosForRole(role);
  const source = matchingScenarios.length > 0 ? matchingScenarios : fallbackScenarios;
  const deck = shuffleScenarios(source);
  return NPC_PROFILES.map((profile, index) => ({
    ...profile,
    scenario: deck[index % deck.length],
    completed: false,
    isActiveRequest: false,
  }));
}
