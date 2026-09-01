-- 0066_hackathon_chat.sql
-- Real-time text chat, three-tier per Gather.town's own model: team, mentor DM,
-- and room ("nearby"). Only team/mentor_dm channels persist here — room chat
-- stays ephemeral, relayed only through venue-websocket-service with no DB
-- write, matching the existing whiteboard chat precedent (docs/hackathon-
-- service-design.md §6.1: "no persistence across events — ephemeral for the
-- session"). Owned by hackathon-team-service, since it already owns
-- hackathon_teams and hackathon_mentors (0016) that team/mentor_dm channels
-- key off of.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('c0000066-0001-4000-8000-000000000001', 'hackathon_chat_channel_type', 'TEAM', 'Team', 1, true),
    ('c0000066-0001-4000-8000-000000000002', 'hackathon_chat_channel_type', 'MENTOR_DM', 'Mentor DM', 2, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS hackathon_chat_channels (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    channel_type VARCHAR(32) NOT NULL,
    team_id VARCHAR(36) REFERENCES hackathon_teams(id), -- set when channel_type = 'TEAM'
    -- Set when channel_type = 'MENTOR_DM' — a 1:1 thread, not team-scoped, so
    -- it's identified by its two participants rather than team_id.
    participant_a_user_id VARCHAR(36),
    participant_b_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_chat_channels_event
    ON hackathon_chat_channels (event_id, channel_type) WHERE deleted_at IS NULL;

-- One team channel per team, created lazily on first message rather than at
-- team-creation time — most teams may never use chat, no reason to pre-create.
CREATE UNIQUE INDEX IF NOT EXISTS idx_hackathon_chat_channels_team_unique
    ON hackathon_chat_channels (team_id) WHERE channel_type = 'TEAM' AND deleted_at IS NULL;

-- One DM channel per participant pair per event — participant_a/b are always
-- stored with the lexicographically smaller user_id first so the same pair
-- can't accidentally get two channels in either order.
CREATE UNIQUE INDEX IF NOT EXISTS idx_hackathon_chat_channels_dm_unique
    ON hackathon_chat_channels (event_id, participant_a_user_id, participant_b_user_id)
    WHERE channel_type = 'MENTOR_DM' AND deleted_at IS NULL;

-- Messages are append-only, never edited or hard-deleted — same immutability
-- as every other log/ledger table in this codebase; a moderation "remove"
-- action sets deleted_at rather than mutating body.
CREATE TABLE IF NOT EXISTS hackathon_chat_messages (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    channel_id VARCHAR(36) NOT NULL REFERENCES hackathon_chat_channels(id),
    sender_user_id VARCHAR(36) NOT NULL,
    body VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_chat_messages_channel
    ON hackathon_chat_messages (channel_id, created_at) WHERE deleted_at IS NULL;
