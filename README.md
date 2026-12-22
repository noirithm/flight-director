# Flight Director

A release readiness board for Jira, built on Atlassian Forge. Six checks report GO, HOLD, NO-GO or UNVERIFIED for a project, each with a confidence level and the issues behind it. The board refuses to say GO on data it cannot trust.

The same answer is available in three places: the board inside Jira, a Rovo agent, and a read-only MCP tool for outside AI clients.

## Try it

Install the app from the link on the project's Devpost page. The board and the built-in sample release work on any Jira Cloud site. The Rovo agent and the MCP tool need Rovo enabled on the site, and the MCP tool also needs an admin to enable tool exposure under Connected apps.

## The checks

- Data Trust: how complete the open issues are (assignee, component, recent update). Below 80% the board will not say GO.
- Blockers: unresolved issues marked as blockers (the label blocker, priority Blocker, or a "Blocks" link) make the call NO-GO. Priority Highest alone gives HOLD.
- Stalled Work: in-progress issues with no update for 7 days or more.
- Overlapping Changes: components with in-progress work assigned to different people.
- Docs Coverage: in-progress issues linked to a Confluence page.
- Single-Owner Risk: one person, or one component, carrying the open work.

A confirmed blocker means NO-GO. Otherwise low data trust means UNVERIFIED, and otherwise the worst check wins.

## How it is built

- jira:projectPage with a Custom UI (React) front end and Forge resolver functions.
- Product event triggers write a per-project version stamp to Forge storage, and the board reloads when it changes.
- rovo:agent with two actions: a read-only readiness check and a narrow action that creates one follow-up task after the user confirms. The task text is built by the app from real results, not by the model.
- rovo:mcp exposes only the read-only check.
- All Jira calls run as the signed-in user. Scopes: read:jira-work, write:jira-work, storage:app.

All checks are pure functions over one normalized snapshot of the project's open issues (src/stations), so the board, the agent, the MCP tool and the sample release run the same code.

## Project layout

    manifest.yml              Forge modules, permissions and runtime
    src/index.js              resolver for the board
    src/rovo.js               Rovo agent and MCP actions
    src/followup.js           follow-up task creation
    src/stations/             the six checks
    src/snapshot.js           loads and normalizes a project's issues
    src/sample.js             built-in sample release
    static/hello-world/       React front end

## Develop

You need Node.js 22 or 24, the Forge CLI and an Atlassian developer site.

    npm install
    cd static/hello-world && npm install && npm run build && cd ../..
    forge login
    forge deploy
    forge install

## Limits

It checks one project at a time. The thresholds are product decisions, shown in the Details panel on each card. The quality of the Blockers check depends on how a team uses priority and labels.
