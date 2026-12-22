#include "os.h"
// Only virtual paths are resolved. No shell or process is launched.
static int split(char *s, char **v) {
    int n = 0;
    while (*s) {
        while (isspace((unsigned char)*s))
            s++;
        if (!*s)
            break;
        if (n == 3)
            return -1;
        char q = (*s == '"' || *s == '\'') ? *s++ : 0;
        v[n++] = s;
        while (*s && (q ? *s != q : !isspace((unsigned char)*s)))
            s++;
        if (q && !*s)
            return -1;
        if (*s)
            *s++ = 0;
    }
    return n;
}
static Node *destination(Node *cwd, char **path) {
    char *slash = strrchr(*path, '/');
    if (!slash)
        return cwd;
    char *base = *path;
    *slash = 0;
    *path = slash + 1;
    return slash == base ? fs.root : resolve(cwd, base);
}
static void showTree(Node *n, int d, char *buf) {
    for (int i = 0; i < d; i++)
        strcat(buf, "  ");
    strcat(buf, n->name);
    if (n->dir && n->parent)
        strcat(buf, "/");
    strcat(buf, "\n");
    for (Node *c = n->child; c; c = c->sibling)
        showTree(c, d + 1, buf);
}
Json *terminal(Json *in) {
    char line[2048], *v[3] = {"", "", ""};
    if (strlen(str(in, "line")) >= sizeof line) {
        fail("Command too long.");
        return NULL;
    }
    set(line, str(in, "line"));
    int k = split(line, v);
    if (k < 1) {
        fail("Check quotes and number of arguments. Type help.");
        return NULL;
    }
    const char *cmd = v[0], *op = "state";
    Node *cwd = lookup(fs.root, integer(in, "cwd"));
    if (!cwd || !cwd->dir)
        cwd = lookup(fs.root, 3);
    int cwdId = cwd->id;
    Node *n = resolve(cwd, v[1]);
    Json *args = obj();
    char *buf = allocate((LIMIT + 1) * (PATHLEN + NAME + 8));
    if (eq(cmd, "help"))
        strcpy(buf, "ls [folder]   pwd   cd [folder]   tree [folder]   find name\nmkdir path   "
                    "touch path   rm path   mv source target   cp source target\nundo   redo   "
                    "trash   restore id   whoami   clear\nQuote paths with spaces. Use ~ for "
                    "home and .. for the parent.");
    else if (eq(cmd, "whoami"))
        strcpy(buf, user);
    else if (eq(cmd, "pwd"))
        pathOf(cwd, buf);
    else if (eq(cmd, "clear")) {
    } else if (eq(cmd, "cd") || eq(cmd, "ls") || eq(cmd, "tree")) {
        if (k > 2)
            fail("Expected one folder.");
        else if (!n || !n->dir)
            fail("Directory not found.");
        else if (eq(cmd, "cd"))
            { cwdId = k == 1 ? 3 : n->id; TRACE("tree","open",cwdId,0); }
        else if (eq(cmd, "ls")) {
            op = "list";
            num(args, "parent", n->id);
            putstr(args, "key", "name");
        } else {
            op = "tree";
            num(args, "parent", n->id);
            showTree(n, 0, buf);
        }
    } else if (eq(cmd, "mkdir") || eq(cmd, "touch")) {
        if (k != 2)
            fail("Specify a path.");
        else {
            Node *p = destination(cwd, &v[1]);
            op = "create";
            num(args, "parent", p ? p->id : 0);
            num(args, "dir", eq(cmd, "mkdir"));
            putstr(args, "name", v[1]);
        }
    } else if (eq(cmd, "cp") || eq(cmd, "mv")) {
        if (!n || k != 3)
            fail("Expected an existing source and a destination.");
        else {
            Node *p = resolve(cwd, v[2]);
            const char *name = n->name;
            if (!p || !p->dir) {
                p = destination(cwd, &v[2]);
                name = v[2];
            }
            op = eq(cmd, "cp") ? "copy" : "move";
            num(args, "id", n->id);
            num(args, "parent", p ? p->id : 0);
            putstr(args, "name", name);
        }
    } else if (eq(cmd, "rm")) {
        if (!n || k != 2)
            fail("Specify an existing item.");
        else {
            op = "delete";
            num(args, "id", n->id);
        }
    } else if (eq(cmd, "find")) {
        if (k != 2 || !*v[1])
            fail("Specify part of a filename.");
        else {
            op = "search";
            num(args, "parent", cwdId);
            putstr(args, "key", v[1]);
        }
    } else if (eq(cmd, "undo") || eq(cmd, "redo"))
        op = cmd;
    else if (eq(cmd, "trash")) {
        for (Bin *b = fs.head; b; b = b->next) {
            TRACE("list","visit",b->item->id,b->origin);
            sprintf(buf + strlen(buf), "%d  %s  (%s)\n", b->item->id, b->item->name, b->path);
        }
        if (!*buf)
            strcpy(buf, "Trash is empty.");
    } else if (eq(cmd, "restore")) {
        char *end;
        long id = strtol(v[1], &end, 10);
        if (k != 2 || *end || id <= 0 || id > serial)
            fail("Run trash, then restore followed by an item ID.");
        else {
            op = "restore";
            num(args, "id", id);
        }
    } else
        fail("Unknown command. Type help for available commands.");
    Json *out = *failure ? NULL : request(op, args);
    drop(args);
    if (out) {
        if (!get(out,"data")) put(out,"data",currentState());
        if (eq(op, "search") || eq(op, "list")) {
            Json *x;
            each(x, get(out, eq(op, "search") ? "hits" : "order")) {
                Node *item = lookup(fs.root, x->valueint);
                if (eq(op, "search"))
                    pathOf(item, buf + strlen(buf));
                else {
                    strcat(buf, item->name);
                    if (item->dir)
                        strcat(buf, "/");
                }
                strcat(buf, "\n");
            }
            if (!*buf)
                strcpy(buf, eq(op, "search") ? "No matches." : "Empty folder.");
        }
        Node *here = lookup(fs.root, cwdId);
        if (!here || !here->dir)
            cwdId = 3;
        num(out, "cwd", cwdId);
        putstr(out, "output", buf);
    }
    release(buf);
    return out;
}
