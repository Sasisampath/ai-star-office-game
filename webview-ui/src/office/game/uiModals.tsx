import { Button } from '../../components/ui/Button.js';
import { Modal } from '../../components/ui/Modal.js';
import type { OfficeNpc } from './npcInteraction.js';
import { getPromotionLevel } from './reputationSystem.js';
import type { GameRole, Scenario } from './scenarioEngine.js';

export type EntryStep = 'splash' | 'title' | 'role' | 'tutorial' | 'playing';

const ROLE_DESCRIPTIONS: Record<GameRole, string> = {
  'Sales Executive': 'Handle outreach, follow-ups, and deal momentum with smart AI workflows.',
  'Product Manager': 'Turn research, specs, and launch chaos into structured AI-powered decisions.',
  Founder: 'Use AI to move faster across strategy, investors, recruiting, and cross-team work.',
  'Support Specialist': 'Resolve tickets, summarize incidents, and scale quality with AI help.',
};

interface SplashScreenProps {
  isOpen: boolean;
  onContinue: () => void;
}

export function SplashScreen({ isOpen, onContinue }: SplashScreenProps) {
  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="AI-Star in the Office" zIndex={80}>
      <div className="px-8 pb-10 text-center max-w-[340px] mx-auto">
        <p className="text-lg text-accent-bright mb-8">by JazzHQ</p>
        <p className="text-sm leading-[1.5] mb-10">Duolingo for AI workflows in a pixel office world.</p>
        <Button variant="accent" size="xl" className="w-full" onClick={onContinue}>
          Enter Office
        </Button>
      </div>
    </Modal>
  );
}

interface TitleScreenProps {
  isOpen: boolean;
  onStart: () => void;
  onHowToPlay: () => void;
}

export function TitleScreenModal({ isOpen, onStart, onHowToPlay }: TitleScreenProps) {
  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="AI-Star in the Office" zIndex={80}>
      <div className="px-8 pb-10 text-center max-w-[360px] mx-auto">
        <p className="text-lg text-accent-bright mb-4">by JazzHQ</p>
        <p className="text-sm leading-[1.5] mb-10">
          Walk the office. Solve AI decision requests. Build reputation. Climb to AI-Star.
        </p>
        <div className="flex flex-col gap-5">
          <Button variant="accent" size="xl" className="w-full" onClick={onStart}>
            Start Game
          </Button>
          <Button variant="disabled" size="xl" className="w-full" disabled>
            Continue
          </Button>
          <Button variant="default" size="lg" className="w-full" onClick={onHowToPlay}>
            How to Play
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface RoleSelectionProps {
  isOpen: boolean;
  selectedRole: GameRole | null;
  onSelectRole: (role: GameRole) => void;
  onContinue: () => void;
}

export function RoleSelectionModal({
  isOpen,
  selectedRole,
  onSelectRole,
  onContinue,
}: RoleSelectionProps) {
  const roles = Object.keys(ROLE_DESCRIPTIONS) as GameRole[];

  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="Choose Your Role" zIndex={82}>
      <div className="px-8 pb-10 max-w-[360px] mx-auto">
        <div className="flex flex-col gap-5 mb-8">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => onSelectRole(role)}
              className={`text-left pixel-panel px-8 py-7 ${
                selectedRole === role ? 'border-accent bg-active-bg' : ''
              }`}
            >
              <p className="m-0 text-base text-accent-bright">{role}</p>
              <p className="m-0 mt-3 text-sm leading-[1.4] text-text-muted">
                {ROLE_DESCRIPTIONS[role]}
              </p>
            </button>
          ))}
        </div>
        <Button
          variant="accent"
          size="xl"
          className="w-full"
          onClick={onContinue}
          disabled={!selectedRole}
        >
          Continue
        </Button>
      </div>
    </Modal>
  );
}

interface TutorialScreenProps {
  isOpen: boolean;
  role: GameRole | null;
  onBegin: () => void;
}

export function TutorialModal({ isOpen, role, onBegin }: TutorialScreenProps) {
  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="How It Works" zIndex={84}>
      <div className="px-8 pb-10 max-w-[360px] mx-auto">
        <p className="text-sm leading-[1.5] mb-8">
          Role selected: <span className="text-accent-bright">{role}</span>
        </p>
        <div className="flex flex-col gap-4 mb-10 text-sm leading-[1.45]">
          <div className="pixel-panel px-7 py-6">1. Find the teammate with the raised hand.</div>
          <div className="pixel-panel px-7 py-6">2. Tap them and your advisor walks over automatically.</div>
          <div className="pixel-panel px-7 py-6">3. Pick the best AI workflow suggestion.</div>
          <div className="pixel-panel px-7 py-6">4. Earn promotions from Intern all the way to AI-Star.</div>
        </div>
        <Button variant="accent" size="xl" className="w-full" onClick={onBegin}>
          Start Shift
        </Button>
      </div>
    </Modal>
  );
}

interface ScenarioModalProps {
  isOpen: boolean;
  npc: OfficeNpc | null;
  scenario: Scenario | null;
  onAnswer: (index: number) => void;
  onClose: () => void;
}

export function ScenarioModal({ isOpen, npc, scenario, onAnswer, onClose }: ScenarioModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={npc ? `${npc.name} • ${npc.role}` : 'AI Decision Request'}
      zIndex={92}
      className="w-[calc(100vw-24px)] max-w-[390px]"
    >
      <div className="px-8 pb-10">
        <p className="text-lg text-accent-bright mb-6">AI Decision Request</p>
        <p className="text-sm leading-[1.5] mb-8">{scenario?.problem}</p>
        <div className="flex flex-col gap-4">
          {scenario?.options.map((option, index) => (
            <Button
              key={option}
              variant="default"
              size="lg"
              className="text-left whitespace-normal leading-[1.4] w-full"
              onClick={() => onAnswer(index)}
            >
              {option}
            </Button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

interface EventModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  badge?: string;
  confirmLabel?: string;
  onClose: () => void;
}

export function EventModal({
  isOpen,
  title,
  message,
  badge,
  confirmLabel = 'Continue',
  onClose,
}: EventModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      zIndex={95}
      className="w-[calc(100vw-24px)] max-w-[360px] animate-[promotion-pop_280ms_ease-out]"
    >
      <div className="px-8 pb-10 text-center">
        <div className="text-4xl mb-6">✨</div>
        <p className="text-sm leading-[1.5] mb-8">{message}</p>
        {badge ? <p className="text-lg text-accent-bright mb-8">{badge}</p> : null}
        <Button variant="accent" size="xl" className="w-full" onClick={onClose}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

interface HudProps {
  reputationScore: number;
  status: string;
  solvedScenarios: number;
  totalScenarios: number;
  hint: string;
}

export function GameHud({
  reputationScore,
  status,
  solvedScenarios,
  totalScenarios,
  hint,
}: HudProps) {
  const level = getPromotionLevel(reputationScore);
  const stars = '⭐'.repeat(level.stars);

  return (
    <>
      <div className="absolute top-8 left-8 z-20 pixel-panel px-7 py-6 pointer-events-none max-w-[136px]">
        <p className="m-0 text-xs text-accent-bright mb-2">Mission</p>
        <p className="m-0 text-base">{solvedScenarios}/{totalScenarios}</p>
      </div>

      <div className="absolute top-8 right-8 z-20 pixel-panel px-7 py-6 pointer-events-none text-right max-w-[150px]">
        <p className="m-0 text-xs text-accent-bright mb-2">Reputation</p>
        <p className="m-0 text-sm">{status}</p>
        <p className="m-0 mt-2 text-xs text-text-muted">{stars}</p>
      </div>

      <div className="absolute left-4 right-4 bottom-5 z-20 pixel-panel px-8 py-6 pointer-events-none text-center">
        <p className="m-0 text-sm">{hint}</p>
      </div>
    </>
  );
}
