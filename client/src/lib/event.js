export const EVENT_SLUG = 'project-unknown-2026'

export const challengesPath = `/events/${EVENT_SLUG}/challenges`

export function challengePath(challengeSlug, eventSlug = EVENT_SLUG) {
  return `/events/${eventSlug}/challenges/${challengeSlug}`
}
