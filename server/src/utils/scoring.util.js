// Scoring rules shared by submission and hint services.
//
// Each unlocked hint reduces a challenge's award by 10% of its base points.
// The deduction is computed when the solve is created, so the resulting points
// are snapshotted in the solve and reward rows.

export const HINT_PENALTY_RATE = 0.1

export function pointsPerHint(basePoints) {
  return Math.floor(basePoints * HINT_PENALTY_RATE)
}

export function hintPenalty(basePoints, hintsUsed) {
  const perHint = pointsPerHint(basePoints)
  const used = Math.max(0, hintsUsed)
  const pointsDeducted = Math.min(basePoints, perHint * used)

  return {
    hintsUsed: used,
    pointsPerHint: perHint,
    pointsDeducted,
    awardedPoints: basePoints - pointsDeducted
  }
}
