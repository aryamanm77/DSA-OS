# DSA-OS

**Experience Data Structures in Action.**

DSA-OS — A Web-Based Virtual Operating System Demonstrating Real-World Applications of Data Structures Using C Programming.

Aryaman · Data Structures and Applications · M25BCS304 · CSE, MITM

DSA-OS is the academic project name. The macOS-style desktop runs a local C11 server and an HTML, CSS and JavaScript desktop. It simulates a file system and printer. No real files are exposed to the virtual terminal. This is an independent educational project with no Apple affiliation.

![Finder and DSA Inspector displaying the live C directory tree](screenshots/23-tiled.png)

[Project report](report/DSA-OS-Report.pdf) · [Walkthrough](PRESENTATION_GUIDE.md) · [Test summary](COMPLETION.md) · [Hello preview](screenshots/20-hello.mp4)

## Start here

1. Clone this repository or extract the project into a writable folder. Keep the backend and frontend together.
2. On **Windows**, use **start.bat**. GitHub source downloads require GCC on PATH for the first build. See compiler setup below. The separately packaged Windows ZIP includes a prebuilt executable and runs with a double-click. Keep the console open during the demo.
3. On **Linux or macOS**, open Terminal in the extracted DSA-OS directory and run `sh start.sh`. The launcher compiles C locally and starts the server. See compiler setup below.
4. Open [DSA-OS on this computer](http://127.0.0.1:8080/) if the default browser does not open. Let the greeting play, or click anywhere or press Enter to skip it. Choose **Continue** under Aryaman. Opening index.html directly skips the server and will not work.
5. Open **Finder** and choose **Window → Tile Finder and Inspector**. Create a file in Documents. Watch it appear in Tree, then watch the undo snapshot enter Stacks. Use **Together** to see the affected structures at once. The [three- and five-minute scripts](PRESENTATION_GUIDE.md) cover the full demonstration.
6. To stop, save your edits, close the browser tab and press Ctrl+C in the server console. The current workspace is saved after each successful change.

The simulation shows Hello by default on each launch for classroom demonstrations. On a Mac, [Setup Assistant](https://support.apple.com/guide/macbook-air/set-up-your-mac-apd831707cb3/mac) guides the first setup. The greeting here uses original animated SVG paths, with the [Mac setup lettering](https://www.macrumors.com/how-to/clean-install-macos-monterey-with-erase-mac/) as a visual reference. The app draws each word live and works offline. Switch on **Reduce motion** for a static greeting. Open [the greeting directly](http://127.0.0.1:8080/#hello) to play the animation even if a saved setting usually skips it.

## Preparing a fresh computer

- Windows users who want to compile from source can install MinGW-w64 through [MSYS2](https://www.msys2.org/). In the UCRT64 shell run `pacman -S --needed mingw-w64-ucrt-x86_64-gcc`. Add the UCRT64 bin folder, normally `C:\msys64\ucrt64\bin`, to PATH. Check `gcc --version` in a new command prompt. From this directory run `start.bat build` to force a rebuild. Close the previous server first.
- Debian or Ubuntu users can install the compiler using `sudo apt update` followed by `sudo apt install build-essential`. On macOS run `xcode-select --install` and finish the command line tools installation. Check `cc --version` before running the shell launcher.
- Once a compiler is available, Linux and macOS users can alternatively run `make` and then `./dsa-os`. The Windows build command is `gcc -std=c11 -O2 backend/*.c backend/vendor/cJSON.c -o dsa-os.exe -lws2_32`.
- The application works offline. Compiler installation and installation of optional test tools can require internet access. The packaged executable and all runtime assets are local.
- The verified environment was Windows with MinGW GCC 6.3.0 and Chrome. The POSIX launcher and code paths are supplied for Linux and macOS but were not run on those platforms.

## During the demonstration

| Action | How to do it |
|---|---|
| Rehearse startup | Open [Hello](http://127.0.0.1:8080/#hello) to preview the handwritten English greeting. The preview preserves your profile and files. Select **Skip Hello and start faster on return** to go straight to the clock on later visits. |
| Work with folders | Double-click a record, use the sidebar or click a breadcrumb. Desktop shortcuts open with a single click. On narrow screens tap the item, then Open. Swipe the shortcuts row to browse it. |
| Change files | Use the plus tools or right-click. Ctrl-click selects several items. Use Actions, Ctrl+C, Ctrl+X, Ctrl+V, F2 or Delete. C selects an unused name for each same-folder copy. |
| Search or sort | Enter a name fragment in the Finder search box and press Enter. Clear the box or change folders to leave results. The dropdown sorts the current directory by name, byte size or creation time. |
| Inspect the algorithms | Open **DSA Inspector**. Choose Tree, Linked List, Stacks, Queue or Array. Zoom, pan, select a node or fold a branch. Use **Lock** to keep one structure on screen during changes. |
| Review a change | **Operation History** filters by structure or operation. Choose an entry, step, pause or replay at 0.25× to 10×. **C source and details** shows the associated function and costs. **Live** returns to the current workspace. |
| Save text | Double-click a text file. Save with Ctrl+S or use Save As to create a new file. |
| Restore deleted work | Trash → Put Back. Conflicts leave the item in the bin. Rename the conflicting live item and retry. If its parent has disappeared the item returns to the home folder. |
| Undo or redo | Open Undo & Redo or use Ctrl+Z and Ctrl+Shift+Z outside text inputs. A new file edit clears redo. Permanent deletion clears both stacks. |
| Print | Select a file, click Add Job and choose Process Next. Pause blocks processing. Jobs are filename records and never reach a physical printer. |
| Switch windows | Use the dock or Window menu. Drag the title bar or resize at the bottom-right corner. Green maximizes. The top-right icon enters application full screen. Esc exits. |
| Launch applications | Open Launchpad from the search grid or use Spotlight to search apps and files. Try Alt+Space if the operating system does not intercept it. |
| Change appearance | Use the top-right controls or System Settings. Choose a wallpaper, light or dark appearance and reduced motion. |

### Desktop and folder icons

The wide Dock has 18 icons. A smaller Dock keeps the core tools available on narrow screens. Open Launchpad to see the installed apps and a separate collection of 72 Mac-style icon designs. Choose artwork in the library, then select a folder. Right-click that folder in Finder and choose **Restore Folder Icon** to undo the appearance change. Folder artwork is a local browser preference.

The nine additional apps are small browser tools. Try Calculator, Calendar, Clock, Reminders or Notes. Notes can save a copy to Documents through C. Mail prepares local drafts. Photos and Music can open files you choose. Safari offers shortcuts to sites that need an internet connection. The simulation has no Apple account, email delivery or cloud synchronization.

### DSA Inspector

Use the desktop Window menu to tile Finder and Inspector. In a narrow window switch between them with the Dock. Keep using Finder, Trash, Terminal or Print Center while playback is paused. The inspector observes those requests and never sends an edit during replay.

1. The C request handler starts an operation, records its input and takes a diagram snapshot. File bodies are omitted from these snapshots.
2. The functions performing the work emit events with structure, action, identifiers and function name. For example, recycling detaches a branch and links a bin record. C also records the history push. Errors discard tentative events and carry the server's message.
3. C saves committed changes, records the final diagram, timing and record allocation counts, and retains recent operations in memory. Each comparison in insertion sort includes the C array indices, swap decision, pass and resulting IDs.
4. Inspector requests new records using a session ID and cursor. It draws the returned changes in order. Missed history and server restarts trigger synchronization. Open Inspector after an operation and select it in Operation History to study its trace.

### Terminal

The prompt begins as `aryaman@MacBook-Air ~ %`. Use Up and Down for earlier commands and Tab for command names. Use quotes around paths with spaces. The following is a sequence for a fresh practice workspace.

```text
whoami
pwd
ls
mkdir Lab
cd Lab
touch notes.txt
cp notes.txt second.txt
mv second.txt revised.txt
find revis
tree
rm revised.txt
trash
undo
redo
```

Run `trash` to see the numeric identifier and then type `restore` followed by that identifier. Use `cd ..`, `cd ~`, `help` and `clear` as needed. Relative and absolute paths refer only to the virtual tree. No pipes, real commands or shell expansion are implemented.

## Source map

| File | Responsibility |
|---|---|
| backend/os.h | Shared Node, Bin, Frame, Files and Job declarations and limits |
| backend/main.c, server.c | Entry point, localhost sockets and static asset allowlist |
| backend/api.c | Request dispatch, validation, snapshots and JSON result summaries |
| backend/journal.c | Collect events and before/after diagrams, count allocations and serve incremental updates |
| backend/filesystem.c | General tree, seed data, virtual paths and ownership |
| backend/linkedlist.c | Recycle list insertion, lookup, unlink, restore and purge |
| backend/stack.c | Bounded undo and redo using snapshots |
| backend/queue.c | FIFO print queue, cancellation, pause and completion |
| backend/algorithms.c | Preorder traversal, name matching and stable insertion sort |
| backend/persistence.c | JSON save, validation and pointer reconstruction |
| backend/terminal.c | Restricted command interpreter calling the same backend |
| frontend/app.js, apps.js | Boot, windows, input handling and application views |
| frontend/inspector.js, inspector.css | Diagrams, playback, filters, C source and live updates |
| frontend/apple.js | Additional app views and folder icon library |
| frontend/icons.js, style.css | Original application artwork, layout and animation |
| tests/assets.py | Refresh C excerpts after changing functions. Run from the project root. |

### API

All endpoints below use POST to `/api/<operation>` with Content-Type application/json. Use an empty JSON object for operations with no input. An edit response includes data with nodes, bin, undo, redo, waiting, done, paused, serial and user. Each node has an ID, parent ID, name, kind flag, creation timestamp, size and path. Text records also contain text. Times are Unix seconds. The before and after arrays count active nodes, bin entries, undo, redo and pending jobs. Invalid input yields HTTP 400 with an error string.

| Operations | Request fields |
|---|---|
| init, state, bin, history, jobs | {} |
| events | session, since (last operation ID), revision. Returns items, cursor, latest, oldest, session, revision and gap. A gap or changed revision also supplies data. |
| open | parent (record a directory lookup) |
| viewSearch | parent, key (refresh existing results without a duplicate event) |
| profile | name |
| create | parent, name, dir (1 folder or 0 file), optional text |
| save | id, text, optional original for stale edit checking |
| list, sort | parent, key (name, size or date). Sort also returns comparison steps. |
| tree, search | parent, optional key. Responses contain order and hits. |
| binSearch | key |
| rename | id, name |
| move, copy | id, parent, optional name |
| delete, restore, purge | id |
| restoreAll, empty, undo, redo | {} |
| enqueue, cancel | file id to enqueue or job id to cancel |
| pause, resume, dequeue, reset | {} |
| terminal | line, cwd (directory ID, home is 3) |

Example from PowerShell while the server runs

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8080/api/tree -Method Post -ContentType application/json -Body '{"parent":3}'
```

### State and limitations

- The server binds to 127.0.0.1. Only browsers on that machine can reach it. Use device emulation for a phone-sized demonstration on the laptop. Physical mobile browsers were not verified. The local profile is not a security boundary. Keep the server local.
- The first run creates dsa-state.json in the working directory. Stop the server before copying that file as a backup. A malformed save is rejected. Move it to a safe backup location before restarting for fresh data. Use one server per project folder. An open Inspector polls for changes, including operations from other clients. Concurrent edits can conflict.
- The display name, tree, bin and job records persist. Changing the display name keeps /Users/Aryaman fixed. The picture, wallpaper, theme and startup preferences are stored for the browser origin. Undo and redo are held in C memory across page reloads but are lost when the server stops. An in-app restart reloads the interface.
- The project is sized for classroom use. It supports 256 total live and recycled records, depth 18, 80-byte names, 8,192-byte text files, 24 frames per stack, 64 pending jobs and 64 recent completions. Folder size is zero for sorting. Equal sort keys retain sibling order. Playback includes every comparison. The journal retains up to 64 operations within a 12 MiB budget. If the cursor falls behind, C reports a gap and sends the current state. Closing the server clears the journal.
- Names are compared case-insensitively for ordinary English letters. Built-in directories are protected. Multi-item actions run in sequence with one history record per item. If a later operation fails, earlier ones may have succeeded. Permanent deletion discards both history stacks. System Settings → System → Restore Sample Files overwrites the file tree, bin and printer data.
- Changes are saved to a temporary file and replaced on disk. This is a small single-process educational server. Do not store sensitive data here.

### Verification

Run from the project root. The test servers use temporary data and separate ports. Do not start another test instance on the same port.

1. Compile first. Run `python tests/api.py` with Python 3 on port 18087. Run `python tests/journal.py` for event ordering, storage limits, replay data and restart checks on port 18093.
2. In PowerShell run the commands below for the allocation test.

```powershell
gcc -std=c11 tests/cleanup.c (Get-ChildItem backend/*.c -Exclude main.c,server.c).FullName backend/vendor/cJSON.c -o cleanup.exe
.\cleanup.exe
```

On POSIX use `cc -std=c11 tests/cleanup.c backend/{algorithms,api,filesystem,journal,linkedlist,persistence,queue,stack,terminal}.c backend/vendor/cJSON.c -lm -o cleanup` in Bash or Zsh, then `./cleanup`.

3. For browser checks install Node.js and Chrome. Run `npm install --no-save playwright` in the project directory, then `node tests/browser.cjs`. This launches a temporary copy on port 18089, exercises the UI, and refreshes the screenshots. Run `node tests/additional.cjs` for extra profile, copy, confirmation and phone-width checks on port 18090. Run `node tests/inspect.cjs` on port 18092 for the icon library, apps, tiled views, history and recovery. This test intentionally stops its own server, so a connection refusal during the outage is expected. These development tools are optional for the live presentation.

See the [completion report](COMPLETION.md), [event results](tests/journal-results.txt), [Inspector results](tests/inspect-results.txt) and [cleanup results](tests/cleanup-results.txt). The captured [backend results](tests/results.txt), [browser results](tests/browser-results.txt) and [additional results](tests/additional-results.txt) record the Windows run. The memory test counts outstanding owned records and cJSON allocations in a 50-cycle scenario. It is not an exhaustive memory safety analysis.

## Academic materials and credits

- [Editable report](report/DSA-OS-Report.docx) and [print report](report/DSA-OS-Report.pdf). Replace the USN, semester, section, faculty and academic year fields in Word, including the year in the footer. The contents page is manually numbered. Recheck it after substantial edits and export the updated PDF.
- [Viva guide](VIVA_GUIDE.md), [print guide](report/Viva-Guide.pdf), [revision sheet](report/Revision-Sheet.pdf), [presentation scripts](PRESENTATION_GUIDE.md) and [screenshots](screenshots/).
- The [Anathema repository](https://github.com/summythq/anathema) and [film](https://anathema.summyt.net/) informed the startup proportions and desktop styling. The interface uses custom SVG application artwork and a generated bay wallpaper. Visual references for the icons include the [macOS Tahoe screenshot library](https://512pixels.net/projects/aqua-screenshot-library/macos-26-tahoe/). No Apple system binaries, reference screenshots or bootloader code are included.
- The white [Apple symbol from Font Awesome Free](https://fontawesome.com/icons/apple?f=brands&s=solid) is credited to Fonticons, Inc. The icon is used with a white fill under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The notice is in frontend/assets/Font-Awesome-LICENSE.txt. Apple and macOS are trademarks of Apple Inc.
- [cJSON 1.7.19](https://github.com/DaveGamble/cJSON/tree/v1.7.19) is included with its MIT license. Local Lucide symbols and the Inter font files have notices in frontend/assets/.
