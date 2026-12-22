#include "os.h"
#include <errno.h>
#ifdef _WIN32
#include <windows.h>
#endif
// Preorder guarantees that the parent is available when a record loads.
static void flatten(Node *n, Json *a) {
    Json *r = obj();
    num(r, "id", n->id);
    num(r, "parent", n->parent ? n->parent->id : 0);
    num(r, "dir", n->dir);
    putstr(r, "name", n->name);
    num(r, "created", n->created);
    if (n->text)
        putstr(r, "text", n->text);
    num(r, "size", n->text ? strlen(n->text) : 0);
    char path[PATHLEN];
    pathOf(n, path);
    putstr(r, "path", path);
    add(a, r);
    for (Node *c = n->child; c; c = c->sibling)
        flatten(c, a);
}
static Json *jobs(Job *j) {
    Json *a = arr();
    for (; j; j = j->next) {
        Json *r = obj();
        num(r, "id", j->id);
        putstr(r, "name", j->name);
        num(r, "stamp", j->stamp);
        add(a, r);
    }
    return a;
}
Json *encode(void) {
    Json *out = obj(), *nodes = arr(), *bin = arr();
    flatten(fs.root, nodes);
    put(out, "nodes", nodes);
    for (Bin *b = fs.head; b; b = b->next) {
        Json *r = obj(), *tree = arr();
        flatten(b->item, tree);
        put(r, "tree", tree);
        putstr(r, "path", b->path);
        num(r, "origin", b->origin);
        num(r, "deleted", b->deleted);
        num(r, "id", b->item->id);
        num(r, "dir", b->item->dir);
        putstr(r, "name", b->item->name);
        add(bin, r);
    }
    put(out, "bin", bin);
    put(out, "waiting", jobs(front));
    put(out, "done", jobs(done));
    num(out, "paused", paused);
    num(out, "serial", serial);
    putstr(out, "user", user);
    return out;
}
static int ids[LIMIT + 2 * MAXJOBS], used;
static int unique(int id) {
    if (id < 1 || id > serial || used >= LIMIT + 2 * MAXJOBS)
        return 0;
    for (int i = 0; i < used; i++)
        if (ids[i] == id)
            return 0;
    ids[used++] = id;
    return 1;
}
static int readTree(Json *a, Node **root, int mainTree) {
    if (!cJSON_IsArray(a) || !a->child)
        return 0;
    Json *r;
    each(r, a) {
        int id = integer(r, "id"), pid = integer(r, "parent");
        Node *p = lookup(*root, pid);
        const char *name = str(r, "name");
        if (used >= LIMIT || !unique(id) || strlen(str(r, "text")) > MAXTEXT)
            return 0;
        if (*root) {
            if (!p || !p->dir || depth(p) >= DEPTH || child(p, name) || !valid(name))
                return 0;
        } else if (pid || (mainTree ? (id != 1 || !eq(name, "/")) : !valid(name)))
            return 0;
        Node *n = newNode(p, name, integer(r, "dir") == 1, str(r, "text"));
        serial--;
        n->id = id;
        n->created = integer(r, "created");
        if (!p)
            *root = n;
    }
    return 1;
}
static int readJobs(Json *a, Job **slot, int waiting) {
    if (!cJSON_IsArray(a) || cJSON_GetArraySize(a) > MAXJOBS)
        return 0;
    Json *r;
    each(r, a) {
        int id = integer(r, "id");
        if (!unique(id) || !valid(str(r, "name")))
            return 0;
        Job *j = allocate(sizeof *j);
        j->id = id;
        j->stamp = integer(r, "stamp");
        set(j->name, str(r, "name"));
        *slot = j;
        slot = &j->next;
        if (waiting)
            rear = j;
    }
    return 1;
}
static int decode(Json *j) {
    used = 0;
    serial = integer(j, "serial");
    if (serial < 9 || serial > 1000000000 || !valid(str(j, "user")) ||
        !readTree(get(j, "nodes"), &fs.root, 1))
        return 0;
    for (int i = 1; i <= 9; i++) {
        Node *n = lookup(fs.root, i);
        if (!n || !n->dir || (i > 1 && (!n->parent || n->parent->id != (i > 3 ? 3 : i - 1))))
            return 0;
    }
    set(user, str(j, "user"));
    paused = integer(j, "paused") == 1;
    Json *r;
    if (!cJSON_IsArray(get(j, "bin")))
        return 0;
    Bin **slot = &fs.head;
    each(r, get(j, "bin")) {
        Bin *b = allocate(sizeof *b);
        *slot = b;
        slot = &b->next;
        if (!readTree(get(r, "tree"), &b->item, 0))
            return 0;
        set(b->path, str(r, "path"));
        b->deleted = integer(r, "deleted");
        b->origin = integer(r, "origin");
    }
    return readJobs(get(j, "waiting"), &front, 1) && readJobs(get(j, "done"), &done, 0);
}
int loadState(void) {
    FILE *f = fopen("dsa-state.json", "rb");
    if (!f) {
        if (errno != ENOENT)
            return 0;
        seed();
        return saveState();
    }
    fseek(f, 0, SEEK_END);
    long len = ftell(f);
    rewind(f);
    if (len <= 0 || len > 18000000) {
        fclose(f);
        return 0;
    }
    char *buf = allocate(len + 1);
    size_t got = fread(buf, 1, len, f);
    fclose(f);
    Json *j = cJSON_ParseWithOpts(buf, NULL, 1);
    int ok = got == (size_t)len && j && decode(j);
    drop(j);
    release(buf);
    return ok;
}
int saveState(void) {
    Json *j = encode();
    char *data = cJSON_PrintUnformatted(j);
    drop(j);
    if (!data)
        return 0;
    FILE *f = fopen("dsa-state.tmp", "wb");
    int ok = 0;
    if (f) {
        ok = fwrite(data, 1, strlen(data), f) == strlen(data);
        if (fclose(f))
            ok = 0;
    }
    cJSON_free(data);
    if (!ok)
        return 0;
#ifdef _WIN32
    return MoveFileExA("dsa-state.tmp", "dsa-state.json",
                       MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH) != 0;
#else
    return rename("dsa-state.tmp", "dsa-state.json") == 0;
#endif
}
