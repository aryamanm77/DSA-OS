#include "os.h"
int matches(const char *name, const char *key) {
    while (*name) {
        if (!strncasecmp(name, key, strlen(key)))
            return 1;
        name++;
    }
    return 0;
}
void traverse(Node *n, Json *order, Json *hits, const char *key) {
    add(order, cJSON_CreateNumber(n->id));
    int hit = matches(n->name, key);
    TRACE("tree",!*key ? "visit" : hit ? "match" : "compare",n->id,n->parent ? n->parent->id : 0);
    if (hit)
        add(hits, cJSON_CreateNumber(n->id));
    for (Node *c = n->child; c; c = c->sibling)
        traverse(c, order, hits, key);
}
static int compare(Node *a, Node *b, const char *key) {
    if (eq(key, "size"))
        return (int)(a->text ? strlen(a->text) : 0) - (int)(b->text ? strlen(b->text) : 0);
    if (eq(key, "date"))
        return a->created - b->created;
    return strcasecmp(a->name, b->name);
}
// Stable insertion sort by adjacent exchange. Each comparison is replayable.
void sortFiles(Node *p, const char *key, Json *out, int trace) {
    Node *records[LIMIT];
    int k = 0, count = 0, moves = 0;
    Json *order = arr(), *start = arr(), *steps = arr();
    for (Node *c = p->child; c; c = c->sibling) {
        records[k++] = c;
        add(start, cJSON_CreateNumber(c->id));
    }
    if (trace) TRACE("array","start",p->id,k);
    for (int i = 1; i < k; i++) {
        for (int j = i; j > 0; j--) {
            int move = compare(records[j - 1], records[j], key) > 0;
            count++;
            if (move) {
                Node *t = records[j];
                records[j] = records[j - 1];
                records[j - 1] = t;
                moves++;
            }
            if (trace) recordPair(steps,j,move,i,records);
            if (!move) break;
        }
    }
    for (int i = 0; i < k; i++)
        add(order, cJSON_CreateNumber(records[i]->id));
    put(out, "order", order);
    put(out, "start", start);
    put(out, "steps", steps);
    num(out, "comparisons", count);
    num(out,"moves",moves);
    if (trace) TRACE("array","sorted",p->id,k);
}
