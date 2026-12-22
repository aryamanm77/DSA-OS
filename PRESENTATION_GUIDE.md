# DSA-OS | Live demonstration

Use a fresh extracted copy with its own sample workspace. Run **start.bat** on Windows or **sh start.sh** on Linux or macOS. Let the greeting play or press Enter. Continue as Aryaman. Leave the server running. The sample Documents folder contains Agenda.txt, Queue.txt and Tree notes.txt.

Choose one script. The two runs create the same names, so use a fresh workspace or different names if you repeat them. On a phone, use the Dock to switch between Finder and DSA Inspector. The event log keeps recording.

## Three minutes

| Time | What to click | What to say |
|---|---|---|
| 0:00 | Show the desktop and point to the Dock. | “My project is DSA-OS. Where does a file go when I delete it? This macOS-style desktop lets me look inside a file manager written in C.” |
| 0:15 | Click Finder, then DSA Inspector. Choose **Window → Tile Finder and Inspector**. Click Documents and choose **Together** in Inspector. | “Finder makes changes. Inspector watches the same C data.” |
| 0:29 | Click the folder with a plus sign. Enter **Lab** and click Create. | “Lab is a new child of Documents. Follow the new line in the tree.” |
| 0:42 | Stay in Documents. Click the page with a plus sign. Create **Draft.txt**. | “C links a file and pushes a snapshot onto Undo.” |
| 0:55 | Right-click Draft.txt and choose **Move to Trash**. | “The file leaves the tree. It enters the linked list at HEAD. Its ID stays the same.” |
| 1:09 | Open Trash. Click **Put Back** beside Draft.txt. Close Trash with its red button. | “The list loses that entry and the tree gets the file back.” |
| 1:23 | Click empty space in Finder. Press Ctrl+Z. Wait, then press Ctrl+Shift+Z. | “Undo pops a saved state. Draft goes back to Trash. Redo reverses that change.” |
| 1:40 | In Finder search for **Draft** and press Enter. | “Each highlight is a name C checked. The matching ID identifies Draft.” |
| 1:55 | Select **Size** from the Name menu, then **Name** when the first sort finishes. | “The array holds file pointers. Watch C compare neighbours and move them into order.” |
| 2:13 | Open Print Center. Choose Agenda.txt and click **Add Job**. Choose Queue.txt and click **Add Job**. Minimize Print Center. | “The first job is at FRONT. The second joins at REAR.” |
| 2:30 | Reopen Print Center, click **Process Next**, then minimize it. | “The first job leaves first. Queue.txt now waits at the front.” |
| 2:43 | In Inspector click **C source and details** at the top right. Point to dequeue. | “Finder sends JSON over local HTTP. C changes the records and reports events. Inspector draws them. This is how a file manager uses data structures.” |

## Five minutes

| Time | What to click | What to say |
|---|---|---|
| 0:00 | Show the desktop, Documents shortcut and Trash. | “I am Aryaman. My project is DSA-OS. A file manager must find files, undo mistakes and handle jobs in order. I made these tasks visible on a macOS-style desktop.” |
| 0:22 | Open Finder from the Dock. Open DSA Inspector. Click **Window → Tile Finder and Inspector**. | “The left window is where I work. The right window shows what the C functions do.” |
| 0:39 | Choose Documents. Click **Together** in Inspector. Click **New Folder**, type **Lab**, then click Create. | “The tree has one root. A directory can have many children. Look for the new line between Documents and Lab.” |
| 1:01 | In the same folder choose **New File** and create **Draft.txt**. Select its node in Inspector. Point to the ID, then the top of Undo. | “Every file has an ID. C adds a link and saves the previous state so I can undo this edit.” |
| 1:26 | Right-click Draft.txt in Finder. Choose **Move to Trash**. Follow the tree, list and stack. | “C detaches the file. The new list entry stores the file and its old parent. HEAD points to this entry. The last link ends at NULL.” |
| 1:50 | Open Trash and click **Put Back** beside Draft.txt. Close Trash. | “The entry leaves the list. The same file returns to its parent. The number helps me check that it is the same record.” |
| 2:10 | Click Finder’s empty space. Press Ctrl+Z and wait. Point to the two stacks. | “My last edit was a restore. Undo pops a frame, so Draft moves back to Trash. Redo gets the outgoing state.” |
| 2:30 | Press Ctrl+Shift+Z. | “Redo puts Draft back. The most recent saved state comes out first. That is last in, first out.” |
| 2:45 | Type **Draft** in Finder search and press Enter. Watch Inspector. Click **Pause** and **Next step** if needed. Click **Live** before continuing. | “C visits the parent before its children. It checks each name and records which IDs match. Pausing the drawing leaves Finder usable.” |
| 3:12 | Select **Size** in the sort menu. Then choose **Name**. Click **Array** to enlarge it. | “C compares adjacent cells. It exchanges pointers when the left key is larger. Equal keys keep their order. The file links stay in place.” |
| 3:38 | Open Print Center. Choose Agenda.txt and click **Add Job**. Choose Queue.txt and click **Add Job**. Minimize the window with yellow. | “A print queue is first in, first out. Jobs join at the rear. Agenda is waiting at the front.” |
| 4:00 | Click Print Center in the Dock. Click **Process Next** and minimize it again. | “Agenda finishes first. The front pointer advances. Queue.txt is now both the first and last waiting job.” |
| 4:17 | Click **C source and details**. Show dequeue and its check for an empty queue. | “The function checks the queue before reading the front pointer. When the last job leaves, both pointers must become NULL.” |
| 4:36 | Close the source drawer. Open **Operation History** and select a delete operation. | “A local HTTP request sends an ID in JSON. C validates the ID, changes the records, saves them and logs events. Inspector reads those events. Replay leaves my files alone.” |
| 4:52 | Click **Live** and show Finder. | “One small file helped us see a tree, a linked list, stacks, a queue and an array.” |

If the animation moves too quickly, open **Operation History**, select the operation, then click **Replay from beginning** at 0.5×. Close the history drawer to see the whole drawing. Click **Live** before your next change.
