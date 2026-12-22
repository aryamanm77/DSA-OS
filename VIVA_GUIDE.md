# DSA-OS viva guide

## Start with the problem

### What I built

DSA-OS is the project name. It means Data Structures and Applications Operating System. The interface simulates macOS. I can open it in a browser and use virtual files, an editor and a print queue. I can also see the records behind each action. It is a simulation and has no control over the laptop’s hardware.

### Why I chose this project

A student may remember a definition but find it hard to explain why an application uses that structure. I chose actions I already know. A folder can hold many files. A deleted file should be recoverable. The latest edit should be undone first. A printer should serve the oldest job first.

### Five ways to organize information

A data structure is a way to store related information so that a program can work with it. An algorithm is a sequence of steps that acts on that information.

**General tree.** Think of a family tree. The root is the start. A parent can have many children. In DSA-OS the root is /. Documents is a child of Aryaman. Agenda.txt is a child of Documents. A node without children is a leaf.

**Linked list.** Imagine a treasure hunt. Each clue tells you where to go next. HEAD gives the first bin entry. Each entry has a NEXT pointer. NULL means the chain ends.

**Stack.** Think of clean plates. Push adds a plate on top. Pop removes the top one. Last in, first out is LIFO. The undo and redo stacks hold earlier versions of the files and bin.

**Queue.** Think of people at a ticket counter. A new person joins the rear. The front person is served first. First in, first out is FIFO.

**Array.** Think of numbered seats in a row. The first position in C is index 0. C places pointers to a folder’s children in an array for sorting. The actual child links stay unchanged.

### One example to remember

Delete Agenda.txt, then restore it, then press Undo. Undo reverses the restore, so the file goes back into the bin. Say the result before you click. This shows that you understand the last action.

## Reading the C code

### Symbols and memory

A struct groups related fields. A Node stores an ID, a name, a type, a creation time, optional text and links. A pointer stores the address of another object. The expression n->name reads a field through a pointer.

The operator & gives an address. The operator * follows an address or declares a pointer. A double pointer lets a function change a link stored elsewhere. NULL means no object.

malloc requests a block of memory. calloc also sets the bytes to zero. DSA-OS uses allocate, a checked wrapper around calloc. release calls free to return owned storage. A freed address must never be followed again.

### attach in filesystem.c

**void attach(Node *p, Node *n)** takes a parent and the node to insert. It returns no value. The caller has already checked the destination.

**Node **slot = &p->child** remembers the location of the first child link. The link itself might be empty.

**while (*slot)** keeps going while that link points to a child.

**slot = &(*slot)->sibling** moves to the location of the next sibling link.

***slot = n** fills the first empty link with the new node’s address.

**n->parent = p** records the reverse link so we can move up one level.

### recycle in linkedlist.c

**Bin *b = allocate(sizeof *b)** reserves space for one new list entry.

**b->item = n** keeps the subtree address. There is no need to duplicate the file here.

**b->origin = n->parent->id** remembers which directory should receive the file later.

**b->deleted = NOW** stores the deletion time.

**pathOf(n->parent, b->path)** records a readable location before the parent link is removed.

**detach(n)** connects the neighbouring siblings and clears this node’s old links.

**b->next = fs.head** points the new entry to the previous first entry.

**fs.head = b** makes the new entry the start of the list.

## Following an operation

### pop in stack.c

**Frame *pop(Frame **top)** accepts the address of the top link. It can work with either stack.

**Frame *f = *top** remembers the current first frame.

**if (f)** protects the next line from reading through an empty pointer.

***top = f->next** changes the caller’s top to the next frame.

**return f** hands the old top to history. The caller uses the saved files before releasing the frame.

### traverse in algorithms.c

**add(order, cJSON_CreateNumber(n->id))** appends the current ID to the visit list before any child.

**int hit = matches(n->name, key)** checks whether the name contains the requested text.

**add(hits, cJSON_CreateNumber(n->id))** records a match as an ID.

**for (Node *c = n->child; c; c = c->sibling)** starts at the first child and moves across the sibling chain.

**traverse(c, order, hits, key)** repeats the same work one level lower. A leaf has no children, so the loop runs zero times and the function returns.

### From a click to a saved change

Finder sends a small JSON message to the local HTTP server. For example, a delete request includes the ID. C chooses the operation, looks up the ID and checks permissions on the virtual node. It saves a snapshot for undo and calls recycle.

C writes the current state to a temporary file and replaces dsa-state.json. It returns JSON with the updated tree and list. JavaScript draws the windows from that response. Terminal calls the same operations. Terminal never launches a host shell.

### How Inspector sees the change

The request function in journal.c groups the C events for this click. It records diagram data before and after the change. The browser asks /api/events for new entries and draws the links using IDs. Playback uses the saved entries. It never repeats the deletion.

### Sorting three records by hand

Take Tree notes, Agenda, Queue. Compare Tree notes with Agenda and swap them. Compare Tree notes with Queue and swap them. Compare Agenda with Queue and stop. The final order is Agenda, Queue, Tree notes. There were three comparisons and two exchanges.

## Explaining running time

### Read the symbols aloud

Big O describes how work grows when the input grows. O(1) means constant work. O(n) means a scan that can grow with the number of records. O(n squared) can mean comparing many pairs. These are growth rates, not seconds.

### Costs in this implementation

**Tree.** With n records, lookup or a preorder walk can visit n nodes. Recursion needs space proportional to the height h. Searching for a substring can cost O(n × l × m) for name length l and search text length m. Both lengths are bounded.

**Siblings.** With d children, attaching at the end, unlinking a specific sibling or checking a duplicate can take O(d). Copying a branch with s records and t text bytes costs O(s + t) once the destination has been checked.

**Bin.** Putting an entry at HEAD takes O(1). Deletion also builds a path and locates the sibling link. Restore may scan b entries and n tree nodes and then check d siblings. Its main steps cost O(b + n + d).

**History.** A push or pop changes a fixed number of links. The bounded history also checks up to 24 frames. Creating a complete snapshot takes O(n + t), including detached records. Freeing an old snapshot costs work too.

**Printer.** Linking at the rear or unlinking the front is O(1). The capacity check scans q waiting jobs. Cancellation also costs O(q). The completed list keeps at most 64 records.

**Array.** Insertion sort on k children costs O(k) when already sorted and O(k squared) in the worst case. The pointer array uses space for up to 256 entries. C keeps every comparison for playback. Recording adds O(k squared) space in the worst case.

### Be precise in the viva

Say “the pointer update is constant time” when that is what you mean. The complete HTTP request also counts records, serializes the state and may save it to disk. The total request takes longer than a single link change.

### Strengths and limits

The applications share one source of truth, work offline and show repeatable examples. Storage and history are deliberately small. The queue simulates printing. The server handles one local request at a time. There is no real user authentication.

## Easy viva questions

**1. What does DSA-OS stand for?** Data Structures and Applications Operating System.

**2. What problem does it solve?** It connects abstract data structures with actions students can see and repeat.

**3. Is it bootable?** No. A local C server and a browser simulate a desktop.

**4. What is a node?** A single record with data and links to other records.

**5. What is the root?** The first node of the tree. Here its name is /.

**6. Why a general tree?** A directory can have any number of children within the storage limit.

**7. What is insertion?** Adding a new record in the right place. Creating a folder inserts a tree node.

**8. What is deletion?** Removing a record from a structure. A normal file deletion transfers it to the bin.

**9. What is traversal?** Visiting records in a defined order. Here preorder visits a parent before its children.

**10. What is LIFO?** Last in, first out. The latest saved state is the first available for undo.

**11. What is FIFO?** First in, first out. The oldest waiting print job is processed first.

**12. What does NULL mean?** A pointer has no object to point to, such as the link after the last bin entry.

**13. Why is an array used?** It gives convenient numbered positions for comparing and exchanging file pointers.

**14. What does whoami print?** Aryaman by default. It returns the current display name after a profile change.

### Practice aloud

Open Documents. Name its parent and three children. Point to a child without looking at the sidebar. Predict what DSA Inspector will show when you delete it.

## Medium viva questions

**15. Why does each file need an ID?** Names can repeat in different folders. An ID stays the same across moves and renames.

**16. How does C prevent duplicate names?** It scans the proposed parent’s children and compares names without case for ordinary English letters.

**17. How is an empty directory represented?** Its child pointer is NULL and its directory flag is set.

**18. How does a file differ from a folder?** A file stores text. A folder owns child links and cannot receive file text.

**19. What is a deep copy?** Every copied node and text buffer is independent. Editing the duplicate cannot change the original.

**20. Where is the previous file location saved?** Each bin entry stores a parent ID and the path at the time of deletion.

**21. Why are two stacks useful?** One holds undo states. The other keeps the changes reversed by undo.

**22. What happens after undo followed by a new edit?** The old redo branch is discarded because the current state now has a different future.

**23. What is recursion?** A function calling itself on a smaller piece of the problem. The traversal processes each child subtree.

**24. What is JSON?** A text format containing fields, lists and values. The browser and C use it to exchange records.

**25. Why is insertion sort stable?** A swap happens only when the left key is larger. Equal keys do not cross.

**26. Where is the data stored?** C owns the live records in memory and saves them in dsa-state.json. Appearance preferences stay in the browser.

### Practice aloud

Queue two documents. Cancel the rear one. Point out that the one remaining job is both FRONT and REAR. Process it and explain why both links are now NULL.

## Difficult viva questions

**27. What prevents a circular move?** transfer walks upward from the destination. Finding the source on that route means the move would create a cycle.

**28. Why does findBin return a double pointer?** It identifies the link to replace. The same assignment can update HEAD or a previous entry’s next field.

**29. What happens if the original parent disappeared?** Restore uses the home folder. If the name is taken it leaves the item in the bin and reports a conflict.

**30. Why preserve the bin in undo snapshots?** The tree and list must describe the same moment. Restoring just one could leave duplicate or missing records.

**31. Why clear history on permanent deletion?** An old snapshot might still contain the item. Clearing both stacks removes that recovery route.

**32. Is a complete undo request constant time?** The state exchange is constant time. Counting, encoding, saving and any discarded data add work.

**33. Does enqueue always take O(1)?** The final pointer update does. This implementation scans the waiting list to enforce the limit.

**34. What happens after a server restart?** The file tree, bin, profile name and print jobs reload. Undo and redo begin empty.

**35. What is a memory leak?** Allocated memory that is no longer usable but was never released. The cleanup test counts live allocations after repeated runs.

**36. How does the project avoid real shell commands?** It recognizes a small set of words and calls virtual operations. Host filesystem paths are never passed to a shell.

**37. How can you prove JavaScript did not sort the files?** Show sortFiles in algorithms.c and the order, steps and comparisons returned by /api/sort. The animation replays the supplied moves.

**38. How would you improve the design?** Store a job count for a constant-time capacity check. Keep smaller undo records for larger files. Test the same tasks on physical phones.

**39. What does Pause stop?** It stops playback. Finder can still edit files. Use Live to see the latest state.

**40. How much can I replay?** The journal keeps up to 64 operations in 12 MiB. If an entry has expired, C sends the current state and flags the gap. Restarting clears this journal.

**41. What do the memory numbers mean?** They count changes to records managed by the C allocation wrappers. They exclude the browser and the JSON library. Node IDs let us follow a record without exposing addresses.

## One-page revision sheet

### Opening sentence

I am Aryaman. DSA-OS is a browser desktop that shows how real C data structures manage folders, deleted files, operation history and a simulated printer.

### Remember the five structures

**Tree** — root /, parent and children. attach inserts a node. traverse visits the parent first. A full walk takes O(n).

**Linked list** — HEAD to NEXT to NULL. recycle detaches a subtree. restore returns it. Inserting at HEAD is O(1). Searching b entries takes O(b) with bounded names.

**Stacks** — latest change first. pop undo, push current state onto redo, switch states. New edits clear redo. A snapshot copies records and text.

**Queue** — earliest job first. enqueue links at REAR. dequeue removes FRONT. Both endpoints become NULL after the last job. A separate limit check scans the queue.

**Array** — temporary file pointers. sortFiles uses stable insertion sort. Already sorted O(k). Worst case O(k squared).

### One request

Click Delete → JSON with ID → C validates → snapshot → recycle → save → JSON response → windows update. Terminal uses the same functions.

### Words to remember

struct groups fields. Pointer means address. NULL means no object. calloc reserves cleared storage. free releases it. A double pointer can change the original link.

### Three traps

Undo after Restore puts the item back in the bin. A move into a descendant is forbidden. A fast pointer change does not make the whole server request constant time.

### Presentation checklist

Use a fresh copy. Open Finder and DSA Inspector. Tile the windows. Create, delete, restore, undo and redo. Search and sort. Add two jobs and process one. Show the C source. Explain one result before you click.
