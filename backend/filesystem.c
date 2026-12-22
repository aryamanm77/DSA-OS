#include "os.h"
Files fs;
int serial, live;
char user[NAME] = "Aryaman", failure[300];
void *allocate(size_t size) {
    void *p = calloc(1, size);
    if (!p) {
        fputs("Out of memory. Restart to reload the last saved state.\n", stderr);
        exit(2);
    }
    live++;
    memoryChange(1);
    return p;
}
void release(void *p) {
    if (p) {
        live--;
        memoryChange(-1);
        free(p);
    }
}
int fail(const char *s) {
    set(failure, s);
    return 0;
}
int valid(const char *s) {
    size_t len = strlen(s);
    if (!len || len >= NAME || *s == ' ' || s[len - 1] == ' ' || eq(s, ".") || eq(s, "..") ||
        eq(s, "~"))
        return fail("Use 1–80 bytes without surrounding spaces, . or ..");
    for (; *s; s++)
        if ((unsigned char)*s < 32 || strchr("/\\:*?\"<>|", *s))
            return fail("Remove reserved characters from the name.");
    return 1;
}
// Preorder search follows only child pointers and their sibling chains.
Node *lookup(Node *n, int id) {
    if (n && traceLookup()) TRACE("tree","visit",n->id,id);
    if (!n || n->id == id)
        return n;
    for (Node *c = n->child; c; c = c->sibling) {
        Node *r = lookup(c, id);
        if (r)
            return r;
    }
    return NULL;
}
Node *child(Node *p, const char *name) {
    for (Node *c = p ? p->child : NULL; c; c = c->sibling)
        if (!strcasecmp(c->name, name))
            return c;
    return NULL;
}
Node *resolve(Node *p, const char *path) {
    if (!p || strlen(path) >= PATHLEN)
        return NULL;
    char buf[PATHLEN];
    set(buf, path);
    if (*path == '/')
        p = fs.root;
    char *part = strtok(buf, "/");
    while (part && p) {
        if (!p->dir)
            return NULL;
        if (eq(part, "~"))
            p = lookup(fs.root, 3);
        else if (eq(part, ".."))
            p = p->parent ? p->parent : p;
        else if (!eq(part, "."))
            p = child(p, part);
        part = strtok(NULL, "/");
    }
    return p;
}
void pathOf(Node *n, char *path) {
    if (!n->parent) {
        strcpy(path, "/");
        return;
    }
    pathOf(n->parent, path);
    if (n->parent->parent)
        strcat(path, "/");
    strcat(path, n->name);
}
int depth(Node *n) {
    int d = 0;
    while (n && n->parent) {
        d++;
        n = n->parent;
    }
    return d;
}
int height(Node *n) {
    int h = 0;
    for (Node *c = n->child; c; c = c->sibling) {
        int v = 1 + height(c);
        if (v > h)
            h = v;
    }
    return h;
}
int countNodes(Node *n) {
    int k = 1;
    for (Node *c = n->child; c; c = c->sibling)
        k += countNodes(c);
    return k;
}
int total(void) {
    int k = countNodes(fs.root);
    for (Bin *b = fs.head; b; b = b->next)
        k += countNodes(b->item);
    return k;
}
// A directory owns a chain of children. Append to preserve creation order.
void attach(Node *p, Node *n) {
    Node **slot = &p->child;
    while (*slot)
        slot = &(*slot)->sibling;
    *slot = n;
    n->parent = p;
    TRACE("tree","attach",n->id,p->id);
}
void detach(Node *n) {
    Node **slot = &n->parent->child;
    while (*slot != n)
        slot = &(*slot)->sibling;
    *slot = n->sibling;
    n->sibling = NULL;
    TRACE("tree","detach",n->id,n->parent->id);
    n->parent = NULL;
}
void writeText(Node *n, const char *s) {
    char *value = allocate(strlen(s) + 1);
    strcpy(value, s);
    release(n->text);
    n->text = value;
}
Node *newNode(Node *p, const char *name, int dir, const char *s) {
    Node *n = allocate(sizeof *n);
    n->id = ++serial;
    n->created = NOW;
    n->dir = dir;
    set(n->name, name);
    if (!dir)
        writeText(n, s);
    if (p)
        attach(p, n);
    return n;
}
void freeTree(Node *n) {
    if (!n)
        return;
    Node *c = n->child;
    while (c) {
        Node *next = c->sibling;
        freeTree(c);
        c = next;
    }
    if (tracePurge()) TRACE("memory","free",n->id,0);
    release(n->text);
    release(n);
}
void freeFiles(Files f) {
    freeTree(f.root);
    while (f.head) {
        Bin *old = f.head;
        f.head = old->next;
        freeTree(old->item);
        release(old);
    }
}
// A snapshot keeps IDs. A user copy receives a fresh ID at every level.
Node *cloneTree(Node *src, Node *p, int fresh) {
    Node *n = allocate(sizeof *n);
    n->id = fresh ? ++serial : src->id;
    if (fresh) TRACE("tree","copy",src->id,n->id);
    n->created = fresh ? NOW : src->created;
    n->dir = src->dir;
    n->parent = p;
    set(n->name, src->name);
    if (src->text)
        writeText(n, src->text);
    Node **slot = &n->child;
    for (Node *c = src->child; c; c = c->sibling) {
        *slot = cloneTree(c, n, fresh);
        slot = &(*slot)->sibling;
    }
    return n;
}
Files snapshot(void) {
    Files f = {cloneTree(fs.root, NULL, 0), NULL};
    Bin **slot = &f.head;
    for (Bin *b = fs.head; b; b = b->next) {
        Bin *copy = allocate(sizeof *copy);
        *copy = *b;
        copy->item = cloneTree(b->item, NULL, 0);
        copy->next = NULL;
        *slot = copy;
        slot = &copy->next;
    }
    return f;
}
int transfer(Node *n, Node *p, const char *name, int copy) {
    if (!p || !p->dir || p->id < 3)
        return fail("Choose a folder inside the home directory.");
    if (!valid(name))
        return 0;
    for (Node *a = p; a; a = a->parent)
        if (a == n)
            return fail("A folder cannot contain itself.");
    if (child(p, name))
        return fail("That name is already in use here.");
    if (depth(p) + 1 + height(n) > DEPTH)
        return fail("The folder would be too deep.");
    if (copy) {
        if (total() + countNodes(n) > LIMIT)
            return fail("Storage full. Empty the bin first.");
        n = cloneTree(n, NULL, 1);
    } else
        detach(n);
    if (name != n->name)
        set(n->name, name);
    attach(p, n);
    return n->id;
}
void seed(void) {
    serial = 0;
    fs.root = newNode(NULL, "/", 1, NULL);
    Node *users = newNode(fs.root, "Users", 1, NULL);
    Node *home = newNode(users, "Aryaman", 1, NULL);
    Node *desk = newNode(home, "Desktop", 1, NULL);
    Node *docs = newNode(home, "Documents", 1, NULL);
    newNode(home, "Downloads", 1, NULL);
    newNode(home, "Pictures", 1, NULL);
    newNode(home, "Music", 1, NULL);
    Node *pr = newNode(home, "Projects", 1, NULL);
    newNode(desk, "Welcome.txt", 0,
            "Welcome to your Mac\n\nOpen DSA Inspector to see the directory tree. "
            "Choose Window > Tile Finder and Inspector to follow file changes.\n\nShortcuts\nAlt + Space    "
            "Applications\nCtrl + Z          Undo a file change\nCtrl + Shift + Z  Redo\n");
    newNode(docs, "Tree notes.txt", 0,
            "A folder can have many children. Every child has exactly one parent.\n");
    newNode(docs, "Agenda.txt", 0,
            "1. Create a folder\n2. Recycle a file\n3. Restore it\n4. Undo\n");
    newNode(docs, "Queue.txt", 0, "First in, first out.\n");
    Node *lab = newNode(pr, "Lab 01", 1, NULL);
    newNode(lab, "Readme.txt", 0, "Try the tree command in Terminal.\n");
}
