// Components
export { Hero } from './components/EventLanding/Hero';
export { Hero as HomeHero } from './components/Home/Hero';
export { LiveEventsStrip } from './components/Home/LiveEventsStrip';
export { HowItWorks } from './components/Home/HowItWorks';
export { VenueShowcase } from './components/Home/VenueShowcase';
export { GamificationShowcase } from './components/Home/GamificationShowcase';
export { StatsBand } from './components/Home/StatsBand';
export { FinalCta } from './components/Home/FinalCta';
export { Schedule } from './components/EventLanding/Schedule';
export { Prizes } from './components/EventLanding/Prizes';
export { Sponsors } from './components/EventLanding/Sponsors';
export { RegisterButton } from './components/EventLanding/RegisterButton';
export { ParticipantForm } from './components/Registration/ParticipantForm';
export { TeamSelection } from './components/Registration/TeamSelection';
export { AvatarCustomizer } from './components/Onboarding/AvatarCustomizer';
export { StepBasics } from './components/HostWizard/StepBasics';
export { StepSchedule } from './components/HostWizard/StepSchedule';
export { StepJudging } from './components/HostWizard/StepJudging';
export { StepPrizes } from './components/HostWizard/StepPrizes';
export { StepReview } from './components/HostWizard/StepReview';
export { VenuePreviewStrip } from './components/EventLanding/VenuePreviewStrip';
export { TeamInfo } from './components/TeamDashboard/TeamInfo';
export { MemberList } from './components/TeamDashboard/MemberList';
export { JoinRequests } from './components/TeamDashboard/JoinRequests';
export { SubmissionPreview } from './components/TeamDashboard/SubmissionPreview';
export { SubmissionComments } from './components/TeamDashboard/SubmissionComments';
export { RoomDecoratePanel } from './components/TeamDashboard/RoomDecoratePanel';
export { VisibilityToggle } from './components/TeamDashboard/VisibilityToggle';
export { JudgeDashboard } from './components/Judging/JudgeDashboard';
export { Scorecard } from './components/Judging/Scorecard';
export { ConflictOfInterestGuard } from './components/Judging/ConflictOfInterestGuard';
export { VenueRenderer } from './components/Venue/VenueRenderer';
export { VenueMapPreview } from './components/Venue/VenueMapPreview';
export { Avatar } from './components/Venue/Avatar';
export { InteractiveObject } from './components/Venue/InteractiveObject';
export { ChatOverlay } from './components/Venue/ChatOverlay';
export { MediaPanel } from './components/Venue/MediaPanel';
export { LeaderboardOverlay } from './components/Venue/LeaderboardOverlay';
export { QueueModal } from './components/Venue/QueueModal';
export { VenueObjectPanel } from './components/Venue/VenueObjectPanel';
export { VenueRoom } from './components/Venue/VenueRoom';
export { MentorPicker } from './components/Venue/MentorPicker';
export { DecorationLayer } from './components/Venue/DecorationLayer';
export { Minimap } from './components/Venue/Minimap';
export { VirtualDPad } from './components/Venue/VirtualDPad';
export { ShortcutsPanel } from './components/Venue/ShortcutsPanel';
export { CoverageGrid } from './components/shared/CoverageGrid';
export { LeaderboardTable } from './components/shared/LeaderboardTable';
export { Badge } from './components/shared/Badge';
export { CountdownTimer } from './components/shared/CountdownTimer';
export { StatusIndicator } from './components/shared/StatusIndicator';
export { AvailabilityToggle } from './components/shared/AvailabilityToggle';
export { WaveToast } from './components/shared/WaveToast';
export { XpBar } from './components/shared/XpBar';
export { HqNav } from './components/shared/HqNav';
export { OrganizerConsole } from './components/Organizer/OrganizerConsole';
export { AnnouncementBroadcaster } from './components/Organizer/AnnouncementBroadcaster';
export { ModerationPanel } from './components/Organizer/ModerationPanel';

// Hooks
export { useEvent } from './hooks/useEvent';
export { useEventBySlug } from './hooks/useEventBySlug';
export { useEvents } from './hooks/useEvents';
export { useEventExtras } from './hooks/useEventExtras';
export { useTeam } from './hooks/useTeam';
export { useSubmissions } from './hooks/useSubmissions';
export { useJudging } from './hooks/useJudging';
export { useVenue } from './hooks/useVenue';
export { useVenueToken } from './hooks/useVenueToken';
export { useSurvey } from './hooks/useSurvey';
export { useMyTeam } from './hooks/useMyTeam';
export { useMentors } from './hooks/useMentors';
export { useVoting } from './hooks/useVoting';
export { useTeamGamification } from './hooks/useTeamGamification';
export { useOrganizerMetrics } from './hooks/useOrganizerMetrics';

// Types
export type {
  Event,
  Team,
  Submission,
  Scorecard as ScorecardData,
  Judge,
  Prize,
  Sponsor,
  ScheduleItem,
  VenueToken,
  Vote,
  LeaderboardEntry,
  AvatarState,
  CoverageGrid as CoverageGridData,
  CoverageGridCell,
  InteractiveObject as InteractiveObjectData,
} from './utils/types';
