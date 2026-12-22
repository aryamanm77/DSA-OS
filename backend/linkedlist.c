#include "os.h"
// Transfer ownership of the detached subtree to the head of the list.
void recycle(Node *n) {
    Bin *b = allocate(sizeof *b);
    b->item = n;
    b->origin = n->parent->id;
    b->deleted = NOW;
    pathOf(n->parent, b->path);
    detach(n);
    b->next = fs.head;
    fs.head = b;
    TRACE("list","insert",n->id,b->next ? b->next->item->id : 0);
}
// Return the link pointing at the record, even when that link is HEAD.
Bin **findBin(int id) {
    Bin **link = &fs.head;
    while (*link) {
        TRACE("list","visit",(*link)->item->id,id);
        if ((*link)->item->id == id) break;
        link = &(*link)->next;
    }
    return link;
}
int restore(int id) {
    Bin **link = findBin(id);
    Bin *b = *link;
    if (!b)
        return fail("Item not found in the bin.");
    Node *p = lookup(fs.root, b->origin);
    if (!p || depth(p) + 1 + height(b->item) > DEPTH)
        p = lookup(fs.root, 3);
    if (child(p, b->item->name))
        return fail("Name conflict. Rename the live item before restoring.");
    *link = b->next;
    TRACE("list","unlink",id,b->next ? b->next->item->id : 0);
    attach(p, b->item);
    release(b);
    return id;
}
int purge(int id) {
    Bin **link = findBin(id);
    Bin *b = *link;
    if (!b)
        return fail("Item not found in the bin.");
    *link = b->next;
    TRACE("list","unlink",id,b->next ? b->next->item->id : 0);
    markPurge(1);
    freeTree(b->item);
    markPurge(0);
    release(b);
    return 1;
}
