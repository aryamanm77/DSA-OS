# DSA-OS upgrade report

The local C server owns the virtual workspace. In Finder choose **Window → Tile Finder and Inspector**, create a file and click **Together** to see the changed structures. Use **Operation History** to review a previous request.

## What changed

- Added DSA Inspector with live C events, linked diagrams, step controls, speed selection, replay, filters, view locking, source excerpts and error details. The five views cover the directory tree, Trash list, two history stacks, print queue and sort array.
- Replaced the two separate tutorial and diagram apps. Removed their menus, old screens, scripts, unused artwork and font. The new tool observes operations from existing apps.
- Expanded the desktop Dock to 18 icons. Launchpad includes 72 selectable Mac-style folder designs. Nine new lightweight apps cover notes, reminders, local drafts, media, calendar, calculator, clock and website shortcuts.
- Recreated the handwritten English greeting, removed the two visible greeting controls and centered the profile, name and Continue button. Kept Aryaman as the default user.
- Updated the 19-page college report, architecture and flow diagrams, screenshots, 41 viva questions, revision sheet and both timed walkthroughs. Academic fields without supplied values remain editable placeholders.

## Implementation

| Files | Work |
|---|---|
| backend/journal.c, os.h, api.c, server.c | Group requests, capture before and after diagrams, report errors and provide incremental event polling. |
| backend/filesystem.c, linkedlist.c, stack.c, queue.c, algorithms.c, terminal.c | Record real operations, identifiers, comparison results and pointer changes. |
| frontend/inspector.js, inspector.css | Draw diagrams, follow the selected event, show history and code, tile windows and handle reconnection. |
| frontend/index.html, app.js, apps.js, apple.js, icons.js, style.css, assets/ | Startup, Finder, menus, Dock, local app tools, icon library and bundled resources. |
| tests/, screenshots/, report/, README.md, VIVA_GUIDE.md, PRESENTATION_GUIDE.md | Reproducible checks, evidence and teaching materials. |

The instrumentation covers request and dispatch, terminal commands, edit, lookup, attach, detach, cloneTree, freeTree during purge, recycle, findBin, restore, purge, push, pop, history, enqueue, dequeue, cancelJob, traverse and sortFiles. recordPair records each real comparison and exchange. allocate and release update record counts. Background listing and refresh requests avoid duplicate history entries.

## Verification

The Windows build used MinGW GCC 6.3.0 in C11 mode with -Wall, -Wextra and -Wpedantic. Compilation produced no warnings. The test suites ran with separate temporary workspaces.

| Suite | Result | Examples |
|---|---|---|
| [C HTTP API](tests/results.txt) | 36 passed | Validation, copy, restore, undo, print and persistence |
| [Journal](tests/journal-results.txt) | 26 passed | 40 rapid changes, 780 comparisons in one sort, expired cursor and restart |
| [Chrome](tests/browser-results.txt) | 54 passed | Startup, desktop, apps and readable phone layout |
| [Additional Chrome checks](tests/additional-results.txt) | 11 passed | Automatic greeting, saved profile, file actions and phone editing |
| [Inspector](tests/inspect-results.txt) | 22 passed | Icon picker, nine tools, tiled views, filters, replay isolation, pause, errors, dark mode and reconnection |
| [C cleanup](tests/cleanup-results.txt) | Passed separately | 50 cycles and 1,500 snapshots. Zero outstanding tracked application records or cJSON allocations. |

All 149 API and browser checks passed. The Inspector test deliberately shuts down its temporary server. Chrome recorded a connection refusal during that outage and the test verified recovery after restart.

## Scope and limitations

- This browser simulation uses locally drawn icons and lettering. The profile screen provides no authentication. Printing, email drafts and website shortcuts are classroom tools. External sites need a network connection.
- The journal is in memory, bounded to 64 operations and 12 MiB. Inspector polls after operations and displays recorded steps. A long trace can lag behind live changes. Click **Live** to catch up. Server restarts clear traces and undo history.
- Tests ran on Windows with Chrome and emulated phone sizes. Physical phones, other browsers and the Linux and macOS launchers remain unverified. This MinGW installation could not compile the sanitizer build. The cleanup counts cover only exercised paths.
- The Git repository contains source and supporting materials. The Windows ZIP also contains the compiled server. Both exclude personal workspace state. Existing saved files, including any earlier welcome note, remain untouched.
