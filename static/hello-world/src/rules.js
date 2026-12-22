export const RULES = {
  'data-trust':
    'Scores how complete the open issues are: an assignee set, a component set, and an update in the last 30 days. At 80% or more the data is trusted. Below that the board will not say GO. With fewer than 5 open issues there is too little to judge.',
  blockers:
    'NO-GO when an unresolved issue is marked as a blocker: it carries the label blocker, has the priority Blocker, or blocks another unresolved issue through a "Blocks" link. If none is marked but some unresolved issues have the priority Highest, the check says HOLD. Priority alone never makes a release NO-GO, because teams use it in different ways.',
  'stalled-work':
    'Lists in-progress issues that have had no update for 7 days or more. Work that is not moving is a release risk.',
  'overlapping-changes':
    'Finds components where in-progress issues are assigned to different people, because that is where conflicts and duplicated work start. Confidence depends on how many in-progress issues have a component.',
  'docs-coverage':
    'Checks whether in-progress issues link to a Confluence page. At most the 25 most recently updated in-progress issues are checked.',
  'single-owner':
    'Flags one person holding 50% or more of the assigned open work, or a component whose assigned open work sits with one person. Needs at least 5 assigned issues.',
};
