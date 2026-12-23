#include "os.h"
static Json *stackView(Frame *f) {
    Json *a = arr();
    for (; f; f = f->next) {
        Json *j = obj();
        putstr(j, "label", f->label);
        num(j, "id", f->id);
        num(j, "stamp", f->stamp);
        add(a, j);
    }
    return a;
}
static Json *summary(void) {
    int b = 0, u = 0, r = 0, q = 0;
    for (Bin *x = fs.head; x; x = x->next)
        b++;
    for (Frame *f = undoTop; f; f = f->next)
        u++;
    for (Frame *f = redoTop; f; f = f->next)
        r++;
    for (Job *j = front; j; j = j->next)
        q++;
    int data[] = {countNodes(fs.root), b, u, r, q};
    return cJSON_CreateIntArray(data, 5);
}
static int edit(const char *op, Node *n, Node *p, int id, Json *in) {
    const char *name = str(in, "name"), *value = str(in, "text");
    if (eq(op, "create") || eq(op, "save")) {
        if (!cJSON_IsString(get(in, "text")) && get(in, "text"))
            return fail("Text must be a string.");
        if (integer(in, "dir") && *value)
            return fail("Directories cannot contain text.");
        if (strlen(value) > MAXTEXT)
            return fail("Text exceeds 8,192 bytes.");
        if (eq(op, "save")) {
            if (!n || n->dir || !get(in, "text"))
                return fail("Choose a text file and provide its contents.");
            if (get(in, "original") && !eq(n->text, str(in, "original")))
                return fail("This file changed. Use Save As to keep your edits.");
            writeText(n, value);
            TRACE("tree","save",id,n->parent->id);
            return id;
        }
        if (!p || !p->dir || p->id < 3)
            return fail("Choose a folder inside your home directory.");
        if (!valid(name))
            return 0;
        if (child(p, name))
            return fail("That name is already in use here.");
        if (depth(p) >= DEPTH || total() >= LIMIT)
            return fail("Directory depth or storage limit reached.");
        return newNode(p, name, integer(in, "dir") == 1, value)->id;
    }
    if (eq(op, "restore"))
        return restore(id);
    if (eq(op, "purge"))
        return purge(id);
    if (eq(op, "empty") || eq(op, "restoreAll")) {
        if (!fs.head)
            return fail("Trash is empty.");
        while (fs.head) {
            if (eq(op, "empty"))
                purge(fs.head->item->id);
            else if (!restore(fs.head->item->id))
                return 0;
        }
        return 1;
    }
    if (!n)
        return fail("Item not found. Refresh the folder.");
    if (id <= 9 && !eq(op, "copy"))
        return fail("This system directory is protected.");
    if (eq(op, "delete")) {
        recycle(n);
        return id;
    }
    if (eq(op, "rename")) {
        if (!valid(name))
            return 0;
        Node *same = child(n->parent, name);
        if (same && same != n)
            return fail("That name is already in use here.");
        set(n->name, name);
        TRACE("tree","rename",id,n->parent->id);
        return id;
    }
    // An Explorer paste into the original folder needs a new sibling name.
    // Explicit terminal destinations always go through the normal conflict check.
    if (eq(op, "copy") && p == n->parent && !*name) {
        char candidate[NAME];
        size_t length = strlen(n->name);
        if (length > 68) {
            length = 68;
            while (length && ((unsigned char)n->name[length] & 0xc0) == 0x80)
                length--;
        }
        snprintf(candidate, sizeof candidate, "%.*s copy", (int)length, n->name);
        for (int i = 2; child(p, candidate); i++)
            snprintf(candidate, sizeof candidate, "%.*s copy %d", (int)length, n->name, i);
        return transfer(n, p, candidate, 1);
    }
    if (eq(op, "move") || eq(op, "copy"))
        return transfer(n, p, *name ? name : n->name, eq(op, "copy"));
    return fail("Unknown operation.");
}
void cleanup(void) {
    freeFiles(fs);
    fs = (Files){0};
    freeJobs();
    clearStack(&undoTop);
    clearStack(&redoTop);
}
Json *currentState(void) {
    Json *d = encode();
    put(d, "undo", stackView(undoTop));
    put(d, "redo", stackView(redoTop));
    return d;
}
Json *dispatch(const char *op, Json *in) {
    failure[0] = 0;
    Json *field;
    each(field, in) {
        const char *k = field->string;
        if (eq(k, "name") || eq(k, "text") || eq(k, "line") || eq(k, "key") ||
            eq(k, "original") || eq(k, "source")) {
            if (!cJSON_IsString(field)) {
                fail("Expected a string.");
                return NULL;
            }
        } else if (eq(k, "id") || eq(k, "parent") || eq(k, "cwd") || eq(k, "dir")) {
            if (!cJSON_IsNumber(field) || field->valuedouble != field->valueint ||
                field->valueint < 0 || (eq(k, "dir") && field->valueint > 1)) {
                fail("Invalid identifier or directory flag.");
                return NULL;
            }
        } else {
            fail("Unknown request field.");
            return NULL;
        }
    }
    if (eq(op, "terminal"))
        return terminal(in);
    Json *out = obj();
    put(out, "before", summary());
    int id = integer(in, "id"), pid = integer(in, "parent");
    Node *n = id ? lookup(fs.root, id) : NULL, *p = pid ? lookup(fs.root, pid) : NULL;
    int result = 1, changed = 0;
    const char *key = str(in, "key"), *name = str(in, "name");
    char subject[220] = "", label[180] = "";
    if (n)
        set(subject, n->name);
    if (*name) {
        if (n)
            snprintf(subject, sizeof subject, "%s -> %.80s", n->name, name);
        else
            set(subject, name);
    }
    if (eq(op, "state") || eq(op, "init") || eq(op, "history") || eq(op, "bin") ||
        eq(op, "jobs")) {
    } else if (eq(op, "open")) {
        if (!p) result = fail("Folder not found.");
        else { result = p->id; set(subject, p->name); TRACE("tree", "open", pid, 0); }
    } else if (eq(op, "profile")) {
        if (!valid(name))
            result = 0;
        else {
            set(user, name);
            changed = 1;
        }
    } else if (eq(op, "list") || eq(op, "sort")) {
        if (!p || !p->dir)
            result = fail("Folder not found.");
        else if (!eq(key, "name") && !eq(key, "size") && !eq(key, "date"))
            result = fail("Choose name, size or date.");
        else {
            sortFiles(p, key, out, eq(op, "sort"));
            snprintf(subject, sizeof subject, "%s by %s", p->name, key);
        }
    } else if (eq(op, "tree") || eq(op, "search") || eq(op, "binSearch")) {
        if (strlen(key) >= NAME)
            result = fail("Shorten the search term.");
        else {
            Json *order = arr(), *hits = arr();
            put(out, "order", order);
            put(out, "hits", hits);
            if (eq(op, "binSearch")) {
                for (Bin *b = fs.head; b; b = b->next) {
                    add(order, cJSON_CreateNumber(b->item->id));
                    int hit = matches(b->item->name, key);
                    TRACE("list", hit ? "match" : "compare", b->item->id, b->origin);
                    if (hit)
                        add(hits, cJSON_CreateNumber(b->item->id));
                }
            } else if (!p)
                result = fail("Directory not found.");
            else
                traverse(p, order, hits, key);
            set(subject, *key ? key : (p ? p->name : "Trash"));
        }
    } else if (eq(op, "clearHistory")) {
        clearStack(&undoTop);
        clearStack(&redoTop);
        set(subject, "Undo and Redo");
    } else if (eq(op, "undo") || eq(op, "redo")) {
        Frame *f = eq(op, "redo") ? redoTop : undoTop;
        if (f)
            set(subject, f->label);
        result = history(eq(op, "redo"));
        changed = result;
    } else if (eq(op, "reset")) {
        cleanup();
        seed();
        changed = 1;
        set(subject, "Sample files");
    } else if (eq(op, "enqueue") || eq(op, "dequeue") || eq(op, "cancel") || eq(op, "pause") ||
               eq(op, "resume")) {
        if (eq(op, "enqueue"))
            result = enqueue(n);
        else if (eq(op, "dequeue")) {
            if (front)
                set(subject, front->name);
            result = dequeue();
        } else if (eq(op, "cancel")) {
            snprintf(subject, sizeof subject, "Job #%d", id);
            result = cancelJob(id);
        } else
            paused = eq(op, "pause");
        if (eq(op,"pause") || eq(op,"resume")) TRACE("queue",op,0,0);
        changed = result;
    } else {
        if (eq(op, "restore") || eq(op, "purge")) {
            Bin *b = *findBin(id);
            if (b)
                set(subject, b->item->name);
        }
        if (eq(op, "move") || eq(op, "copy")) {
            if (p && !name[0] && n)
                snprintf(subject, sizeof subject, "%s -> %s", n->name, p->name);
        }
        if (eq(op, "empty") || eq(op, "restoreAll"))
            set(subject, "All recycled items");
        Files old = snapshot();
        result = edit(op, n, p, id, in);
        if (!result) {
            freeFiles(fs);
            fs = old;
        } else {
            changed = 1;
            clearStack(&redoTop);
            if (eq(op, "empty") || eq(op, "purge")) {
                clearStack(&undoTop);
                freeFiles(old);
            } else {
                snprintf(label, sizeof label, "%.10s %.164s", op, subject);
                push(&undoTop, old, label, NOW);
            }
        }
    }
    if (!result) {
        drop(out);
        return NULL;
    }
    if (changed && !saveState()) {
        cleanup();
        if (!loadState()) {
            fprintf(stderr, "State could not be reloaded.\n");
            exit(2);
        }
        drop(out);
        fail("Could not save. Reloaded previous disk state and cleared history.");
        return NULL;
    }
    if (!eq(op,"list") && !eq(op,"open")) put(out, "data", currentState());
    putstr(out, "op", op);
    putstr(out, "input", subject);
    num(out, "id", result);
    put(out, "after", summary());
    return out;
}
