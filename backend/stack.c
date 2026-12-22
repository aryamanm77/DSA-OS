#include "os.h"
Frame *undoTop, *redoTop;
Frame *pop(Frame **top) {
    Frame *f = *top;
    if (f) {
        *top = f->next;
        TRACE("stacks",top == &undoTop ? "pop undo" : top == &redoTop ? "pop redo" : "expire",f->id,0);
    }
    return f;
}
void clearStack(Frame **top) {
    while (*top) {
        Frame *f = pop(top);
        freeFiles(f->state);
        release(f);
    }
}
// Each frame owns a complete, independent tree and bin.
void push(Frame **top, Files state, const char *label, int stamp) {
    static int stampId;
    Frame *f = allocate(sizeof *f);
    f->id = ++stampId;
    set(f->label, label);
    f->state = state;
    f->stamp = stamp;
    f->next = *top;
    *top = f;
    TRACE("stacks",top == &undoTop ? "push undo" : "push redo",f->id,0);
    Frame *last = f;
    for (int i = 1; i < 24 && last->next; i++)
        last = last->next;
    clearStack(&last->next);
}
int history(int redo) {
    Frame *f = pop(redo ? &redoTop : &undoTop);
    if (!f)
        return fail("This stack is empty.");
    push(redo ? &undoTop : &redoTop, fs, f->label, f->stamp);
    Bin *a = fs.head, *b = f->state.head;
    while (a && b && a->item->id == b->item->id) { a=a->next; b=b->next; }
    fs = f->state;
    TRACE("tree","snapshot",0,0);
    if (a || b) TRACE("list","snapshot",0,0);
    release(f);
    return 1;
}
